// Qualidade de dados de mercado e indicadores tecnicos. Puro.
// Consumido pelos testes (import) e pelo navegador (window.MarketData).
import { sessionInfo, lastCompletedSession, tradingDaysBetween, brtDateKey, SESSION_STATE } from './b3Calendar.js'

// Validade de cotacao em dois niveis:
// - analysisValid: o preco serve para avaliar a posicao (valor, upside, decisao).
// - triggerValid: o preco representa o mercado AGORA e pode disparar gatilho
//   operacional (stop, trailing, alvo, recompra, alertas).
// A idade e medida contra o calendario de pregoes da B3, nunca contra a hora da busca.
export const QUOTE_STATUS = {
  LIVE: 'live', // tempo real (nenhuma fonte atual e; Yahoo tem ~15 min de atraso)
  DELAYED: 'delayed', // pregao em andamento, negocio recente dentro do atraso da fonte
  NO_RECENT_TRADE: 'no-recent-trade', // pregao aberto, mas o ultimo negocio de hoje e antigo
  PREVIOUS_CLOSE: 'previous-close', // fechamento de um pregao anterior ao vigente
  LAST_CLOSE: 'last-close', // mercado fechado: fechamento do ultimo pregao concluido
  UNKNOWN_TIME: 'unknown-time', // preco sem horario confiavel do negocio
  STALE: 'stale', // 2+ pregoes atrasada
  UNAVAILABLE: 'unavailable',
  INVALID: 'invalid',
}

export const QUOTE_STATUS_LABEL = {
  live: 'Tempo real',
  delayed: 'Atraso ~15 min',
  'no-recent-trade': 'Sem negocio recente',
  'previous-close': 'Fechamento anterior',
  'last-close': 'Ultimo fechamento',
  'unknown-time': 'Horario desconhecido',
  stale: 'Desatualizada',
  unavailable: 'Indisponivel',
  invalid: 'Invalida',
}

export const MARKET_DATA_CONFIG = {
  // Atraso conhecido da fonte (Yahoo/B3 ~15 min). Fonte com atraso 0 seria "tempo real".
  sourceDelayMs: 15 * 60 * 1000,
  // Folga alem do atraso da fonte para o negocio ainda contar como recente.
  intradayMaxLagMs: 30 * 60 * 1000,
  futureToleranceMs: 10 * 60 * 1000,
  // Historico: pregoes de atraso tolerados, lacunas toleradas e tamanho minimo.
  historyMaxSessionsBehind: 1,
  historyMaxMissingSessions: 3,
  historyGapWindow: 120,
  historyMinBars: 30,
  volumeLookback: 20,
  volumeMinSamples: 10,
}

// Fontes que nunca representam preco de mercado.
const NON_MARKET_SOURCES = new Set(['portfolio-avg', 'avg-price'])

// Number(null) === 0 e Number('') === 0: aqui ausente continua ausente.
export function toFiniteNumber(value, fallback = NaN) {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'string' && value.trim() === '') return fallback
  if (typeof value === 'boolean') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function isMissing(value) {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '') ||
    (typeof value === 'number' && Number.isNaN(value))
}

function parseTime(value) {
  if (value === null || value === undefined || value === '') return NaN
  if (typeof value === 'number') return value
  const t = Date.parse(String(value))
  return Number.isFinite(t) ? t : NaN
}

const ANALYSIS_OK = new Set(['live', 'delayed', 'no-recent-trade', 'previous-close', 'last-close', 'unknown-time'])
const TRIGGER_OK = new Set(['live', 'delayed', 'last-close'])

