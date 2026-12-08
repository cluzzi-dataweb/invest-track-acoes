// Gatilhos da posicao (stops, alvo, recompra, tecnicos): FATOS usados pelos alertas.
// A decisao (comprar, manter, vender...) e exclusiva de lib/engine.js.
// Puro: nao altera os objetos recebidos. Consumido pelos testes e pelo navegador
// (window.Signals).

import { toFiniteNumber } from './marketData.js'

export const SIGNAL = {
  TARGET: 'preco-alvo atingido',
  TRAILING: 'trailing stop acionado',
  STOP_LOSS: 'stop loss acionado',
  TREND: 'perda de tendencia',
  RSI: 'RSI extremo',
  VOLUME_DROP: 'queda com volume',
  ANALYST_NEAR_TARGET: 'ativo proximo do alvo dos analistas',
  BUY_ZONE: 'recompra atingida',
}

export const SIGNALS_CONFIG = {
  rsiOverbought: 75,
  volumeDropPct: -3,
  volumeMultiplier: 1.8,
  analystNearTargetRatio: 0.97,
  minAnalystsForTarget: 3,
}

const positive = (value) => {
  const n = toFiniteNumber(value)
  return Number.isFinite(n) && n > 0 ? n : NaN
}

export function nextTrailingHigh(previousHigh, price) {
  const p = positive(price)
  const prev = positive(previousHigh)
  if (!Number.isFinite(p)) return prev
  return Number.isFinite(prev) ? Math.max(prev, p) : p
}

export function detectPositionSignals(asset, context, config = SIGNALS_CONFIG) {
  if (!context?.priceActionable) return []
  const price = positive(context.currentPrice)
  if (!Number.isFinite(price)) return []

  const signals = []

  const target = positive(asset?.sellTargetPrice)
  if (Number.isFinite(target) && price >= target) signals.push(SIGNAL.TARGET)

  const trailingPct = positive(asset?.trailingStop)
  if (Number.isFinite(trailingPct)) {
    const high = nextTrailingHigh(context.trailingHigh, price)
    if (price <= high * (1 - trailingPct / 100)) signals.push(SIGNAL.TRAILING)
  }

  const stopPct = positive(asset?.stopLoss)
  const avgPrice = positive(asset?.avgPrice)
  if (Number.isFinite(stopPct) && Number.isFinite(avgPrice) && price <= avgPrice * (1 - stopPct / 100)) {
    signals.push(SIGNAL.STOP_LOSS)
  }

  if (context.technicalFresh) {
    const sma50 = positive(context.sma50)
    if (Number.isFinite(sma50) && price < sma50) signals.push(SIGNAL.TREND)

    const rsi = toFiniteNumber(context.rsi)
    if (Number.isFinite(rsi) && rsi >= config.rsiOverbought) signals.push(SIGNAL.RSI)

    const drop = toFiniteNumber(context.dayDropPct)
    const latestVolume = positive(context.latestVolume)
    const avgVolume = positive(context.avgVolume)
    if (Number.isFinite(drop) && drop <= config.volumeDropPct &&
        Number.isFinite(latestVolume) && Number.isFinite(avgVolume) &&
        latestVolume >= avgVolume * config.volumeMultiplier) {
      signals.push(SIGNAL.VOLUME_DROP)
    }
  }

  const analystTarget = positive(context.analystData?.targetMean)
  const analystsCount = toFiniteNumber(context.analystData?.analystsCount, 0)
  if (Number.isFinite(analystTarget) && analystsCount >= config.minAnalystsForTarget &&
      price >= analystTarget * config.analystNearTargetRatio) {
    signals.push(SIGNAL.ANALYST_NEAR_TARGET)
  }

  const buyMore = positive(asset?.buyMorePrice)
  if (Number.isFinite(buyMore) && price <= buyMore) signals.push(SIGNAL.BUY_ZONE)

  return signals
}

// Gatilhos explicitos de protecao definidos pelo usuario, por ordem de relevancia.
export const PROTECTION_SIGNALS = [SIGNAL.STOP_LOSS, SIGNAL.TRAILING, SIGNAL.TARGET]

// Com protecao acionada, sinais de compra (recompra) nao viram alerta: evita
// "venda" e "compre mais" ao mesmo tempo para o mesmo ativo.
export function alertableSignals(signals) {
  const list = Array.isArray(signals) ? signals : []
  const protectedNow = list.some((s) => PROTECTION_SIGNALS.includes(s))
  return protectedNow ? list.filter((s) => s !== SIGNAL.BUY_ZONE) : list.slice()
}

// Qual protecao produziu a saida e qual era o limite (para a justificativa exibida).
export function protectionTrigger(asset, signals, context = {}) {
  const list = Array.isArray(signals) ? signals : []
  const signal = PROTECTION_SIGNALS.find((s) => list.includes(s))
  if (!signal) return null
  let limit = NaN
  if (signal === SIGNAL.STOP_LOSS) {
    limit = positive(asset?.avgPrice) * (1 - positive(asset?.stopLoss) / 100)
  } else if (signal === SIGNAL.TRAILING) {
    const high = nextTrailingHigh(context.trailingHigh, context.currentPrice)
    limit = high * (1 - positive(asset?.trailingStop) / 100)
  } else {
    limit = positive(asset?.sellTargetPrice)
  }
  return { signal, limit: Number.isFinite(limit) ? Math.round(limit * 100) / 100 : NaN, price: positive(context.currentPrice) }
}
