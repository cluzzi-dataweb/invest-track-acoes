import YahooFinance from 'yahoo-finance2'
import crypto from 'node:crypto'
import { createCloudUser, getCloudDataByUserId, getCloudUserByEmail, getCloudWriteConfig, isCloudDatabaseConfigured, listCloudRowsByPrefix, listCloudUserEmails, pingCloudDatabase, writeCloudDataByUserId } from '../server/cloudDatabase.js'
import { createDailyEvaluation, DAILY_EVAL_STATUS_KEY, dailyEvalHealth } from '../server/dailyEvaluation.js'
import { analystFromApi, quoteFromApi } from '../lib/evaluation.js'
import { createVersionedCloudPut, createVersionedLocalWriter, createVersionedSupabaseWriter } from '../server/cloudVersioning.js'
import { createAnalystSource } from '../server/analystSource.js'
import { parseChartHistory, parseChartQuote } from '../server/yahooChart.js'
import { createB3DividendSource } from '../server/b3Dividends.js'
import { createDecisionHistoryStore, isDecisionHistoryEnabled, isAuthSecretConfigured } from '../server/decisionHistoryStore.js'
import { createDecisionRoutes } from '../server/decisionRoutes.js'
import { AUTH_UNAVAILABLE_MESSAGE, assessTokenSecret, isAuthAvailable, resolveTokenSecret } from '../server/authSecret.js'
import { createCloudSnapshotter } from '../server/cloudSnapshot.js'
import { createMarketDataStore, isMarketDataEnabled, refreshAssetMap } from '../server/marketDataStore.js'
import { createAssetCatalog, registryInput, searchResult } from '../server/assetCatalog.js'
import { mapWithDeadline } from '../server/deadline.js'
import { CLOUD_UNAVAILABLE_MESSAGE, RETIRED_MESSAGE, cloudBlocked, isRetiredRoute, requiresDurableCloud } from '../server/cloudPolicy.js'

const yahooFinance = new YahooFinance()

const analystSource = createAnalystSource({ yahooFinance })
const decisionHistoryStore = createDecisionHistoryStore({
  url: process.env.SUPABASE_URL,
  serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  table: process.env.SUPABASE_DECISION_TABLE || 'invest_track_decision_history',
})
// Historico de decisoes: mesma logica do backend local (server/decisionRoutes.js).
const handleDecisions = createDecisionRoutes({
  store: decisionHistoryStore,
  isEnabled: () => isDecisionHistoryEnabled(),
  log: (scope, message) => console.error(`[${scope}]`, message),
})

const YAHOO_HTTP_TIMEOUT_MS = Number(process.env.YAHOO_HTTP_TIMEOUT_MS ?? 10000)
const QUOTE_CACHE_TTL_MS = Number(process.env.QUOTE_CACHE_TTL_MS ?? 15000)
const HISTORY_CACHE_TTL_MS = Number(process.env.HISTORY_CACHE_TTL_MS ?? 180000)
const ANALYST_CACHE_TTL_MS = Number(process.env.ANALYST_CACHE_TTL_MS ?? 300000)
const TOP10_CACHE_TTL_MS = Number(process.env.TOP10_CACHE_TTL_MS ?? 240000)

const TOP10_CANDIDATES = [
  'PETR4',
  'VALE3',
  'ITUB4',
  'BBDC4',
  'BBAS3',
  'ABEV3',
  'WEGE3',
  'RENT3',
  'SUZB3',
  'PRIO3',
  'JBSS3',
  'RAIL3',
  'GGBR4',
  'CMIG4',
  'ELET3',
  'EQTL3',
  'LREN3',
  'RDOR3',
  'B3SA3',
  'VBBR3',
]

const quoteCache = new Map()
const historyCache = new Map()
const analystCache = new Map()
const top10Cache = new Map()
const authUsers = new Map()
const cloudByUserCache = new Map()
// Gravacao versionada (compare-and-swap) dos dados do app; ver server/cloudVersioning.js.
const handleLegacyCloudPut = createVersionedCloudPut({
  keyFor: (uid) => `legacy:${uid}`,
  writeIfVersion: isCloudDatabaseConfigured()
    ? createVersionedSupabaseWriter(getCloudWriteConfig())
    : createVersionedLocalWriter({
        read: async (key) => cloudByUserCache.get(key) ?? null,
        write: async (key, value) => { cloudByUserCache.set(key, { userId: key, ...value }) },
      }),
  log: (error) => console.error('[legacy-cloud]', error?.message || error),
})
// Copia da nuvem de cada conta antes da 1a gravacao em cada deploy (server/cloudSnapshot.js).
const snapshotLegacyCloud = createCloudSnapshotter({
  read: (key) => getCloudDataByUserId(key),
  write: (key, data) => writeCloudDataByUserId(key, data),
  deployTag: String(process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || '').slice(0, 12),
  log: (error) => console.error('[snapshot]', error?.message || error),
})
const CLOUD_PING_TTL_MS = 30000