export function classifyQuote(quote, nowMs = Date.now(), config = MARKET_DATA_CONFIG) {
  const result = (status, price = NaN, ageMs = NaN, reason = '') => ({
    status,
    label: QUOTE_STATUS_LABEL[status],
    price,
    ageMs,
    reason,
    analysisValid: ANALYSIS_OK.has(status),
    triggerValid: TRIGGER_OK.has(status),
    // Compatibilidade: "actionable" = valido para analise.
    actionable: ANALYSIS_OK.has(status),
    sourceDelayMin: Math.round(config.sourceDelayMs / 60000),
  })

  if (!quote || typeof quote !== 'object') return result(QUOTE_STATUS.UNAVAILABLE)

  const source = String(quote.source || '')
  if (isMissing(quote.price) && !NON_MARKET_SOURCES.has(source)) return result(QUOTE_STATUS.UNAVAILABLE)
  if (source === 'unavailable') return result(QUOTE_STATUS.UNAVAILABLE)
  if (NON_MARKET_SOURCES.has(source)) return result(QUOTE_STATUS.INVALID, NaN, NaN, 'preco medio nao e cotacao')

  const price = toFiniteNumber(quote.price)
  if (!Number.isFinite(price) || price <= 0) return result(QUOTE_STATUS.INVALID, NaN, NaN, 'preco impossivel')

  // A fonte declarou que o preco e o fechamento anterior (sem negocio no pregao vigente).
  if (quote.priceKind === 'previous-close') {
    return result(QUOTE_STATUS.PREVIOUS_CLOSE, price, NaN, 'fonte devolveu o fechamento anterior')
  }

  // fetchedAt e a hora da BUSCA, nao do negocio: nao serve como evidencia.
  const quoteTime = parseTime(quote.quoteTime)
  if (!Number.isFinite(quoteTime)) return result(QUOTE_STATUS.UNKNOWN_TIME, price, NaN, 'sem horario do negocio')
  if (quoteTime - nowMs > config.futureToleranceMs) return result(QUOTE_STATUS.INVALID, NaN, NaN, 'horario no futuro')

  const ageMs = Math.max(0, nowMs - quoteTime)
  const quoteKey = brtDateKey(quoteTime)
  const fromHistory = source.startsWith('historical')
  const info = sessionInfo(nowMs)
  const estimated = info.session?.estimated === true || lastCompletedSession(nowMs)?.estimated === true
  const tag = (r) => (estimated ? { ...r, calendarEstimated: true } : r)

  if (info.state === SESSION_STATE.OPEN) {
    if (quoteKey === info.dateKey) {
      // Barra diaria do historico nao tem o horario do ultimo negocio.
      if (fromHistory) return tag(result(QUOTE_STATUS.UNKNOWN_TIME, price, ageMs, 'barra parcial do historico'))
      if (quoteTime < info.session.openMs) return tag(result(QUOTE_STATUS.PREVIOUS_CLOSE, price, ageMs, 'antes da abertura de hoje'))
      if (ageMs <= config.sourceDelayMs + config.intradayMaxLagMs) {
        return tag(result(config.sourceDelayMs === 0 ? QUOTE_STATUS.LIVE : QUOTE_STATUS.DELAYED, price, ageMs))
      }
      return tag(result(QUOTE_STATUS.NO_RECENT_TRADE, price, ageMs, 'ultimo negocio de hoje e antigo'))
    }
    const behind = tradingDaysBetween(quoteKey, info.dateKey)
    if (behind <= 1) return tag(result(QUOTE_STATUS.PREVIOUS_CLOSE, price, ageMs, 'pregao aberto, sem negocio de hoje'))
    return tag(result(QUOTE_STATUS.STALE, price, ageMs, `${behind} pregoes de atraso`))
  }

  const reference = lastCompletedSession(nowMs)?.dateKey
  if (!reference || quoteKey >= reference) return tag(result(QUOTE_STATUS.LAST_CLOSE, price, ageMs))
  const behind = tradingDaysBetween(quoteKey, reference)
  if (behind <= 1) return tag(result(QUOTE_STATUS.PREVIOUS_CLOSE, price, ageMs, 'falta o fechamento do ultimo pregao'))
  return result(QUOTE_STATUS.STALE, price, ageMs, `${behind} pregoes de atraso`)
}

// --- Historico --------------------------------------------------------------

export function cleanHistory(points) {
  if (!Array.isArray(points)) return []
  const byDate = new Map()
  for (const p of points) {
    if (!p || typeof p !== 'object') continue
    const close = toFiniteNumber(p.close)
    const t = parseTime(p.date)
    if (!Number.isFinite(close) || close <= 0 || !Number.isFinite(t)) continue
    const key = brtDateKey(t)
    const volume = toFiniteNumber(p.volume)
    const high = toFiniteNumber(p.high)
    byDate.set(key, {
      date: p.date,
      time: t,
      close,
      high: Number.isFinite(high) && high > 0 ? high : NaN,
      volume: Number.isFinite(volume) && volume >= 0 ? volume : NaN,
    })
  }
  return [...byDate.values()].sort((a, b) => a.time - b.time)
}

