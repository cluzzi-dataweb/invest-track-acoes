// Montagem das entradas do motor (lib/engine.js) a partir de cotacao, historico, analistas,
// posicao, trailing e concentracao. Usado pelo app (window.Evaluation) e pela avaliacao
// diaria no servidor: as MESMAS funcoes, sem regra duplicada. Puro: sem DOM, sem rede.

import { classifyQuote, historyStatus, calculateSMA, calculateRSI, calculateVolatility, volumeStats, dayChangePct } from './marketData.js'
import { isTrailingReliable } from './trailing.js'
import { assessConcentration, resolveLimits } from './concentration.js'
import { evaluate, resolveEngineConfig } from './engine.js'

export function toNumber(value, fallback = 0) {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'string' && value.trim() === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function normalizeTicker(ticker) {
  return String(ticker || '').trim().toUpperCase().replace(/\.SA$/, '')
}

// Data/hora curta em pt-BR. O app usa o fuso do aparelho; o servidor passa America/Sao_Paulo.
export function dateFormatter(timeZone) {
  const f = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', ...(timeZone ? { timeZone } : {}) })
  return (value) => {
    if (!value) return '-'
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? '-' : f.format(d)
  }
}

function fmtDayKey(key) {
  if (!key) return null
  const [y, m, d] = String(key).split('-')
  return d && m && y ? `${d}/${m}/${y}` : String(key)
}

export function quoteSourceLabel(source) {
  const s = String(source || '')
  if (!s || s === 'unavailable') return null
  if (s.startsWith('historical')) return 'Yahoo Finance (historico diario)'
  if (s === 'top10') return 'Top 10 (servidor)'
  return 'Yahoo Finance'
}

// Retrato dos dados de mercado de um ticker: qualidade da cotacao + indicadores.
export function marketSnapshot({ quote = null, history = [], splits = [] } = {}, nowMs = Date.now()) {
  const historical = Array.isArray(history) ? history : []
  const quoteState = classifyQuote(quote, nowMs)
  // Historico medido em pregoes; indicadores so sobre pregoes concluidos.
  const historyState = historyStatus(historical, nowMs)
  const completed = historyState.completed || []
  const volume = volumeStats(historical)
  return {
    quoteState,
    historical,
    splits: Array.isArray(splits) ? splits : [],
    historyState,
    technicalFresh: historyState.usable === true,
    sma50: historyState.usable ? calculateSMA(completed, 50) : null,
    rsi: historyState.usable ? calculateRSI(completed, 14) : null,
    volatilityPct: historyState.usable ? calculateVolatility(completed, 60) : null,
    dayDropPct: dayChangePct(historical),
    latestVolume: volume.latestVolume,
    avgVolume: volume.avgVolume,
  }
}

// Sem cotacao de mercado, valor atual e resultado ficam indefinidos (nunca o preco medio).
export function calculatePnL(asset, currentPrice) {
  const invested = toNumber(asset?.quantity) * toNumber(asset?.avgPrice)
  const hasPrice = Number.isFinite(currentPrice) && currentPrice > 0
  const current = hasPrice ? toNumber(asset.quantity) * currentPrice : NaN
  const pnl = hasPrice ? current - invested : NaN
  const pnlPct = hasPrice && invested > 0 ? (pnl / invested) * 100 : NaN
  return { invested, current, pnl, pnlPct }
}

export function engineQuoteInput(quoteState, quote, fmt = dateFormatter()) {
  return {
    price: quoteState?.price,
    status: quoteState?.status,
    label: quoteState?.label,
    analysisValid: quoteState?.analysisValid === true,
    triggerValid: quoteState?.triggerValid === true,
    quoteTime: quote?.quoteTime ? fmt(quote.quoteTime) : null,
    source: quoteSourceLabel(quote?.source),
    sourceDelayMin: toNumber(quoteState?.sourceDelayMin, 15),
    calendarEstimated: quoteState?.calendarEstimated === true,
  }
}

export function engineHistoryInput(market) {
  const h = market?.historyState || {}
  return {
    usable: market?.technicalFresh === true,
    status: h.status,
    reason: h.reason,
    sma50: market?.sma50,
    rsi: market?.rsi,
    volatilityPct: market?.volatilityPct,
    dayChangePct: market?.dayDropPct,
    latestVolume: market?.latestVolume,
    avgVolume: market?.avgVolume,
    sessions: Array.isArray(h.completed) ? h.completed.length : null,
    lastSessionKey: fmtDayKey(h.lastSessionKey),
  }
}

export function engineAnalystInput(analyst, fmt = dateFormatter()) {
  const a = analyst || {}
  return {
    available: a.available === true,
    analystsCount: toNumber(a.analystsCount, 0),
    targetMean: toNumber(a.targetMean, NaN),
    targetMin: toNumber(a.targetMin, NaN),
    targetMax: toNumber(a.targetMax, NaN),
    distribution: a.distribution || null,
    recommendationRaw: a.recommendationRaw || a.recommendation || '',
    fetchedAt: a.fetchedAt ? fmt(a.fetchedAt) : null,
    stale: a.available === true && a.stale === true,
    coverage: a.coverage || (a.available ? 'ok' : 'unknown'),
    source: a.available ? (a.source === 'top10' ? 'Top 10 (servidor)' : 'Yahoo Finance (consenso)') : null,
  }
}

// Maxima do trailing so entra validada (meta confiavel); senao o motor ve "pendente".
export function engineTrailingInput(asset, meta, storedHighRaw) {
  if (!(toNumber(asset?.trailingStop, NaN) > 0)) return null
  const reliable = isTrailingReliable(meta, storedHighRaw)
  const stored = toNumber(storedHighRaw, NaN)
  return {
    reliable,
    status: meta?.status || (reliable ? 'none' : 'pending'),
    high: reliable ? stored : NaN,
    storedHigh: stored,
    suggestedHigh: toNumber(meta?.suggestedHigh, NaN),
    reason: meta?.reason || (reliable ? '' : 'maxima ainda nao validada contra o historico'),
  }
}

// Parametros efetivos do motor: os criterios de oportunidade do usuario (os mesmos do
// app original) dentro dos limites do formulario. App e avaliacao diaria usam este.
export function engineParamsFor(settings = {}) {
  return resolveEngineConfig({
    minAnalysts: settings.opportunityMinAnalysts,
    attractiveUpsidePct: settings.opportunityMinUpsidePct,
    requireBuy: settings.opportunityRequireBuy !== false,
  })
}

// Linha basica de uma posicao (o app acrescenta campos de tela por cima).
export function positionRow({ asset, quote = null, history = [], splits = [], analyst = null }, nowMs = Date.now()) {
  const market = marketSnapshot({ quote, history, splits }, nowMs)
  const quoteState = market.quoteState
  const pnl = calculatePnL(asset, quoteState.price)
  return {
    ticker: normalizeTicker(asset?.ticker),
    asset,
    quote: quote || {},
    analyst: analyst || { available: false, analystsCount: 0, targetMean: NaN },
    market,
    quoteState,
    currentPrice: quoteState.price,
    investedValue: pnl.invested,
    currentValue: pnl.current,
    pnlValue: pnl.pnl,
    pnlPct: pnl.pnlPct,
  }
}

// Peso na carteira (cobertura parcial = limite superior) e decisao do motor por posicao.
// ctx: { settings, trailingHighs, trailingMeta, previousProtection(ticker), fmt, params }
export function evaluatePositions(rows, ctx = {}) {
  const settings = ctx.settings || {}
  const fmt = ctx.fmt || dateFormatter()
  const params = ctx.params || engineParamsFor(settings)
  const limits = resolveLimits(settings)
  const assessment = assessConcentration(rows.map((row, index) => ({ id: index, value: row.currentValue })), limits)
  return rows.map((row, index) => {
    const conc = assessment.byId.get(index)
    const asset = row.asset || {}
    const decision = evaluate({
      ticker: row.ticker,
      context: 'position',
      quote: engineQuoteInput(row.quoteState, row.quote, fmt),
      history: engineHistoryInput(row.market),
      analyst: engineAnalystInput(row.analyst, fmt),
      position: {
        quantity: toNumber(asset.quantity, NaN),
        avgPrice: toNumber(asset.avgPrice, NaN),
        pnlPct: row.pnlPct,
        buyMorePrice: toNumber(asset.buyMorePrice, NaN),
        stopLossPct: toNumber(asset.stopLoss, NaN),
        trailingPct: toNumber(asset.trailingStop, NaN),
        sellTarget: toNumber(asset.sellTargetPrice, NaN),
      },
      trailing: engineTrailingInput(asset, ctx.trailingMeta?.[row.ticker], ctx.trailingHighs?.[row.ticker]),
      previous: typeof ctx.previousProtection === 'function' ? ctx.previousProtection(row.ticker) : null,
      concentration: conc,
      limits,
      registry: typeof ctx.registry === 'function' ? ctx.registry(row.ticker) : null,
    }, params.config, params.paramsId)
    return { ...row, weightPct: conc.weightPct, weightKind: conc.kind, concentration: conc, concentrationCoverage: assessment.coverage, decision }
  })
}

// Ativo fora da carteira (watchlist / Top 10).
export function evaluateWatch({ ticker, quoteState, quote, market, analyst }, ctx = {}) {
  const fmt = ctx.fmt || dateFormatter()
  const params = ctx.params || engineParamsFor(ctx.settings || {})
  return evaluate({
    ticker,
    context: 'watch',
    quote: engineQuoteInput(quoteState, quote, fmt),
    history: engineHistoryInput(market),
    analyst: engineAnalystInput(analyst, fmt),
    registry: typeof ctx.registry === 'function' ? ctx.registry(normalizeTicker(ticker)) : null,
  }, params.config, params.paramsId)
}

// --- Dados da API -> formato usado pelo motor (app e servidor) ----------------------

export function quoteFromApi(q, source = 'backend') {
  const ticker = normalizeTicker(q?.ticker)
  const price = toNumber(q?.regularMarketPrice, NaN)
  if (!ticker || !Number.isFinite(price) || price <= 0) return null
  return {
    ticker,
    name: q?.name || ticker,
    price,
    variationPct: toNumber(q?.regularMarketChangePercent, 0),
    source,
    priceKind: q?.priceKind || 'last-trade',
    quoteTime: q?.regularMarketTime || null,
  }
}

// Estado da opiniao dos analistas, sempre explicito:
//  ok (consulta atual) | stale (consulta falhou; ultimo valor bom, com a data dele)
//  none (consulta ok, a fonte nao tem cobertura: comum em FII) | failed (falha de comunicacao)
// fetchedAt e a data da CONSULTA, nunca a data de publicacao (a fonte nao informa).
export function analystUnavailable(ticker, coverage) {
  return {
    ticker: normalizeTicker(ticker),
    targetMean: NaN, targetMin: NaN, targetMax: NaN,
    distribution: null, recommendation: '-', recommendationRaw: '', analystsCount: 0,
    stale: false, available: false, coverage: coverage === 'none' ? 'none' : 'failed',
    fetchedAt: null, source: 'unavailable',
  }
}

export function analystFromApi(payload, ticker) {
  if (payload?.available === false) {
    return { ...analystUnavailable(ticker ?? payload?.ticker, payload?.failed ? 'failed' : 'none'), fetchedAt: payload?.fetchedAt || null, exDividendDate: payload?.exDividendDate || null }
  }
  const stale = payload?.stale === true
  return {
    fetchedAt: payload?.fetchedAt || null,
    coverage: stale ? 'stale' : 'ok',
    ticker: normalizeTicker(ticker ?? payload?.ticker),
    targetMean: toNumber(payload?.targetMean, NaN),
    targetMin: toNumber(payload?.targetMin, NaN),
    targetMax: toNumber(payload?.targetMax, NaN),
    distribution: payload?.distribution && typeof payload.distribution === 'object' ? payload.distribution : null,
    recommendation: payload?.recommendation || '-',
    recommendationRaw: payload?.recommendationRaw || '',
    analystsCount: toNumber(payload?.analystsCount, 0),
    trendHistory: Array.isArray(payload?.trendHistory) ? payload.trendHistory : [],
    exDividendDate: payload?.exDividendDate || null,
    stale: payload?.stale === true,
    available: true,
    source: 'backend',
  }
}
