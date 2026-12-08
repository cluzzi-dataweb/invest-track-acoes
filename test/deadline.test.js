import test from 'node:test'
import assert from 'node:assert/strict'
import { mapWithDeadline } from '../server/deadline.js'
import { createDailyEvaluation, CONSENSUS_RESERVE_MS } from '../server/dailyEvaluation.js'
import { createMarketDataStore } from '../server/marketDataStore.js'

const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms))

test('mapWithDeadline: o que nao responde a tempo e abandonado e fica pendente', async () => {
  const started = Date.now()
  const out = await mapWithDeadline(['A', 'B', 'C'], (t) => (t === 'B' ? wait(5000, 'tarde') : wait(5, t)), { timeoutMs: 80, workers: 2 })
  assert.ok(Date.now() - started < 1000, 'respeita o prazo, nao espera a chamada lenta')
  assert.deepEqual([...out.keys()].sort(), ['A', 'C'])
  assert.equal(out.has('B'), false, 'sem resultado = pendente, nunca inventado')
})

test('mapWithDeadline: depois do prazo nenhuma chamada nova comeca; erro de um nao derruba os outros', async () => {
  const called = []
  const out = await mapWithDeadline(['A', 'B', 'C', 'D'], async (t) => { called.push(t); if (t === 'A') throw new Error('x'); return wait(60, t) }, { timeoutMs: 100, workers: 1 })
  assert.ok(!called.includes('D'), `chamadas: ${called}`)
  assert.equal(out.has('A'), false)
  assert.equal(out.get('B'), 'B')
})

test('daily-eval: recuperacao do consenso recebe prazo dentro do orcamento e o progresso e salvo antes', async () => {
  let clock = Date.parse('2026-12-08T23:30:00Z')
  const writes = []
  let given = null
  const run = createDailyEvaluation({
    listAccounts: async () => [{ userId: 'u', email: 'u@exemplo.com.br', data: { portfolio: [], watchlist: [{ ticker: 'BBBB3' }], settings: {} } }],
    loadMarket: async () => new Map([['BBBB3', {}]]),
    store: { list: async () => ({ entries: [] }), insert: async (_u, e) => ({ inserted: e.length, duplicates: 0 }) },
    readStatus: async () => null,
    writeStatus: async (s) => { writes.push(JSON.parse(JSON.stringify(s))) },
    now: () => clock,
    budgetMs: 45000,
    consensus: {
      insertConsensus: async () => ({ sent: 0, failed: [] }),
      loadAnalysts: async (tickers, opts) => {
        given = opts
        // o "corte" da Vercel aconteceria aqui: o progresso das contas ja precisa estar salvo
        assert.ok(writes.length >= 1 && writes.at(-1).progress.finalDone.length === 1, 'checkpoint antes da recuperacao')
        clock += opts.timeoutMs
        return new Map() // nada respondeu a tempo
      },
    },
  })
  const s = await run({ final: true })
  assert.ok(given && given.timeoutMs > 0 && given.timeoutMs <= 15000, JSON.stringify(given))
  assert.equal(s.consensusMissing, 1, 'continua pendente para a proxima rodada')
  assert.equal(s.lastStatus, 'ok')
})

test('daily-eval: sem folga no orcamento a recuperacao nem comeca', async () => {
  let clock = Date.parse('2026-12-08T23:30:00Z')
  let asked = false
  const run = createDailyEvaluation({
    listAccounts: async () => [{ userId: 'u', email: 'u@exemplo.com.br', data: { portfolio: [], watchlist: [{ ticker: 'BBBB3' }], settings: {} } }],
    loadMarket: async () => { clock += 45000 - CONSENSUS_RESERVE_MS; return new Map([['BBBB3', {}]]) },
    store: { list: async () => ({ entries: [] }), insert: async (_u, e) => ({ inserted: e.length, duplicates: 0 }) },
    readStatus: async () => null, writeStatus: async () => {},
    now: () => clock,
    consensus: { insertConsensus: async () => ({ sent: 0, failed: [] }), loadAnalysts: async () => { asked = true; return new Map() } },
  })
  await run({ final: true })
  assert.equal(asked, false)
})

test('insertConsensus: fallback um a um para no prazo; o resto fica como falha para regravar depois', async () => {
  let clock = 0
  const sent = []
  const store = createMarketDataStore({
    url: 'https://x.supabase.co', serviceKey: 'k', now: () => clock,
    fetchImpl: async (_url, init) => {
      assert.ok(init.signal, 'toda gravacao tem timeout')
      const rows = JSON.parse(init.body)
      clock += 1500
      if (rows.length > 1) return { ok: false, status: 400, text: async () => 'lote recusado' }
      sent.push(rows[0].ticker)
      return { ok: true, status: 201, text: async () => '' }
    },
  })
  const rows = ['A', 'B', 'C', 'D'].map((ticker) => ({ ticker }))
  const r = await store.insertConsensus(rows, { deadlineMs: 3500 })
  assert.deepEqual(sent, ['A'])
  assert.deepEqual(r.failed, ['B', 'C', 'D'])
})