// Razao de preco entre dois fechamentos que coincide com desdobramento/grupamento
// tipico (2:1, 3:1, 10:1...) indica serie nao ajustada.
const SPLIT_RATIOS = [2, 3, 4, 5, 8, 10, 20, 25, 50, 100]
function splitLikeJump(prev, next) {
  const r = next / prev
  const big = r >= 1 ? r : 1 / r
  return SPLIT_RATIOS.some((k) => Math.abs(big / k - 1) <= 0.02)
}

// Estado do historico diario medido em pregoes da B3. Durante o pregao, a barra
// de hoje e parcial e fica fora de "completed" (base dos indicadores).
export function historyStatus(points, nowMs = Date.now(), config = MARKET_DATA_CONFIG) {
  const out = (status, extra = {}) => ({
    status,
    usable: status === 'ok',
    completed: [],
    partial: null,
    lastSessionKey: null,
    sessionsBehind: NaN,
    missingSessions: 0,
    reason: '',
    ...extra,
  })
  const raw = Array.isArray(points) ? points : []
  const clean = cleanHistory(raw)
  if (!clean.length) return out('empty', { reason: 'sem historico' })

  if (clean.some((p) => p.time - nowMs > config.futureToleranceMs)) {
    return out('inconsistent', { reason: 'barra com data no futuro' })
  }

  const info = sessionInfo(nowMs)
  let completed = clean
  let partial = null
  const last = clean[clean.length - 1]
  if (info.state === SESSION_STATE.OPEN && brtDateKey(last.time) === info.dateKey) {
    partial = last
    completed = clean.slice(0, -1)
  }
  if (completed.length < config.historyMinBars) {
    return out('insufficient', { completed, partial, reason: `${completed.length} pregoes no historico` })
  }

  const window = completed.slice(-config.historyGapWindow)
  for (let i = 1; i < window.length; i += 1) {
    if (splitLikeJump(window[i - 1].close, window[i].close)) {
      return out('inconsistent', { completed, partial, reason: `salto de preco em ${brtDateKey(window[i].time)} compativel com desdobramento/grupamento nao ajustado` })
    }
  }

  const firstKey = brtDateKey(window[0].time)
  const lastKey = brtDateKey(window[window.length - 1].time)
  const expected = tradingDaysBetween(firstKey, lastKey) + 1
  const present = new Set(window.map((p) => brtDateKey(p.time))).size
  const missingSessions = Math.max(0, expected - present)
  const reference = lastCompletedSession(nowMs)?.dateKey
  const sessionsBehind = reference ? tradingDaysBetween(lastKey, reference) : NaN
  const base = { completed, partial, lastSessionKey: lastKey, sessionsBehind, missingSessions }

  if (missingSessions > config.historyMaxMissingSessions) {
    return out('gaps', { ...base, reason: `${missingSessions} pregoes faltando no historico` })
  }
  if (!(sessionsBehind <= config.historyMaxSessionsBehind)) {
    return out('stale', { ...base, reason: `historico ${sessionsBehind} pregoes atrasado` })
  }
  return out('ok', base)
}

export function historyIsFresh(points, nowMs = Date.now()) {
  return historyStatus(points, nowMs).usable
}

export function calculateSMA(points, period) {
  const clean = cleanHistory(points)
  if (!Number.isInteger(period) || period <= 0 || clean.length < period) return null
  const slice = clean.slice(-period)
  return slice.reduce((acc, p) => acc + p.close, 0) / period
}

// RSI de Wilder: media simples nas primeiras `period` variacoes, depois suavizacao.
// Serie sem nenhuma variacao nao tem RSI definido (null), em vez de 100.
export function calculateRSI(points, period = 14) {
  const clean = cleanHistory(points)
  if (clean.length < period + 1) return null

  let avgGain = 0
  let avgLoss = 0
  for (let i = 1; i <= period; i += 1) {
    const change = clean[i].close - clean[i - 1].close
    if (change > 0) avgGain += change
    else avgLoss -= change
  }
  avgGain /= period
  avgLoss /= period

  for (let i = period + 1; i < clean.length; i += 1) {
    const change = clean[i].close - clean[i - 1].close
    avgGain = (avgGain * (period - 1) + Math.max(change, 0)) / period
    avgLoss = (avgLoss * (period - 1) + Math.max(-change, 0)) / period
  }

  if (avgGain === 0 && avgLoss === 0) return null
  if (avgLoss === 0) return 100
  const rs = avgGain / avgLoss
  return 100 - 100 / (1 + rs)
}