// Avaliacao diaria (Vercel Cron, vercel.json). Dados de mercado: as mesmas funcoes das
// rotas /api/market/*, uma busca por ativo para todas as contas.
// Recuperacao do consenso: busca direto na fonte (sem o cache da API), 4 em paralelo.
// Recoleta do consenso com prazo efetivo: o que nao responder ate timeoutMs fica pendente.
async function loadAnalystsFresh(tickers, { timeoutMs = 15000 } = {}) {
  return mapWithDeadline(tickers, async (t) => {
    const entry = {}
    const c = await analystSource.fetchAnalystConsensus(t)
    if (c.available && !c.stale) {
      entry.analyst = analystFromApi({ ...c, recommendation: mapRecommendation(c.recommendationRaw, c.distribution) }, t)
      entry.analystFetchedAt = c.fetchedAt || null
    } else if (!c.available && !c.error) {
      entry.analystNoCoverage = true
    }
    return entry
  }, { timeoutMs, workers: 4 })
}

async function loadMarketForEvaluation(tickers) {
  const market = new Map(tickers.map((t) => [t, {}]))
  try {
    for (const q of await getQuotesByTickers(tickers)) {
      const quote = quoteFromApi(q, 'backend-batch')
      if (quote && market.has(quote.ticker)) market.get(quote.ticker).quote = quote
    }
  } catch (error) {
    console.error('[daily-eval] cotacoes', error?.message || error)
  }
  const queue = [...tickers]
  const worker = async () => {
    while (queue.length) {
      const t = queue.shift()
      const entry = market.get(t)
      try {
        const h = await getHistoricalDataByTicker(t, '6mo', '1d')
        entry.history = Array.isArray(h) ? h : h.points
        entry.splits = Array.isArray(h) ? [] : h.splits
      } catch {}
      try {
        const a = await getAnalystConsensusByTicker(t)
        if (a?.available) {
          entry.analyst = analystFromApi(a, t)
          entry.analystFetchedAt = a.fetchedAt || null // momento real da busca (pode ser do cache)
        } else if (a && !a.failed) {
          entry.analystNoCoverage = true
        }
      } catch {}
    }
  }
  await Promise.all([1, 2, 3, 4].map(worker))
  // F2A: situacao no cadastro (mesma informacao que o app recebe em /api/assets/info).
  try {
    for (const [t, info] of await assetCatalog.lookup(tickers)) if (market.has(t)) market.get(t).registry = registryInput(info)
  } catch (error) {
    console.error('[daily-eval] cadastro', error?.message || error)
  }
  return market
}

const marketDataStore = createMarketDataStore({ url: process.env.SUPABASE_URL, serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY })
const ASSET_MAP_STATUS_KEY = 'system:asset-map'
// Cadastro de ativos (F2A): uma leitura a cada 6 h por instancia; sem a migration/flag fica vazio.
const assetCatalog = createAssetCatalog({
  load: async () => (isMarketDataEnabled() && marketDataStore.configured() ? marketDataStore.listAssetMap() : []),
  log: (error) => console.error('[asset-catalog]', error?.message || error),
})

const runDailyEvaluation = createDailyEvaluation({
  // E-mail so para tirar contas de teste (dominios reservados); sem e-mail a conta fica de fora.
  listAccounts: async () => {
    const [rows, emails] = await Promise.all([listCloudRowsByPrefix('legacy:'), listCloudUserEmails()])
    return rows.map((r) => {
      const userId = r.key.slice('legacy:'.length)
      return { userId, email: emails.get(userId) || null, data: r.data || {} }
    })
  },
  loadMarket: loadMarketForEvaluation,
  store: decisionHistoryStore,
  // F2A: so depois da migration 20261209 e com MARKET_DATA_ENABLED=1.
  consensus: isMarketDataEnabled() && marketDataStore.configured()
    ? { insertConsensus: (rows) => marketDataStore.insertConsensus(rows), loadAnalysts: loadAnalystsFresh }
    : null,
  readStatus: async () => (await getCloudDataByUserId(DAILY_EVAL_STATUS_KEY))?.data || null,
  writeStatus: (status) => writeCloudDataByUserId(DAILY_EVAL_STATUS_KEY, status),
  enabled: () => isCloudDatabaseConfigured() && isDecisionHistoryEnabled() && decisionHistoryStore.configured(),
  log: (error) => console.error('[daily-eval]', error?.message || error),
})

// So o agendador da Vercel (Authorization: Bearer CRON_SECRET) dispara a avaliacao.
function isCronAuthorized(req) {
  const secret = String(process.env.CRON_SECRET ?? '').trim()
  if (secret.length < 32) return false
  const got = Buffer.from(String(req.headers?.authorization ?? ''))
  const want = Buffer.from(`Bearer ${secret}`)
  return got.length === want.length && crypto.timingSafeEqual(got, want)
}

