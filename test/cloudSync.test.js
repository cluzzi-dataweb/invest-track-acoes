import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describeCloudError, findLocalOnlyItems, mergePayloads, CLOUD_UNAVAILABLE_MESSAGE } from '../lib/cloudSync.js'

const cloud = {
  portfolio: [
    { id: 'c1', ticker: 'EZTC3', quantity: 1500, updatedAt: '2026-08-01T00:00:00.000Z' },
    { id: 'c2', ticker: 'GGBR4', quantity: 500, updatedAt: '2026-08-01T00:00:00.000Z' },
  ],
  salesHistory: [{ id: 's1', ticker: 'VALE3' }],
  watchlist: [{ id: 'w1', ticker: 'ITUB4' }],
  alerts: [{ id: 'a1', ticker: 'EZTC3' }],
  trailingHighs: { EZTC3: 20 },
  dismissedTickers: { OLD1: true },
  settings: { autoRefreshMs: 60000 },
}

test('describeCloudError maps 5xx and network failures to a friendly message', () => {
  assert.equal(describeCloudError('502 fetch failed'), CLOUD_UNAVAILABLE_MESSAGE)
  assert.equal(describeCloudError('503 Service Unavailable'), CLOUD_UNAVAILABLE_MESSAGE)
  assert.equal(describeCloudError('Failed to fetch'), CLOUD_UNAVAILABLE_MESSAGE)
  assert.equal(describeCloudError('The operation was aborted.'), CLOUD_UNAVAILABLE_MESSAGE)
  assert.equal(describeCloudError('falha ao acessar api'), CLOUD_UNAVAILABLE_MESSAGE)
})

test('describeCloudError keeps other messages, stripping the status code', () => {
  assert.equal(describeCloudError('401 E-mail ou senha invalidos.'), 'E-mail ou senha invalidos.')
  assert.equal(describeCloudError('Conta ja existe'), 'Conta ja existe')
  assert.equal(describeCloudError(''), '')
})

test('findLocalOnlyItems is empty when local matches the cloud', () => {
  const r = findLocalOnlyItems(cloud, cloud)
  assert.equal(r.total, 0)
})

test('findLocalOnlyItems is empty for an empty local payload', () => {
  assert.equal(findLocalOnlyItems({ portfolio: [] }, cloud).total, 0)
})

test('findLocalOnlyItems lists new tickers, newer edits, sales and watchlist items', () => {
  const local = {
    portfolio: [
      { id: 'l1', ticker: 'petr4', quantity: 10, updatedAt: '2026-10-22T00:00:00.000Z' },
      { id: 'c1', ticker: 'EZTC3', quantity: 2000, updatedAt: '2026-10-22T00:00:00.000Z' },
      { id: 'c2', ticker: 'GGBR4', quantity: 500, updatedAt: '2026-08-01T00:00:00.000Z' },
    ],
    salesHistory: [{ id: 's9', ticker: 'BBAS3' }, { id: 's1', ticker: 'VALE3' }],
    watchlist: [{ id: 'w9', ticker: 'WEGE3' }],
  }
  const r = findLocalOnlyItems(local, cloud)
  assert.deepEqual(r.portfolio, ['PETR4', 'EZTC3'])
  assert.equal(r.salesHistory, 1)
  assert.deepEqual(r.watchlist, ['WEGE3'])
  assert.equal(r.total, 4)
})

test('mergePayloads keeps cloud items and adds local-only ones', () => {
  const local = {
    portfolio: [{ id: 'l1', ticker: 'PETR4', quantity: 10, updatedAt: '2026-10-22T00:00:00.000Z' }],
    salesHistory: [{ id: 's9' }],
    watchlist: [{ id: 'w9', ticker: 'WEGE3' }, { id: 'wx', ticker: 'itub4' }],
    alerts: [{ id: 'a9', ticker: 'PETR4' }],
    trailingHighs: { PETR4: 31, EZTC3: 1 },
    dismissedTickers: { NEW1: true },
    settings: { autoRefreshMs: 15000 },
  }
  const m = mergePayloads(local, cloud)
  assert.deepEqual(m.portfolio.map((a) => a.ticker), ['EZTC3', 'GGBR4', 'PETR4'])
  assert.deepEqual(m.salesHistory.map((s) => s.id), ['s1', 's9'])
  assert.deepEqual(m.watchlist.map((w) => w.ticker), ['ITUB4', 'WEGE3'])
  assert.deepEqual(m.alerts.map((a) => a.id), ['a1', 'a9'])
  assert.deepEqual(m.trailingHighs, { PETR4: 31, EZTC3: 20 })
  assert.deepEqual(m.dismissedTickers, { NEW1: true, OLD1: true })
  assert.deepEqual(m.settings, { autoRefreshMs: 60000 })
})