// Volatilidade anualizada (%): desvio padrao dos retornos diarios (log) dos ultimos
// `period` pregoes x raiz de 252. Menos de 20 retornos = indefinida (null).
export function calculateVolatility(points, period = 60) {
  const clean = cleanHistory(points).slice(-(period + 1))
  const rets = []
  for (let i = 1; i < clean.length; i += 1) {
    if (clean[i - 1].close > 0 && clean[i].close > 0) rets.push(Math.log(clean[i].close / clean[i - 1].close))
  }
  if (rets.length < 20) return null
  const mean = rets.reduce((a, r) => a + r, 0) / rets.length
  const variance = rets.reduce((a, r) => a + (r - mean) ** 2, 0) / (rets.length - 1)
  return Math.sqrt(variance) * Math.sqrt(252) * 100
}

// Media de volume dos pregoes ANTERIORES ao ultimo (o ultimo pode estar incompleto).
export function volumeStats(points, config = MARKET_DATA_CONFIG) {
  const clean = cleanHistory(points)
  if (!clean.length) return { latestVolume: NaN, avgVolume: NaN }
  const latest = clean[clean.length - 1].volume
  const previous = clean
    .slice(-(config.volumeLookback + 1), -1)
    .map((p) => p.volume)
    .filter((v) => Number.isFinite(v) && v > 0)
  const avgVolume = previous.length >= config.volumeMinSamples
    ? previous.reduce((a, b) => a + b, 0) / previous.length
    : NaN
  return {
    latestVolume: Number.isFinite(latest) && latest > 0 ? latest : NaN,
    avgVolume,
  }
}

// --- Proventos ----------------------------------------------------------------
// Fonte (Yahoo, no mesmo historico diario): data EX e valor bruto por acao/cota.
// Nao informa data de pagamento nem separa dividendo, JCP (IR retido) e rendimento de FII.
export function dividendsInMonth(dividends, nowMs = Date.now()) {
  const month = brtDateKey(nowMs).slice(0, 7)
  return (Array.isArray(dividends) ? dividends : [])
    .map((d) => {
      const ms = Date.parse(d?.date)
      return { exDate: Number.isFinite(ms) ? brtDateKey(ms) : '', amount: toFiniteNumber(d?.amount) }
    })
    .filter((d) => d.exDate.startsWith(month) && d.amount > 0)
    .sort((a, b) => a.exDate.localeCompare(b.exDate))
}

// Cotas com direito ao provento (posse ate a vespera da data EX), pelas operacoes registradas:
// tira compras feitas na data EX ou depois e devolve vendas feitas na data EX ou depois.
// O lote inicial nao tem data de compra: se o ativo foi cadastrado na data EX ou depois,
// a quantidade fica marcada como incerta (certain: false), nunca corrigida por suposicao.
export function heldQuantityOn(exDate, { quantity, purchases = [], sales = [], createdAt = null } = {}) {
  let qty = Math.max(0, toFiniteNumber(quantity, 0))
  const day = (v) => String(v || '').slice(0, 10)
  let certain = true
  for (const p of Array.isArray(purchases) ? purchases : []) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(day(p?.date))) { certain = false; continue }
    if (day(p.date) >= exDate) qty -= Math.max(0, toFiniteNumber(p.quantity, 0))
  }
  for (const s of Array.isArray(sales) ? sales : []) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(day(s?.date))) { certain = false; continue }
    if (day(s.date) >= exDate) qty += Math.max(0, toFiniteNumber(s.quantity, 0))
  }
  const created = Date.parse(createdAt)
  if (Number.isFinite(created) && brtDateKey(created) >= exDate) certain = false
  return { quantity: Math.max(0, qty), certain }
}

export function dayChangePct(points) {
  const clean = cleanHistory(points)
  if (clean.length < 2) return NaN
  const prev = clean[clean.length - 2].close
  const last = clean[clean.length - 1].close
  return ((last - prev) / prev) * 100
}
