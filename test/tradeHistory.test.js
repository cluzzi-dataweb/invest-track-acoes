// Operacoes registradas pela janela de compra/venda (asset.purchases e campos da venda)
// precisam sobreviver a sincronizacao, gravacao no servidor, snapshot e backup.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mergePayloads, mergeBeforePush } from '../lib/cloudSync.js'
import { buildBackup, parseBackup, markRestored } from '../lib/backup.js'
import { createVersionedCloudPut } from '../server/cloudVersioning.js'
import { createCloudSnapshotter } from '../server/cloudSnapshot.js'

const purchase = { id: 'op-buy-1', date: '2026-12-08', quantity: 100, price: 30, fees: 5, note: 'aporte', createdAt: '2026-12-08T13:00:00.000Z' }
const closedPurchase = { id: 'op-buy-0', date: '2026-11-03', quantity: 50, price: 9.5, fees: 0, note: '', createdAt: '2026-11-03T13:00:00.000Z' }
const sale = {
  id: 'op-sell-1', ticker: 'MXRF11', quantity: 550, salePrice: 9.9, avgCost: 9.7, proceeds: 5442.5, costBasis: 5335,
  pnlValue: 107.5, pnlPct: 2.01, fees: 2.5, date: '2026-12-09', note: 'Venda total', source: 'manual',
  purchases: [closedPurchase], createdAt: '2026-12-09T14:00:00.000Z',
}
const local = {
  portfolio: [{ id: 'a1', ticker: 'ITUB4', quantity: 400, avgPrice: 31.1375, purchases: [purchase], updatedAt: '2026-12-09T12:00:00.000Z' }],
  salesHistory: [sale],
  portfolioDeletions: { MXRF11: '2026-12-09T14:00:00.000Z' },
  watchlist: [], alerts: [], settings: {},
}
const cloud = {
  portfolio: [
    { id: 'a1', ticker: 'ITUB4', quantity: 300, avgPrice: 31.5, updatedAt: '2026-12-01T12:00:00.000Z' },
    { id: 'a2', ticker: 'MXRF11', quantity: 550, avgPrice: 9.7, purchases: [closedPurchase], updatedAt: '2026-12-01T12:00:00.000Z' },
  ],
  salesHistory: [{ id: 'old-sale', ticker: 'ABEV3', quantity: 100 }],
  watchlist: [], alerts: [], settings: {},
}

test('merge com a nuvem preserva compras do ativo e a venda com historico da posicao encerrada', () => {
  for (const merged of [mergePayloads(local, cloud), mergeBeforePush(local, cloud, '2026-12-05T00:00:00.000Z')]) {
    const itub = merged.portfolio.find((a) => a.ticker === 'ITUB4')
    assert.equal(itub.quantity, 400)
    assert.deepEqual(itub.purchases, [purchase])
    assert.equal(merged.portfolio.some((a) => a.ticker === 'MXRF11'), false, 'posicao vendida nao volta')
    const s = merged.salesHistory.find((x) => x.id === 'op-sell-1')
    assert.deepEqual(s, sale)
  }
  assert.equal(mergePayloads(local, cloud).salesHistory.length, 2)
})

test('venda ja na nuvem nao duplica ao juntar (uniao por id)', () => {
  const merged = mergePayloads(local, { ...cloud, salesHistory: [sale] })
  assert.equal(merged.salesHistory.filter((s) => s.id === 'op-sell-1').length, 1)
})

test('gravacao no servidor e snapshot guardam o payload inteiro', async () => {
  const store = new Map()
  const put = createVersionedCloudPut({
    keyFor: (uid) => `legacy:${uid}`,
    writeIfVersion: async (key, data) => { store.set(key, { data: JSON.parse(JSON.stringify(data)), updatedAt: 'v1' }); return { data, updatedAt: 'v1' } },
  })
  const out = await put({ userId: 'u1', body: { baseUpdatedAt: null, data: local } })
  assert.equal(out.status, 201)
  assert.deepEqual(store.get('legacy:u1').data, local)
  const snap = createCloudSnapshotter({ read: async (k) => store.get(k) ?? null, write: async (k, v) => store.set(k, v), deployTag: 'abc' })
  assert.equal(await snap('legacy:u1'), 'saved')
  const saved = [...store.entries()].find(([k]) => k !== 'legacy:u1')[1]
  assert.deepEqual(saved.data, local)
})

test('backup em arquivo e restauracao preservam compras e vendas', () => {
  const text = JSON.stringify(buildBackup(local, '2026-12-09T15:00:00.000Z'), null, 2)
  const parsed = parseBackup(text)
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.data, local)
  const restored = markRestored(parsed.data, '2026-12-10T00:00:00.000Z')
  assert.deepEqual(restored.portfolio[0].purchases, [purchase])
  assert.deepEqual(restored.salesHistory, [sale])
})

test('app: venda total leva o historico de compras; datas e quantidades sem arredondamento silencioso', () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  const sell = src.slice(src.indexOf('function registerSaleFromPortfolio('), src.indexOf('function renderSalesPanel('))
  assert.match(sell, /closedPurchases \? \{ purchases: closedPurchases \}/)
  assert.match(sell, /operationDateError\(asset\.ticker, date\)/)
  assert.match(sell, /parseTradeQuantity\(quantityInput, currentQty\)/)
  assert.doesNotMatch(sell, /Math\.floor/)
  const buy = src.slice(src.indexOf('function registerPurchaseToPortfolio('), src.indexOf('let _trade = null'))
  assert.match(buy, /operationDateError\(asset\.ticker, date\)/)
  assert.doesNotMatch(buy, /Math\.floor/)
})