const DAILY_EVAL_STATUS_TTL_MS = 5 * 60000
let dailyEvalStatusCache = { at: 0, value: null }
async function dailyEvalSummary() {
  if (!isCloudDatabaseConfigured()) return null
  if (Date.now() - dailyEvalStatusCache.at > DAILY_EVAL_STATUS_TTL_MS) {
    let s = null
    try { s = (await getCloudDataByUserId(DAILY_EVAL_STATUS_KEY))?.data || null } catch {}
    dailyEvalStatusCache = { at: Date.now(), value: s && { lastRunAt: s.lastRunAt, lastStatus: s.lastStatus, sessionKey: s.sessionKey, lastSuccessAt: s.lastSuccessAt ?? null, lastSuccessSession: s.lastSuccessSession ?? null, lastFinalSession: s.lastFinalSession ?? null, recorded: s.recorded, duplicates: s.duplicates ?? null, sessionRecorded: s.sessionRecorded ?? null, historyRows: s.historyRows ?? null, historyEstimatedMb: s.historyEstimatedMb ?? null, accounts: s.accounts, accountsSkipped: s.accountsSkipped ?? null, accountsRemaining: s.accountsRemaining ?? null, tickers: s.tickers, durationMs: s.durationMs ?? null, budgetUsedPct: s.budgetUsedPct ?? null, consensusRecorded: s.consensusRecorded ?? null, consensusMissing: s.consensusMissing ?? null, consensusRetried: s.consensusRetried ?? null, consensusError: s.consensusError ? true : null, errors: (s.errors || []).length } }
  }
  const v = dailyEvalStatusCache.value
  // Saude recalculada a cada pedido (o tempo passa mesmo sem nova execucao).
  return v && { ...v, health: dailyEvalHealth(v, Date.now()) }
}
// F2A na saude: flag, ultima carga do cadastro e se o app consegue usa-lo (uma leitura, cacheada).
const ASSET_MAP_STALE_MS = 8 * 86400000
let assetMapStatusCache = { at: 0, value: null }
async function marketDataSummary() {
  const enabled = isMarketDataEnabled() && marketDataStore.configured()
  if (!enabled) return { enabled: false }
  if (Date.now() - assetMapStatusCache.at > DAILY_EVAL_STATUS_TTL_MS) {
    let s = null
    try { s = (await getCloudDataByUserId(ASSET_MAP_STATUS_KEY))?.data || null } catch {}
    assetMapStatusCache = { at: Date.now(), value: s && { lastRunAt: s.lastRunAt ?? null, lastStatus: s.lastStatus ?? null, rows: s.rows ?? null, equityActive: s.equityActive ?? null, fiiActive: s.fiiActive ?? null, ambiguous: s.ambiguous ?? null, inactive: s.inactive ?? null, error: s.error ? true : null } }
  }
  const a = assetMapStatusCache.value
  const age = a?.lastRunAt ? Date.now() - Date.parse(a.lastRunAt) : null
  const health = !a ? 'nunca-executado' : a.lastStatus !== 'ok' ? 'erro' : age > ASSET_MAP_STALE_MS ? 'atrasado' : 'ok'
  return { enabled: true, assetMap: a && { ...a, health } }
}
let cloudPingCache = { at: 0, result: null }
const AUTH_TOKEN_TTL_SECONDS = Number(process.env.AUTH_TOKEN_TTL_SECONDS ?? 60 * 60 * 24 * 30)

const EMPTY_APP_DATA = {
  favorites: [],
  trades: [],
  buyIntents: [],
  buyAlerts: [],
  sellAlerts: [],
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
}

async function readRequestBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body
  }

  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body)
    } catch {
      return {}
    }
  }

  if (req.method !== 'POST' && req.method !== 'PUT') {
    return {}
  }

  try {
    const chunks = []

    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
    }

    if (chunks.length === 0) {
      return {}
    }

    const raw = Buffer.concat(chunks).toString('utf-8').trim()

    if (!raw) {
      return {}
    }

    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function normalizeEmail(input) {
  return String(input ?? '').trim().toLowerCase()
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

function createPasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = hashPassword(password, salt)
  return { salt, hash }
}

function verifyPassword(password, salt, hash) {
  const computed = hashPassword(password, salt)
  const left = Buffer.from(computed, 'hex')
  const right = Buffer.from(String(hash ?? ''), 'hex')

  if (left.length !== right.length) {
    return false
  }

  return crypto.timingSafeEqual(left, right)
}

function toBase64Url(data) {
  return Buffer.from(data).toString('base64url')
}

function fromBase64Url(data) {
  return Buffer.from(data, 'base64url').toString('utf-8')
}

// Sem segredo valido em producao nao ha assinatura (as rotas de login respondem 503 antes).
function sign(payloadEncoded, secret = resolveTokenSecret()) {
  if (!secret) throw new Error(AUTH_UNAVAILABLE_MESSAGE)
  return crypto.createHmac('sha256', secret).update(payloadEncoded).digest('base64url')
}

