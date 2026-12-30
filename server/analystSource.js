// Analyst consensus source interface. Today: Yahoo Finance, with retry and a
// per-ticker last-good cache. New sources implement the same shape (Phase 2).

const DEFAULT_RETRIES = 3
const DEFAULT_RETRY_DELAY_MS = 400
// Ultimo valor bom so serve ate esta idade; depois e falha (nunca dado velho como atual).
export const MAX_STALE_MS = 3 * 24 * 60 * 60 * 1000
// Erro da fonte que significa "ativo sem dados de analistas" (nao e falha de rede).
const NO_COVERAGE_ERROR = /no fundamentals|not found|no data|quote not found/i

function normalizeTicker(ticker) {
  return String(ticker ?? '').trim().toUpperCase().replace(/\.SA$/i, '')
}

function toYahooSymbol(ticker) {
  return `${normalizeTicker(ticker)}.SA`
}

// null/undefined/'' sao ausentes: Number(null) seria 0 (alvo de R$ 0).
function num(value, fallback = NaN) {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'string' && value.trim() === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function mapSummaryToConsensus(ticker, summary) {
  const financialData = summary?.financialData ?? {}
  const trend = summary?.recommendationTrend?.trend?.[0] ?? {}
  const distribution = {
    strongBuy: num(trend.strongBuy, 0),
    buy: num(trend.buy, 0),
    hold: num(trend.hold, 0),
    sell: num(trend.sell, 0),
    strongSell: num(trend.strongSell, 0),
  }
  const targetMean = num(financialData.targetMeanPrice, NaN)
  const targetLow = num(financialData.targetLowPrice, NaN)
  const targetHigh = num(financialData.targetHighPrice, NaN)
  const analystsCount = num(financialData.numberOfAnalystOpinions, 0)
  // Historico mensal do proprio recommendationTrend (0m, -1m, -2m, -3m): so periodos com votos.
  const trendHistory = (Array.isArray(summary?.recommendationTrend?.trend) ? summary.recommendationTrend.trend : [])
    .map((t) => ({ period: String(t?.period ?? ''), strongBuy: num(t?.strongBuy, 0), buy: num(t?.buy, 0), hold: num(t?.hold, 0), sell: num(t?.sell, 0), strongSell: num(t?.strongSell, 0) }))
    .filter((t) => /^-?\d+m$/.test(t.period) && t.strongBuy + t.buy + t.hold + t.sell + t.strongSell > 0)
  // Data ex informada pela fonte (pode ser a ultima ou a proxima; quem exibe filtra as futuras).
  const exRaw = summary?.calendarEvents?.exDividendDate
  const exMs = exRaw instanceof Date ? exRaw.getTime() : Date.parse(exRaw)
  const exDividendDate = Number.isFinite(exMs) ? new Date(exMs).toISOString() : null
  const available =
    Number.isFinite(targetMean) || Number.isFinite(targetLow) || Number.isFinite(targetHigh) ||
    distribution.strongBuy + distribution.buy + distribution.hold + distribution.sell + distribution.strongSell > 0

  return {
    ticker: normalizeTicker(ticker),
    distribution,
    targetMean, targetLow, targetHigh,
    // keep legacy fields for backward compatibility with existing callers
    targetMin: targetLow, targetMax: targetHigh,
    analystsCount,
    trendHistory,
    exDividendDate,
    recommendationRaw: String(financialData.recommendationKey ?? ''),
    available,
    fetchedAt: null, // stamped by caller layer (Date.now not used in pure map)
    stale: false,
  }
}

export function createAnalystSource(options = {}) {
  let yahooFinance = options.yahooFinance
  const retries = Number.isFinite(options.retries) ? options.retries : DEFAULT_RETRIES
  const retryDelayMs = Number.isFinite(options.retryDelayMs) ? options.retryDelayMs : DEFAULT_RETRY_DELAY_MS
  const lastGood = new Map()

  async function fetchAnalystConsensus(tickerInput) {
    const ticker = normalizeTicker(tickerInput)
    const symbol = toYahooSymbol(ticker)

    let lastError
    for (let attempt = 0; attempt < retries; attempt += 1) {
      try {
        const summary = await yahooFinance.quoteSummary(symbol, {
          modules: ['financialData', 'recommendationTrend', 'calendarEvents'],
        })
        const data = mapSummaryToConsensus(ticker, summary)
        data.fetchedAt = new Date().toISOString()
        if (data.available) {
          lastGood.set(ticker, { ...data })
        }
        return data
      } catch (error) {
        lastError = error
        if (attempt < retries - 1 && retryDelayMs > 0) {
          await sleep(retryDelayMs * (attempt + 1))
        }
      }
    }

    const cached = lastGood.get(ticker)
    const age = cached ? Date.now() - Date.parse(cached.fetchedAt) : Infinity
    if (cached && age <= MAX_STALE_MS) {
      return { ...cached, stale: true }
    }
    const noCoverage = NO_COVERAGE_ERROR.test(String(lastError?.message ?? ''))
    return {
      ticker,
      distribution: { strongBuy: 0, buy: 0, hold: 0, sell: 0, strongSell: 0 },
      targetMean: NaN, targetLow: NaN, targetHigh: NaN, targetMin: NaN, targetMax: NaN,
      analystsCount: 0,
      recommendationRaw: '',
      available: false,
      fetchedAt: new Date().toISOString(),
      stale: false,
      // sem cobertura nao e erro: a consulta respondeu, so nao ha analistas.
      error: noCoverage ? undefined : String(lastError?.message ?? 'sem dados'),
    }
  }

  return {
    fetchAnalystConsensus,
    _setYahoo(next) { yahooFinance = next }, // test hook
  }
}
