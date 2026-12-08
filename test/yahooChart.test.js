import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseChartHistory, parseChartQuote } from '../server/yahooChart.js'

test('historico: volume e maxima ausentes continuam ausentes (nao viram 0)', () => {
  const { points } = parseChartHistory({
    timestamp: [1765198800, 1765285200],
    indicators: { quote: [{ close: [10, 11], high: [10.5, null], volume: [null, 500] }] },
  })
  assert.equal(points.length, 2)
  assert.equal(points[0].volume, null)
  assert.equal(points[1].high, null)
  assert.equal(points[0].high, 10.5)
})

test('historico: fechamento nulo ou zero e descartado', () => {
  const { points } = parseChartHistory({
    timestamp: [1, 2, 3],
    indicators: { quote: [{ close: [null, 0, 9] }] },
  })
  assert.deepEqual(points.map((p) => p.close), [9])
})

test('historico: desdobramentos ordenados por data', () => {
  const { splits } = parseChartHistory({
    timestamp: [],
    indicators: { quote: [{}] },
    events: { splits: { b: { date: 1700000000, numerator: 2, denominator: 1 }, a: { date: 1600000000, numerator: 1, denominator: 10 } } },
  })
  assert.deepEqual(splits.map((s) => s.numerator), [1, 2])
})

test('cotacao: preco de mercado com o horario do negocio', () => {
  const q = parseChartQuote('PETR4', { meta: { regularMarketPrice: 30, regularMarketTime: 1765198800, previousClose: 29 } })
  assert.equal(q.regularMarketPrice, 30)
  assert.equal(q.priceKind, 'last-trade')
  assert.equal(q.regularMarketTime, new Date(1765198800 * 1000).toISOString())
})

test('cotacao: sem preco de mercado usa o ultimo candle e o horario DO CANDLE', () => {
  const q = parseChartQuote('PETR4', {
    meta: { previousClose: 29, regularMarketTime: 1765210000 },
    timestamp: [1765198800, 1765198860, 1765198920],
    indicators: { quote: [{ close: [30, 30.5, null] }] },
  })
  assert.equal(q.regularMarketPrice, 30.5)
  assert.equal(q.regularMarketTime, new Date(1765198860 * 1000).toISOString())
})

test('REGRESSAO: fechamento anterior nunca vem disfarcado de preco atual', () => {
  const q = parseChartQuote('PETR4', { meta: { previousClose: 29, regularMarketTime: 1765210000 } })
  assert.equal(q.regularMarketPrice, 29)
  assert.equal(q.priceKind, 'previous-close')
  assert.equal(q.regularMarketTime, null)
})

test('cotacao: nada utilizavel = null', () => {
  assert.equal(parseChartQuote('X', { meta: {} }), null)
  assert.equal(parseChartQuote('X', null), null)
})