test('mergePayloads keeps the most recently edited version of the same ticker', () => {
  const local = {
    portfolio: [
      { id: 'c1', ticker: 'EZTC3', quantity: 2000, updatedAt: '2026-10-22T00:00:00.000Z' },
      { id: 'c2', ticker: 'GGBR4', quantity: 1, updatedAt: '2026-01-01T00:00:00.000Z' },
    ],
  }
  const m = mergePayloads(local, cloud)
  assert.equal(m.portfolio.find((a) => a.ticker === 'EZTC3').quantity, 2000)
  assert.equal(m.portfolio.find((a) => a.ticker === 'GGBR4').quantity, 500)
  assert.equal(m.portfolio.length, 2)
})

test('mergePayloads tolerates missing/invalid payloads', () => {
  const m = mergePayloads(null, undefined)
  assert.deepEqual(m.portfolio, [])
  assert.deepEqual(m.trailingHighs, {})
})

test('maxima do trailing e sua validacao vem do mesmo lado (decisao igual entre dispositivos)', () => {
  const local = { trailingHighs: { VALE3: 70, WEGE3: 50 }, trailingMeta: { VALE3: { status: 'manual', value: 70 }, WEGE3: { status: 'verified', value: 50 } }, trailingAudit: [{ id: 'l1' }] }
  const cloud = { trailingHighs: { VALE3: 82.74 }, trailingMeta: { VALE3: { status: 'manual', value: 82.74 } }, trailingAudit: [{ id: 'c1' }] }
  const merged = mergePayloads(local, cloud)
  assert.equal(merged.trailingHighs.VALE3, 82.74)
  assert.equal(merged.trailingMeta.VALE3.value, 82.74)
  assert.equal(merged.trailingMeta.WEGE3.value, 50)
  assert.deepEqual(merged.trailingAudit.map((a) => a.id).sort(), ['c1', 'l1'])
})

test('describeDivergence lista diferencas de posicao, ativos de um lado so, vendas e configuracoes', async () => {
  const { describeDivergence } = await import('../lib/cloudSync.js')
  const local = {
    portfolio: [
      { ticker: 'ITUB4', quantity: 400, avgPrice: 31.1375, updatedAt: '2026-12-09T12:00:00.000Z' },
      { ticker: 'PETR4', quantity: 150, avgPrice: 36.4, updatedAt: '2026-12-01T00:00:00.000Z' },
      { ticker: 'NOVO3', quantity: 10, avgPrice: 5 },
    ],
    salesHistory: [{ id: 's-local' }, { id: 's-both' }],
    settings: { autoRefreshMs: 600000, opportunityMinUpsidePct: 30 },
  }
  const cloud = {
    portfolio: [
      { ticker: 'ITUB4', quantity: 300, avgPrice: 31.5, updatedAt: '2026-12-01T00:00:00.000Z' },
      { ticker: 'PETR4', quantity: 150, avgPrice: 36.4, updatedAt: '2026-12-01T00:00:00.000Z' },
      { ticker: 'VALE3', quantity: 120, avgPrice: 61 },
    ],
    salesHistory: [{ id: 's-both' }, { id: 's-cloud' }],
    settings: { autoRefreshMs: 600000, opportunityMinUpsidePct: 25 },
  }
  const d = describeDivergence(local, cloud)
  assert.deepEqual(d.changed, [{ ticker: 'ITUB4', local: { quantity: 400, avgPrice: 31.1375 }, cloud: { quantity: 300, avgPrice: 31.5 }, newer: 'local' }])
  assert.deepEqual(d.onlyLocal, ['NOVO3'])
  assert.deepEqual(d.onlyCloud, ['VALE3'])
  assert.equal(d.salesOnlyLocal, 1)
  assert.equal(d.salesOnlyCloud, 1)
  assert.deepEqual(d.settings, ['opportunityMinUpsidePct'])
  const same = describeDivergence(cloud, cloud)
  assert.equal(same.changed.length + same.onlyLocal.length + same.onlyCloud.length + same.salesOnlyLocal + same.settings.length, 0)
})

test('app: recarregar a pagina compara com a nuvem antes de aplicar; sessao vencida e indicador fiel', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  const load = src.slice(src.indexOf('async function loadLegacyCloudData('), src.indexOf('async function mergeCloudBeforePush('))
  // sem resolvedor explicito, pergunta (nunca aplica a nuvem por cima do que so existe aqui)
  assert.match(load, /if \(localOnly\.total > 0\) \{/)
  assert.match(load, /confirmLocalOnlyMerge\(lo, d\)/)
  assert.match(load, /saveLocalBeforeCloud\(localPayload\)/)
  const ind = src.slice(src.indexOf('function getSyncIndicator('), src.indexOf('function renderSidebarStatus('))
  assert.match(ind, /s\.expired/)
  assert.match(ind, /case "sincronizada": return \{ tone: "ok"/)
  assert.doesNotMatch(ind, /if \(state\.session\.user\) return \{ tone: "ok"/)
  const restore = src.slice(src.indexOf('async function restoreCloudSession('), src.indexOf('function friendlyCloudError('))
  assert.match(restore, /clearAuthSession\(\);\s*state\.session\.expired = true;/)
})
