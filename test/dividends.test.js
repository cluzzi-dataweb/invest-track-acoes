// Proventos do mes: vem do mesmo historico diario (events=div,split), sem requisicao nova.
// Data EX e valor bruto por cota da fonte; cotas com direito pelas operacoes registradas.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseChartHistory } from '../server/yahooChart.js'
import { dividendsInMonth, heldQuantityOn } from '../lib/marketData.js'

const DEC_30 = Date.parse('2026-12-30T15:00:00Z')

test('parser le os proventos do Yahoo (data ex e valor), descarta invalidos', () => {
  const { dividends } = parseChartHistory({
    timestamp: [1796734800], indicators: { quote: [{ close: [40] }] },
    events: { dividends: { a: { date: 1797944400, amount: 1.187328 }, b: { date: 1796734800, amount: 1.210359 }, c: { date: 1796734800, amount: 0 }, d: { amount: 1 } } },
  })
  assert.deepEqual(dividends.map((d) => [d.date.slice(0, 10), d.amount]), [['2026-12-08', 1.210359], ['2026-12-22', 1.187328]])
  assert.deepEqual(parseChartHistory(null).dividends, [])
})

test('so entram proventos com data ex no mes corrente (horario de Brasilia)', () => {
  const list = [
    { date: '2026-11-17T13:00:00.000Z', amount: 1.05 },
    { date: '2026-12-01T13:00:00.000Z', amount: 0.0182 },
    { date: '2026-12-22T13:00:00.000Z', amount: 1.18 },
    { date: '2027-01-02T01:00:00.000Z', amount: 9 }, // 01/01/2027 22h em Brasilia: janeiro, fora
  ]
  assert.deepEqual(dividendsInMonth(list, DEC_30).map((d) => d.exDate), ['2026-12-01', '2026-12-22'])
  assert.deepEqual(dividendsInMonth([{ date: '2027-01-01T02:00:00.000Z', amount: 1 }], DEC_30).map((d) => d.exDate), ['2026-12-31'])
  assert.deepEqual(dividendsInMonth(undefined, DEC_30), [])
})

test('cotas com direito: compra na data ex ou depois nao conta; venda na data ex ou depois conta', () => {
  const base = { quantity: 150, createdAt: '2026-03-02T12:00:00Z' }
  assert.deepEqual(heldQuantityOn('2026-12-08', base), { quantity: 150, certain: true })
  const bought = { ...base, purchases: [{ date: '2026-12-08', quantity: 50 }, { date: '2026-12-05', quantity: 20 }] }
  assert.equal(heldQuantityOn('2026-12-08', bought).quantity, 100, 'compra na propria data ex fica sem direito')
  const sold = { ...base, sales: [{ date: '2026-12-10', quantity: 30 }, { date: '2026-12-01', quantity: 10 }] }
  assert.equal(heldQuantityOn('2026-12-08', sold).quantity, 180, 'vendeu depois da data ex: tinha as cotas na data com')
})

test('lote inicial cadastrado depois da data ex ou operacao sem data = quantidade incerta (nunca suposicao)', () => {
  assert.equal(heldQuantityOn('2026-12-08', { quantity: 100, createdAt: '2026-12-15T12:00:00Z' }).certain, false)
  assert.equal(heldQuantityOn('2026-12-08', { quantity: 100, purchases: [{ quantity: 10 }] }).certain, false)
  assert.equal(heldQuantityOn('2026-12-08', { quantity: 10, purchases: [{ date: '2026-12-20', quantity: 40 }] }).quantity, 0)
})

test('app: proventos vem do cache do historico, rotulados como bruto/data ex, com dica', () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  assert.match(src, /historicalCache\.set\(cleanTicker, \{ data: prices, splits, dividends/)
  assert.match(src, /function tipDividendHtml[\s\S]*?nao informa a data de pagamento[\s\S]*?JCP/)
  assert.doesNotMatch(src, /\/api\/market\/dividends/, 'nenhuma rota ou requisicao nova')
  for (const f of ['../server/index.js', '../api/index.js']) {
    assert.match(readFileSync(new URL(f, import.meta.url), 'utf8'), /events=div,split/)
  }
})
