import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  detectPositionSignals, nextTrailingHigh, alertableSignals, protectionTrigger,
  SIGNAL,
} from '../lib/signals.js'

const asset = { ticker: 'PETR4', avgPrice: 40, buyMorePrice: 35, stopLoss: 15, sellTargetPrice: NaN, trailingStop: NaN }
const ctx = { currentPrice: 33, priceActionable: true, technicalFresh: true, sma50: NaN, rsi: null }

// --- regressao principal ------------------------------------------------------
test('REGRESSAO: preco na faixa de recompra E abaixo do stop-loss => recompra suprimida pela protecao (antes: COMPRAR MAIS)', () => {
  // avgPrice 40, stop 15% => 34; recompra em 35; preco 33 dispara os dois
  const signals = detectPositionSignals(asset, ctx)
  assert.ok(signals.includes(SIGNAL.STOP_LOSS))
  assert.ok(signals.includes(SIGNAL.BUY_ZONE))
  assert.deepEqual(alertableSignals(signals).filter((s) => s === SIGNAL.BUY_ZONE), [])
})

test('trailing stop tambem suprime a recompra', () => {
  const a = { ...asset, stopLoss: NaN, trailingStop: 10 }
  const signals = detectPositionSignals(a, { ...ctx, trailingHigh: 40 })
  assert.ok(signals.includes(SIGNAL.TRAILING))
  assert.deepEqual(alertableSignals(signals).filter((s) => s === SIGNAL.BUY_ZONE), [])
})

test('queda com volume e detectada junto da recompra', () => {
  const a = { ...asset, stopLoss: NaN }
  const signals = detectPositionSignals(a, { ...ctx, dayDropPct: -4, latestVolume: 2000, avgVolume: 1000 })
  assert.ok(signals.includes(SIGNAL.VOLUME_DROP))
})

test('so recompra (sem risco) continua alertavel', () => {
  const a = { ...asset, stopLoss: NaN }
  const signals = detectPositionSignals(a, ctx)
  assert.deepEqual(signals, [SIGNAL.BUY_ZONE])
  assert.deepEqual(alertableSignals(signals), [SIGNAL.BUY_ZONE])
})

// --- dados nao confiaveis -------------------------------------------------------
test('preco nao acionavel => nenhum gatilho', () => {
  const signals = detectPositionSignals(asset, { ...ctx, priceActionable: false })
  assert.deepEqual(signals, [])
})

test('historico desatualizado nao gera gatilhos tecnicos, mas mantem os de preco', () => {
  const a = { ...asset, buyMorePrice: NaN }
  const signals = detectPositionSignals(a, { ...ctx, technicalFresh: false, sma50: 50, rsi: 90, dayDropPct: -10, latestVolume: 9e9, avgVolume: 1 })
  assert.deepEqual(signals, [SIGNAL.STOP_LOSS])
})

test('campos nulos/vazios nao viram zero nem disparam gatilhos', () => {
  const a = { ticker: 'X', avgPrice: 40, buyMorePrice: null, stopLoss: '', sellTargetPrice: undefined, trailingStop: null }
  const signals = detectPositionSignals(a, { currentPrice: 10, priceActionable: true, technicalFresh: true, sma50: null, rsi: null, dayDropPct: NaN })
  assert.deepEqual(signals, [])
})

test('alvo dos analistas so conta com cobertura minima', () => {
  const a = { ...asset, buyMorePrice: NaN, stopLoss: NaN }
  const few = detectPositionSignals(a, { ...ctx, currentPrice: 50, analystData: { targetMean: 50, analystsCount: 1 } })
  const many = detectPositionSignals(a, { ...ctx, currentPrice: 50, analystData: { targetMean: 50, analystsCount: 6 } })
  assert.ok(!few.includes(SIGNAL.ANALYST_NEAR_TARGET))
  assert.ok(many.includes(SIGNAL.ANALYST_NEAR_TARGET))
})

// --- trailing sem efeito colateral --------------------------------------------
test('detectPositionSignals nao altera nenhum objeto recebido', () => {
  const a = Object.freeze({ ...asset, trailingStop: 10 })
  const c = Object.freeze({ ...ctx, trailingHigh: 40 })
  assert.doesNotThrow(() => detectPositionSignals(a, c))
})

test('nextTrailingHigh so sobe e ignora precos invalidos', () => {
  assert.equal(nextTrailingHigh(undefined, 10), 10)
  assert.equal(nextTrailingHigh(12, 10), 12)
  assert.equal(nextTrailingHigh(12, 15), 15)
  assert.equal(nextTrailingHigh(12, NaN), 12)
  assert.equal(nextTrailingHigh(12, 0), 12)
  assert.ok(Number.isNaN(nextTrailingHigh(undefined, null)))
})

// --- protecao suprime sinais de compra --------------------------------------
test('REGRESSAO: com stop acionado, recompra nao vira alerta (protecao prevalece)', () => {
  const signals = detectPositionSignals(asset, ctx) // stop + recompra
  assert.deepEqual(alertableSignals(signals), [SIGNAL.STOP_LOSS])
})

test('sem protecao, recompra continua alertavel', () => {
  assert.deepEqual(alertableSignals([SIGNAL.TREND, SIGNAL.BUY_ZONE]), [SIGNAL.TREND, SIGNAL.BUY_ZONE])
})

test('protectionTrigger informa o gatilho e o limite que produziu o VENDER', () => {
  const t = protectionTrigger(asset, detectPositionSignals(asset, ctx), { currentPrice: 33 })
  assert.equal(t.signal, SIGNAL.STOP_LOSS)
  assert.equal(t.limit, 34) // 40 * (1 - 15%)
})

test('protectionTrigger: trailing usa a maxima registrada', () => {
  const a = { ...asset, stopLoss: NaN, trailingStop: 10 }
  const t = protectionTrigger(a, [SIGNAL.TRAILING], { currentPrice: 33, trailingHigh: 40 })
  assert.equal(t.signal, SIGNAL.TRAILING)
  assert.equal(t.limit, 36)
})

test('protectionTrigger sem protecao = null', () => {
  assert.equal(protectionTrigger(asset, [SIGNAL.TREND], { currentPrice: 33 }), null)
})
