// Pure, dependency-free analyst consensus.
// Consumed by Node tests (import) and the browser (window.Consensus shim).

export const CONSENSUS_CONFIG = {
  weights: { coverage: 0.40, agreement: 0.35, tightness: 0.25 },
  coverageFullAt: 15, // analysts count for maximum coverage component
  highConviction: 65, // conviction >= this is "alta conviccao"
  labelThresholds: { strongBuy: 1.5, buy: 0.5, hold: -0.5, sell: -1.5 },
}

// Ausente (null, undefined, '') continua ausente: Number(null) seria 0.
function toNumber(value, fallback = NaN) {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'string' && value.trim() === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n))
}

// Media das recomendacoes so pela distribuicao (-2 venda forte .. +2 compra forte).
function distributionMean(d) {
  const sb = toNumber(d?.strongBuy, 0), b = toNumber(d?.buy, 0), h = toNumber(d?.hold, 0), s = toNumber(d?.sell, 0), ss = toNumber(d?.strongSell, 0)
  const total = sb + b + h + s + ss
  return total > 0 ? (2 * sb + b - s - 2 * ss) / total : NaN
}

// Tendencia do consenso: mes atual (0m) x o mais antigo disponivel (ate -3m) do proprio
// recommendationTrend. Variacao da media >= 0,2 = melhorando; <= -0,2 = piorando (mudanca de um analista so nao e tendencia).
// Contexto apenas: nao entra na decisao nem na nota.
export function consensusTrend(history, threshold = 0.2) {
  const list = (Array.isArray(history) ? history : [])
    .map((t) => ({ ...t, months: Math.abs(parseInt(String(t?.period ?? ''), 10)), mean: distributionMean(t) }))
    .filter((t) => Number.isFinite(t.months) && Number.isFinite(t.mean))
    .sort((a, b) => a.months - b.months)
  const now = list.find((t) => t.months === 0)
  const old = list.filter((t) => t.months > 0).pop()
  if (!now || !old) return null
  const delta = now.mean - old.mean
  const direction = delta >= threshold ? 'up' : delta <= -threshold ? 'down' : 'flat'
  return { direction, delta, months: old.months, from: old, to: now }
}

export function consensusLabelFromScore(score) {
  if (!Number.isFinite(score)) return 'MANTER'
  const t = CONSENSUS_CONFIG.labelThresholds
  if (score >= t.strongBuy) return 'COMPRA FORTE'
  if (score >= t.buy) return 'COMPRA'
  if (score > t.hold) return 'MANTER'
  if (score > t.sell) return 'VENDA'
  return 'VENDA FORTE'
}

function scoreFromRawRecommendation(raw) {
  const n = String(raw ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!n || n === '-' || n.includes('indispon')) return NaN
  if (n === 'strong buy' || n === 'strongbuy' || n === 'compra forte') return 2
  if (n === 'buy' || n === 'outperform' || n === 'overweight' || n === 'compra') return 1
  if (n === 'hold' || n === 'neutral' || n === 'manter') return 0
  if (n === 'sell' || n === 'underperform' || n === 'underweight' || n === 'reduce' || n === 'venda') return -1
  if (n === 'strong sell' || n === 'strongsell' || n === 'venda forte') return -2
  return NaN
}

export function computeConsensus(analyst) {
  const dist = analyst?.distribution || {}
  const sb = toNumber(dist.strongBuy, 0)
  const b = toNumber(dist.buy, 0)
  const h = toNumber(dist.hold, 0)
  const s = toNumber(dist.sell, 0)
  const ss = toNumber(dist.strongSell, 0)
  const distTotal = sb + b + h + s + ss
  const hasDistribution = distTotal > 0

  const analystsCount = toNumber(analyst?.analystsCount, distTotal) || distTotal

  let score
  if (hasDistribution) {
    score = (2 * sb + 1 * b + 0 * h - 1 * s - 2 * ss) / distTotal
  } else {
    score = scoreFromRawRecommendation(analyst?.recommendationRaw ?? analyst?.recommendation)
  }

  if (!Number.isFinite(score)) {
    return { label: '-', score: null, conviction: 0, available: false, highConviction: false, components: null }
  }

  const label = consensusLabelFromScore(score)
  const coverage = clamp((analystsCount || 0) / CONSENSUS_CONFIG.coverageFullAt, 0, 1)

  let agreement
  if (hasDistribution) {
    const side =
      label === 'COMPRA FORTE' || label === 'COMPRA' ? sb + b
      : label === 'VENDA FORTE' || label === 'VENDA' ? s + ss
      : h
    agreement = side / distTotal
  } else {
    agreement = 0.5
  }

  const targetLow = toNumber(analyst?.targetLow ?? analyst?.targetMin, NaN)
  const targetMean = toNumber(analyst?.targetMean, NaN)
  const targetHigh = toNumber(analyst?.targetHigh ?? analyst?.targetMax, NaN)
  const hasTargets =
    Number.isFinite(targetLow) && Number.isFinite(targetHigh) &&
    Number.isFinite(targetMean) && targetMean > 0 && targetHigh >= targetLow

  const weights = { ...CONSENSUS_CONFIG.weights }
  let tightness = 0
  if (hasTargets) {
    const dispersion = (targetHigh - targetLow) / targetMean
    tightness = clamp(1 - dispersion, 0, 1)
  } else {
    const rest = weights.coverage + weights.agreement
    const t = weights.tightness
    weights.coverage += t * (weights.coverage / rest)
    weights.agreement += t * (weights.agreement / rest)
    weights.tightness = 0
  }

  const conviction = clamp(
    Math.round(100 * (weights.coverage * coverage + weights.agreement * agreement + weights.tightness * tightness)),
    0,
    100,
  )

  return {
    label,
    score,
    conviction,
    available: true,
    highConviction: conviction >= CONSENSUS_CONFIG.highConviction,
    components: {
      coverage, agreement, tightness,
      analystsCount, distTotal, hasDistribution, hasTargets,
      targetLow, targetMean, targetHigh,
    },
  }
}

// Decisoes NAO ficam aqui: o unico motor e lib/engine.js. Este modulo so calcula o
// consenso dos analistas (rotulo e conviccao), usado como fator de atratividade.
