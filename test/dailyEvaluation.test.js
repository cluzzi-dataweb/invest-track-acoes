import test from 'node:test'
import assert from 'node:assert/strict'
import { createDailyEvaluation, buildEvaluations } from '../server/dailyEvaluation.js'
import { positionRow, evaluatePositions } from '../lib/evaluation.js'

const AFTER_CLOSE = Date.parse('2026-12-08T21:30:00Z') // terca, 18:30 em Brasilia
const SATURDAY = Date.parse('2026-12-12T21:30:00Z')

function history(base) {
  const out = []
  for (let t = Date.parse('2026-06-01T20:00:00Z'); t <= Date.parse('2026-12-08T20:00:00Z'); t += 86400000) {
    const wd = new Date(t).getUTCDay()
    if (wd > 0 && wd < 6) out.push({ date: new Date(t).toISOString(), close: base + out.length * 0.05, high: base + 0.5 + out.length * 0.05, volume: 1e6 })
  }
  return out
}

function marketFor(tickers) {
  const m = new Map()
  for (const t of tickers) {
    if (t === 'SEMD3') continue // sem dados de mercado
    const h = history(30)
    m.set(t, { quote: { ticker: t, price: h.at(-1).close, quoteTime: '2026-12-08T20:07:00.000Z', source: 'backend' }, history: h, splits: [], analyst: { available: true, analystsCount: 8, targetMean: 45, targetMin: 35, targetMax: 55, recommendationRaw: 'buy', distribution: { strongBuy: 2, buy: 4, hold: 2, sell: 0, strongSell: 0 } } })
  }
  return m
}

function memoryStore() {
  const rows = new Map()
  return {
    rows,
    async list(userId) {
      const entries = [...(rows.get(userId) || new Map()).values()].sort((a, b) => String(b.at).localeCompare(String(a.at)))
      return { entries, nextBefore: null }
    },
    async insert(userId, entries) {
      const m = rows.get(userId) || new Map()
      for (const e of entries) if (!m.has(e.id)) m.set(e.id, e)
      rows.set(userId, m)
      return { inserted: entries.length }
    },
  }
}

const accounts = [
  { userId: 'u-a', data: { portfolio: [{ ticker: 'AAAA3', quantity: 100, avgPrice: 25, createdAt: '2026-06-01T00:00:00Z' }, { ticker: 'SEMD3', quantity: 10, avgPrice: 10 }], watchlist: [{ ticker: 'WWWW3' }], settings: {} } },
  { userId: 'u-b', data: { portfolio: [{ ticker: 'AAAA3', quantity: 5, avgPrice: 40 }], watchlist: [], settings: {} } },
]

function setup(overrides = {}) {
  const store = memoryStore()
  let saved = null
  let marketCalls = 0
  const run = createDailyEvaluation({
    listAccounts: async () => accounts,
    loadMarket: async (tickers) => { marketCalls += 1; return marketFor(tickers) },
    store,
    readStatus: async () => saved,
    writeStatus: async (s) => { saved = JSON.parse(JSON.stringify(s)) },
    now: () => AFTER_CLOSE,
    ...overrides,
  })
  return { run, store, status: () => saved, marketCalls: () => marketCalls }
}

test('grava carteira e watchlist de cada conta, inclusive DADOS INSUFICIENTES, sem duplicar', async () => {
  const { run, store, marketCalls } = setup()
  const s1 = await run({ final: true })
  assert.equal(s1.lastStatus, 'ok')
  assert.equal(s1.sessionKey, '2026-12-08')
  assert.equal(s1.tickers, 3, 'ativos unicos entre contas (AAAA3 buscado uma vez)')
  assert.equal(marketCalls(), 1)
  const a = [...store.rows.get('u-a').values()]
  assert.deepEqual([...new Set(a.map((e) => e.ticker))].sort(), ['AAAA3', 'SEMD3', 'WWWW3'])
  assert.ok(a.some((e) => e.ticker === 'SEMD3' && e.decision === 'DADOS INSUFICIENTES'))
  assert.ok(a.every((e) => e.sessionKey === '2026-12-08' && e.engineVersion))
  const b = [...store.rows.get('u-b').values()]
  assert.deepEqual([...new Set(b.map((e) => e.ticker))], ['AAAA3'], 'conta B so recebe os proprios ativos')
  const total = a.length + b.length
  const s2 = await run({ final: true })
  assert.equal(s2.recorded, 0, 'segunda execucao nao duplica')
  assert.equal(store.rows.get('u-a').size + store.rows.get('u-b').size, total)
  assert.equal(s2.lastSuccessSession, '2026-12-08')
})

test('execucao inicial grava so fechamento confirmado; a final completa', async () => {
  const { run, store } = setup()
  const s1 = await run({ final: false })
  assert.ok(s1.deferred >= 1)
  assert.ok(![...store.rows.get('u-a').values()].some((e) => e.ticker === 'SEMD3'))
  await run({ final: true })
  assert.ok([...store.rows.get('u-a').values()].some((e) => e.ticker === 'SEMD3'))
})

test('sem pregao (sabado) ou desligado: nada e gravado e o status registra o motivo', async () => {
  const sat = setup({ now: () => SATURDAY })
  assert.equal((await sat.run({ final: true })).lastStatus, 'sem-pregao')
  assert.equal(sat.store.rows.size, 0)
  const off = setup({ enabled: () => false })
  assert.equal((await off.run({ final: true })).lastStatus, 'desligado')
  assert.equal(off.store.rows.size, 0)
})

test('falha numa conta nao impede as outras e fica registrada', async () => {
  const store = memoryStore()
  const failing = { ...store, insert: async (userId, entries) => { if (userId === 'u-a') throw new Error('banco fora'); return store.insert(userId, entries) }, list: store.list }
  const { run, status } = setup({ store: failing })
  const s = await run({ final: true })
  assert.equal(s.lastStatus, 'parcial')
  assert.match(s.errors[0], /banco fora/)
  assert.ok(store.rows.get('u-b').size > 0)
  assert.equal(status().lastSuccessAt, undefined)
})

test('decisao do servidor = decisao do app para os mesmos dados', () => {
  const market = marketFor(['AAAA3'])
  const data = accounts[1].data
  const { evaluations } = buildEvaluations(data, market, AFTER_CLOSE, [])
  const m = market.get('AAAA3')
  const appRows = evaluatePositions([positionRow({ asset: data.portfolio[0], ...m }, AFTER_CLOSE)], { settings: {} })
  assert.equal(evaluations[0].result.decision, appRows[0].decision.decision)
  assert.equal(evaluations[0].result.ruleId, appRows[0].decision.ruleId)
})

test('status registra o tamanho do historico (contagem e estimativa em MB)', async () => {
  const store = memoryStore()
  store.count = async () => 10000
  const { run } = setup({ store })
  const s = await run({ final: true })
  assert.equal(s.historyRows, 10000)
  assert.equal(s.historyEstimatedMb, 11.2)
})