function createToken(user) {
  const exp = Math.floor(Date.now() / 1000) + AUTH_TOKEN_TTL_SECONDS
  const payloadEncoded = toBase64Url(JSON.stringify({ uid: user.id, email: user.email, exp }))
  const signature = sign(payloadEncoded)
  return {
    token: `${payloadEncoded}.${signature}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  }
}

function verifyToken(tokenInput) {
  const token = String(tokenInput ?? '').trim()

  if (!token.includes('.')) {
    return null
  }

  const [payloadEncoded, signature] = token.split('.')

  if (!payloadEncoded || !signature) {
    return null
  }

  const secret = resolveTokenSecret()
  if (!secret) return null
  const expectedSignature = sign(payloadEncoded, secret)

  if (signature.length !== expectedSignature.length) {
    return null
  }

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    return null
  }

  try {
    const payload = JSON.parse(fromBase64Url(payloadEncoded))

    if (!payload?.uid || !payload?.email || !Number.isFinite(payload?.exp)) {
      return null
    }

    if (Date.now() >= Number(payload.exp) * 1000) {
      return null
    }

    return { userId: String(payload.uid), email: String(payload.email) }
  } catch {
    return null
  }
}

function getBearerToken(req) {
  const header = String(req.headers.authorization ?? '')

  if (!header.toLowerCase().startsWith('bearer ')) {
    return null
  }

  return header.slice(7).trim()
}

function getCacheValue(cache, key) {
  const hit = cache.get(key)

  if (!hit) {
    return null
  }

  if (Date.now() > hit.expiresAt) {
    cache.delete(key)
    return null
  }

  return hit.value
}

function setCacheValue(cache, key, value, ttlMs) {
  cache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  })
}

function normalizeAppData(raw) {
  return {
    favorites: Array.isArray(raw?.favorites) ? raw.favorites : [],
    trades: Array.isArray(raw?.trades) ? raw.trades : [],
    buyIntents: Array.isArray(raw?.buyIntents) ? raw.buyIntents : [],
    buyAlerts: Array.isArray(raw?.buyAlerts) ? raw.buyAlerts : [],
    sellAlerts: Array.isArray(raw?.sellAlerts) ? raw.sellAlerts : [],
  }
}

function normalizeTicker(ticker) {
  return String(ticker ?? '').trim().toUpperCase().replace(/\.SA$/i, '')
}

function toYahooSymbol(ticker) {
  return `${normalizeTicker(ticker)}.SA`
}

function fromYahooSymbol(symbol) {
  return String(symbol ?? '').replace(/\.SA$/i, '').toUpperCase()
}

function clampRange(range) {
  const allowed = new Set(['1mo', '3mo', '6mo', '1y', '2y', '5y'])
  return allowed.has(range) ? range : '6mo'
}

function clampInterval(interval) {
  const allowed = new Set(['1d', '1wk', '1mo'])
  return allowed.has(interval) ? interval : '1d'
}

function mapRecommendation(value, trend) {
  const key = String(value ?? '').toLowerCase()

  if (key.includes('strong_buy') || key.includes('strong buy') || key.includes('strongbuy')) {
    return 'strong buy'
  }

  if (key.includes('buy')) {
    return 'buy'
  }

  if (key.includes('sell') || key.includes('underperform') || key.includes('reduce')) {
    return 'sell'
  }

  const strongBuyVotes = Number(trend?.strongBuy ?? 0)
  const plainBuyVotes = Number(trend?.buy ?? 0)
  const buyVotes = strongBuyVotes + plainBuyVotes
  const holdVotes = Number(trend?.hold ?? 0)
  const sellVotes = Number(trend?.sell ?? 0) + Number(trend?.strongSell ?? 0)

  if (strongBuyVotes > 0 && strongBuyVotes >= plainBuyVotes && strongBuyVotes > holdVotes && strongBuyVotes > sellVotes) {
    return 'strong buy'
  }

  if (buyVotes > holdVotes && buyVotes > sellVotes) {
    return 'buy'
  }

  if (sellVotes > buyVotes && sellVotes > holdVotes) {
    return 'sell'
  }

  // Sem votos nem chave: sem recomendacao (nunca MANTER por padrao).
  return holdVotes > 0 ? 'hold' : ''
}

function calculateUpsidePercent(currentPrice, targetPrice) {
  if (!Number.isFinite(currentPrice) || currentPrice <= 0 || !Number.isFinite(targetPrice)) {
    return null
  }

  return ((targetPrice - currentPrice) / currentPrice) * 100
}

async function fetchJsonWithTimeout(url) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), YAHOO_HTTP_TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
    })

    if (!response.ok) {
      throw new Error(`Erro HTTP ${response.status} ao consultar fonte externa.`)
    }

    return await response.json()
  } finally {
    clearTimeout(timeout)
  }
}

async function getQuotesByTickers(tickers, options = {}) {
  const bypassCache = options?.bypassCache === true

  if (!tickers.length) {
    return []
  }

  const normalized = [...new Set(tickers.map(normalizeTicker).filter(Boolean))]
  const cachedQuotes = []
  const missing = []

  for (const ticker of normalized) {
    if (bypassCache) {
      missing.push(ticker)
      continue
    }

    const cacheKey = ticker
    const hit = getCacheValue(quoteCache, cacheKey)

    if (hit) {
      cachedQuotes.push(hit)
    } else {
      missing.push(ticker)
    }
  }

  let freshQuotes = []

  if (missing.length) {
    async function fetchQuoteViaChartFallback(ticker) {
      try {
        const symbol = toYahooSymbol(ticker)
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1m`
        const payload = await fetchJsonWithTimeout(url)
        return parseChartQuote(ticker, payload?.chart?.result?.[0])
      } catch {
        return null
      }
    }

    try {
      const symbols = missing.map(toYahooSymbol)
      const results = await yahooFinance.quote(symbols)
      const list = Array.isArray(results) ? results : [results]

      const rawQuotes = list.map((item) => ({
        ticker: fromYahooSymbol(item.symbol),
        name: item.longName ?? item.shortName ?? fromYahooSymbol(item.symbol),
        currency: item.currency ?? 'BRL',
        regularMarketPrice: Number(item.regularMarketPrice ?? NaN),
        regularMarketChangePercent: Number(item.regularMarketChangePercent ?? 0),
        regularMarketTime: item.regularMarketTime ? item.regularMarketTime.toISOString() : null,
        priceKind: 'last-trade',
      }))

      const validQuotes = rawQuotes.filter((quote) => Number.isFinite(quote.regularMarketPrice) && quote.regularMarketPrice > 0)
      const validTickers = new Set(validQuotes.map((quote) => quote.ticker))
      const invalidTickers = missing.filter((ticker) => !validTickers.has(ticker))

      if (invalidTickers.length > 0) {
        const recovered = await Promise.all(invalidTickers.map((ticker) => fetchQuoteViaChartFallback(ticker)))
        freshQuotes = [...validQuotes, ...recovered.filter(Boolean)]
      } else {
        freshQuotes = validQuotes
      }
    } catch {
      const fallbackQuotes = await Promise.all(missing.map((ticker) => fetchQuoteViaChartFallback(ticker)))
      freshQuotes = fallbackQuotes.filter(Boolean)
    }

    for (const quote of freshQuotes) {
      setCacheValue(quoteCache, quote.ticker, quote, QUOTE_CACHE_TTL_MS)
    }
  }

  const quoteByTicker = new Map([...cachedQuotes, ...freshQuotes].map((quote) => [quote.ticker, quote]))
  return normalized.map((ticker) => quoteByTicker.get(ticker)).filter(Boolean)
}

async function getHistoricalDataByTicker(ticker, range = '6mo', interval = '1d') {
  const safeRange = clampRange(range)
  const safeInterval = clampInterval(interval)
  const cacheKey = `${normalizeTicker(ticker)}::${safeRange}::${safeInterval}`
  const cached = getCacheValue(historyCache, cacheKey)

  if (cached) {
    return cached
  }

  const symbol = toYahooSymbol(ticker)
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${encodeURIComponent(safeRange)}&interval=${encodeURIComponent(safeInterval)}&events=div,split`

  const payload = await fetchJsonWithTimeout(url)
  const value = parseChartHistory(payload?.chart?.result?.[0])
  setCacheValue(historyCache, cacheKey, value, HISTORY_CACHE_TTL_MS)
  return value
}

const b3Dividends = createB3DividendSource()

async function getAnalystConsensusByTicker(ticker) {
  const cleanTicker = normalizeTicker(ticker)
  const cached = getCacheValue(analystCache, cleanTicker)
  if (cached) {
    return cached
  }

  const consensus = await analystSource.fetchAnalystConsensus(cleanTicker)
  const recommendation = mapRecommendation(consensus.recommendationRaw, consensus.distribution)

  const data = {
    ticker: cleanTicker,
    targetMean: consensus.targetMean,
    targetMin: consensus.targetMin,
    targetMax: consensus.targetMax,
    distribution: consensus.distribution,
    trendHistory: Array.isArray(consensus.trendHistory) ? consensus.trendHistory : [],
    exDividendDate: consensus.exDividendDate || null,
    recommendation,
    recommendationRaw: consensus.recommendationRaw,
    analystsCount: consensus.analystsCount,
    available: consensus.available,
    stale: consensus.stale,
    fetchedAt: consensus.fetchedAt ?? null,
    // true = a busca falhou (diferente de "sem cobertura de analistas").
    failed: Boolean(consensus.error),
    source: 'yahoo',
  }

  if (data.available && !consensus.stale) {
    setCacheValue(analystCache, cleanTicker, data, ANALYST_CACHE_TTL_MS)
  }
  return data
}

async function getTop10AnalystIdeas() {
  const cached = getCacheValue(top10Cache, 'top10')

  if (cached) {
    return cached
  }

  const items = []

  const jobs = TOP10_CANDIDATES.map(async (ticker) => {
    try {
      const [quotes, analyst] = await Promise.all([
        getQuotesByTickers([ticker]),
        getAnalystConsensusByTicker(ticker),
      ])

      const quote = quotes[0]

      if (!quote || !analyst.available || !Number.isFinite(quote.regularMarketPrice) || !Number.isFinite(analyst.targetMean)) {
        return
      }

      items.push({
        ticker,
        company: quote.name ?? ticker,
        currentPrice: Number(quote.regularMarketPrice),
        targetMean: Number(analyst.targetMean),
        targetMax: Number(analyst.targetMax),
        upside: calculateUpsidePercent(Number(quote.regularMarketPrice), Number(analyst.targetMean)),
        recommendation: analyst.recommendation,
        analystsCount: Number(analyst.analystsCount ?? 0),
      })
    } catch {
      // ignora falha individual para preservar retorno parcial
    }
  })

  await Promise.all(jobs)

  const ranked = items
    .sort((a, b) => {
      const byAnalysts = b.analystsCount - a.analystsCount
      if (byAnalysts !== 0) {
        return byAnalysts
      }

      return Number(b.upside ?? -Infinity) - Number(a.upside ?? -Infinity)
    })
    .slice(0, 10)
    .map((item, index) => ({
      ...item,
      rank: index + 1,
    }))

  setCacheValue(top10Cache, 'top10', ranked, TOP10_CACHE_TTL_MS)
  return ranked
}

export default async function handler(req, res) {
  setCorsHeaders(res)

  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  const url = new URL(req.url, 'http://localhost')
  const pathname = url.pathname
  const requestBody = await readRequestBody(req)

  if (req.method !== 'GET' && req.method !== 'POST' && req.method !== 'PUT') {
    sendJson(res, 405, { error: 'Metodo nao suportado nesta API.' })
    return
  }

  try {
    if (isRetiredRoute(pathname)) {
      sendJson(res, 410, { error: RETIRED_MESSAGE })
      return
    }

    if (pathname.startsWith('/api/auth/') && !isAuthAvailable()) {
      sendJson(res, 503, { error: AUTH_UNAVAILABLE_MESSAGE })
      return
    }

    // Producao sem banco: contas e dados respondem 503, nunca "salvo" em memoria.
    if ((pathname.startsWith('/api/auth/') || pathname === '/api/legacy-cloud/data' || pathname === '/api/decisions') &&
        cloudBlocked(isCloudDatabaseConfigured())) {
      sendJson(res, 503, { error: CLOUD_UNAVAILABLE_MESSAGE })
      return
    }

    if (pathname === '/api/auth/register' && req.method === 'POST') {
      const email = normalizeEmail(requestBody?.email)
      const password = String(requestBody?.password ?? '')

      if (!isValidEmail(email)) {
        sendJson(res, 400, { error: 'Informe um e-mail valido.' })
        return
      }

      if (password.length < 6) {
        sendJson(res, 400, { error: 'A senha deve ter pelo menos 6 caracteres.' })
        return
      }

      const cloudUser = isCloudDatabaseConfigured() ? await getCloudUserByEmail(email) : null

      if (cloudUser || authUsers.has(email)) {
        sendJson(res, 400, { error: 'Ja existe uma conta com esse e-mail.' })
        return
      }

      const { salt, hash } = createPasswordHash(password)
      const user = {
        id: crypto.randomUUID(),
        email,
        passwordHash: hash,
        passwordSalt: salt,
      }

      if (isCloudDatabaseConfigured()) {
        await createCloudUser(user)
      } else {
        authUsers.set(email, user)
      }
      const tokenPayload = createToken(user)

      sendJson(res, 201, {
        token: tokenPayload.token,
        user: { id: user.id, email: user.email },
        expiresAt: tokenPayload.expiresAt,
      })
      return
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const email = normalizeEmail(requestBody?.email)
      const password = String(requestBody?.password ?? '')
      const user = isCloudDatabaseConfigured() ? await getCloudUserByEmail(email) : authUsers.get(email)

      if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
        sendJson(res, 401, { error: 'E-mail ou senha invalidos.' })
        return
      }

      const tokenPayload = createToken(user)

      sendJson(res, 200, {
        token: tokenPayload.token,
        user: { id: user.id, email: user.email },
        expiresAt: tokenPayload.expiresAt,
      })
      return
    }

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const auth = verifyToken(getBearerToken(req))

      if (!auth) {
        sendJson(res, 401, { error: 'Nao autenticado.' })
        return
      }

      sendJson(res, 200, { user: auth })
      return
    }

    if (pathname === '/api/cron/daily-eval') {
      if (!isCronAuthorized(req)) {
        sendJson(res, 401, { error: 'Nao autorizado.' })
        return
      }
      const final = ['1', 'true'].includes(String(url.searchParams.get('final') ?? '').toLowerCase())
      const status = await runDailyEvaluation({ final })
      dailyEvalStatusCache = { at: 0, value: null }
      sendJson(res, status.lastStatus === 'erro' ? 500 : 200, status)
      return
    }

    // F2A: mapa ticker -> CNPJ/tipo a partir da CVM (~2 MB), semanal. Desligado sem MARKET_DATA_ENABLED=1.
    if (pathname === '/api/cron/asset-map') {
      if (!isCronAuthorized(req)) {
        sendJson(res, 401, { error: 'Nao autorizado.' })
        return
      }
      if (!isMarketDataEnabled() || !marketDataStore.configured()) {
        sendJson(res, 200, { lastStatus: 'desligado' })
        return
      }
      const startedAt = new Date().toISOString()
      let status
      try {
        status = { lastRunAt: startedAt, lastStatus: 'ok', ...(await refreshAssetMap({ store: marketDataStore })) }
      } catch (error) {
        status = { lastRunAt: startedAt, lastStatus: 'erro', error: String(error?.message || error).slice(0, 200) }
      }
      await writeCloudDataByUserId(ASSET_MAP_STATUS_KEY, status).catch((error) => console.error('[asset-map]', error?.message || error))
      assetMapStatusCache = { at: 0, value: null }
      sendJson(res, status.lastStatus === 'ok' ? 200 : 500, status)
      return
    }

    // Historico de decisoes (tabela propria). Desligado sem DECISION_HISTORY_ENABLED=1.
    if (pathname === '/api/decisions') {
      const auth = verifyToken(getBearerToken(req))
      if (!auth) {
        sendJson(res, 401, { error: 'Nao autenticado.' })
        return
      }
      const out = await handleDecisions({
        method: req.method,
        userId: auth.userId,
        query: Object.fromEntries(url.searchParams),
        body: requestBody,
      })
      sendJson(res, out.status, out.body)
      return
    }

    if (pathname === '/api/legacy-cloud/data') {
      const auth = verifyToken(getBearerToken(req))

      if (!auth) {
        sendJson(res, 401, { error: 'Nao autenticado.' })
        return
      }

      if (req.method === 'GET') {
        const payload = isCloudDatabaseConfigured()
          ? await getCloudDataByUserId(`legacy:${auth.userId}`)
          : cloudByUserCache.get(`legacy:${auth.userId}`)

        if (!payload) {
          sendJson(res, 404, { error: 'Dados legados em nuvem nao encontrados para este usuario.' })
          return
        }

        sendJson(res, 200, payload)
        return
      }

      if (req.method === 'PUT') {
        if (isCloudDatabaseConfigured()) await snapshotLegacyCloud(`legacy:${auth.userId}`)
        const out = await handleLegacyCloudPut({ userId: auth.userId, body: requestBody })
        sendJson(res, out.status, out.body)
        return
      }

      sendJson(res, 405, { error: 'Metodo nao suportado nesta API.' })
      return
    }

    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'Metodo nao suportado nesta API.' })
      return
    }

    if (pathname === '/api/health') {
      const cloudReady = isCloudDatabaseConfigured()
      // Real round-trip to the database: a paused Supabase project used to report "ok" here.
      if (cloudReady && Date.now() - cloudPingCache.at > CLOUD_PING_TTL_MS) {
        cloudPingCache = { at: Date.now(), result: await pingCloudDatabase() }
      }
      const cloudPing = cloudReady ? cloudPingCache.result : null
      sendJson(res, 200, {
        status: 'ok',
        provider: 'yahoo',
        runtime: 'vercel-function',
        // "supabase" = dados persistem; "memoria" = dados somem a cada redeploy/cold start.
        cloud: cloudReady ? 'supabase' : 'memoria',
        cloudReachable: cloudPing ? cloudPing.ok : null,
        // false = dados de conta em memoria (so Preview/testes); producao recusa sem banco.
        cloudDurable: cloudReady,
        cloudRequired: requiresDurableCloud(),
        cloudError: cloudPing && !cloudPing.ok ? cloudPing.error : null,
        decisionHistory: isDecisionHistoryEnabled() && decisionHistoryStore.configured(),
        // Ultima avaliacao automatica (app fechado): quando, resultado e falhas (contagem).
        dailyEval: await dailyEvalSummary(),
        // F2A: cadastro CVM e retrato do consenso (sem dados de usuario).
        marketData: await marketDataSummary(),
        // So indica SE existe segredo proprio (nunca o valor).
        authAvailable: isAuthAvailable(),
        authSecretConfigured: isAuthSecretConfigured(),
        authSecretStrong: assessTokenSecret().strong,
        cloudDetails: {
          hasUrl: Boolean(String(process.env.SUPABASE_URL ?? '').trim()),
          hasServiceKey: Boolean(String(process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()),
          usersTable: String(process.env.SUPABASE_USERS_TABLE ?? 'invest_track_users').trim(),
          cloudTable: String(process.env.SUPABASE_CLOUD_TABLE ?? 'invest_track_cloud_data').trim(),
        },
      })
      return
    }

    if (pathname === '/api/market/search') {
      const query = String(url.searchParams.get('q') ?? '').trim()

      if (query.length < 2) {
        sendJson(res, 400, { error: 'Informe ao menos 2 caracteres para buscar.' })
        return
      }

      // Em pt-BR o Yahoo manda typeDisp "Ação" e a validacao da biblioteca recusa a resposta
      // inteira; os campos usados abaixo sao conferidos um a um.
      const payload = await yahooFinance.search(query, { lang: 'pt-BR', region: 'BR', quotesCount: 12, newsCount: 0 }, { validateResult: false })
      const entries = (Array.isArray(payload?.quotes) ? payload.quotes : []).filter((item) => item && typeof item.symbol === 'string' && (item.exchange === 'SAO' || item.symbol.endsWith('.SA')))
      // Tipo por evidencia (cadastro CVM > Yahoo); ETF nunca vira FII.
      const quoteTypes = Object.fromEntries(entries.map((item) => [fromYahooSymbol(item.symbol), item.quoteType]))
      const infos = await assetCatalog.lookup(Object.keys(quoteTypes), quoteTypes)

      const results = entries.map((item) => searchResult(item, infos.get(fromYahooSymbol(item.symbol))))

      sendJson(res, 200, { results })
      return
    }

    // F2A: situacao e tipo de ate 60 ativos (carteira + watchlist) em uma chamada.
    if (pathname === '/api/assets/info') {
      const tickers = [...new Set(String(url.searchParams.get('tickers') ?? '').split(',').map(normalizeTicker).filter(Boolean))].slice(0, 60)
      const infos = await assetCatalog.lookup(tickers)
      res.setHeader('Cache-Control', 'private, max-age=3600')
      sendJson(res, 200, { available: assetCatalog.available(), assets: [...infos.values()] })
      return
    }

    if (pathname.startsWith('/api/market/quote/')) {
      const ticker = normalizeTicker(pathname.replace('/api/market/quote/', ''))

      if (!ticker) {
        sendJson(res, 400, { error: 'Ticker invalido.' })
        return
      }

      const forceFresh = String(url.searchParams.get('fresh') ?? '').toLowerCase()
      const bypassCache = forceFresh === '1' || forceFresh === 'true' || forceFresh === 'yes'

      const quotes = await getQuotesByTickers([ticker], { bypassCache })

      if (!quotes.length) {
        sendJson(res, 404, { error: 'Ativo nao encontrado.' })
        return
      }

      sendJson(res, 200, { quote: quotes[0] })
      return
    }

    if (pathname === '/api/market/quotes') {
      const rawTickers = String(url.searchParams.get('tickers') ?? '')
      const tickers = rawTickers
        .split(',')
        .map((value) => normalizeTicker(value))
        .filter(Boolean)

      if (!tickers.length) {
        sendJson(res, 400, { error: 'Parametro tickers invalido.' })
        return
      }

      const forceFresh = String(url.searchParams.get('fresh') ?? '').toLowerCase()
      const bypassCache = forceFresh === '1' || forceFresh === 'true' || forceFresh === 'yes'
      const quotes = await getQuotesByTickers(tickers, { bypassCache })
      sendJson(res, 200, { quotes })
      return
    }

    if (pathname.startsWith('/api/market/history/')) {
      const ticker = normalizeTicker(pathname.replace('/api/market/history/', ''))
      const range = String(url.searchParams.get('range') ?? '6mo')
      const interval = String(url.searchParams.get('interval') ?? '1d')

      if (!ticker) {
        sendJson(res, 400, { error: 'Ticker invalido.' })
        return
      }

      const history = await getHistoricalDataByTicker(ticker, range, interval)
      const prices = Array.isArray(history) ? history : history.points
      const splits = Array.isArray(history) ? [] : history.splits
    const dividends = Array.isArray(history) ? [] : (history.dividends || [])
      sendJson(res, 200, { ticker, range: clampRange(range), interval: clampInterval(interval), prices, splits, dividends })
      return
    }

    // Proventos pela B3 (pagamento, tipo, valor por cota). 200 sempre; failed = B3 fora do ar.
    if (pathname.startsWith('/api/market/dividends/')) {
      const ticker = normalizeTicker(pathname.replace('/api/market/dividends/', ''))
      if (!ticker) {
        sendJson(res, 400, { error: 'Ticker invalido.' })
        return
      }
      try {
        sendJson(res, 200, await b3Dividends.getDividends(ticker))
      } catch {
        sendJson(res, 200, { ticker, source: 'B3', available: false, failed: true, items: [], fetchedAt: null })
      }
      return
    }

    if (pathname.startsWith('/api/market/analyst/')) {
      const ticker = normalizeTicker(pathname.replace('/api/market/analyst/', ''))

      if (!ticker) {
        sendJson(res, 400, { error: 'Ticker invalido.' })
        return
      }

      const data = await getAnalystConsensusByTicker(ticker)

      // 200 sempre: sem cobertura (failed=false) e falha de comunicacao (failed=true)
      // sao estados diferentes que a tela mostra de forma diferente.
      if (!data.available) {
        sendJson(res, 200, { ticker, available: false, failed: data.failed === true, fetchedAt: data.fetchedAt ?? null, exDividendDate: data.exDividendDate ?? null })
        return
      }

      sendJson(res, 200, data)
      return
    }

    if (pathname === '/api/market/top10-analysts') {
      const items = await getTop10AnalystIdeas()
      sendJson(res, 200, { items, generatedAt: new Date().toISOString() })
      return
    }

    sendJson(res, 404, { error: 'Endpoint nao encontrado.' })
  } catch (error) {
    sendJson(res, 502, { error: error?.message ?? 'Falha ao consultar fonte externa.' })
  }
}
