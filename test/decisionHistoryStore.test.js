import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createDecisionHistoryStore, toRows, isDecisionHistoryEnabled, DECISION_HISTORY_LIMITS } from '../server/decisionHistoryStore.js'

const entry = (over = {}) => ({
  id: 'ITUB4|2026-12-08T14:00:00.000Z|R14-COMPRA', ticker: 'ITUB4', at: '2026-12-08T14:00:00.000Z', context: 'position',
  engineVersion: '1.0.0', ruleId: 'R14-COMPRA', decision: 'COMPRAR', previousDecision: null, headline: 'x', changeReason: 'y',
  snapshot: { price: 39.15 }, ...over,
})

function fakeFetch() {
  const calls = []
  const fn = async (url, options) => {
    calls.push({ url, options })
    // Igual ao PostgREST real: POST com return=minimal = 201 sem corpo (json() lanca);
    // com return=representation devolve so as linhas inseridas.
    const post = options.method === 'POST'
    const repr = post && /return=representation/.test(options.headers?.Prefer || '')
    const body = !post ? '[]' : repr ? JSON.stringify([...new Set(JSON.parse(options.body).map((r) => r.entry_id))].map((entry_id) => ({ entry_id }))) : ''
    return { ok: true, status: post ? 201 : 200, json: async () => { if (!body) throw new SyntaxError('Unexpected end of JSON input'); return JSON.parse(body) }, text: async () => body }
  }
  return { fn, calls }
}

test('desligado por padrao (so com DECISION_HISTORY_ENABLED=1 e segredo de token proprio)', () => {
  assert.equal(isDecisionHistoryEnabled({}), false)
  assert.equal(isDecisionHistoryEnabled({ DECISION_HISTORY_ENABLED: '1', AUTH_TOKEN_SECRET: 'segredo-proprio-com-mais-de-16' }), true)
})

test('SEGURANCA: user_id vem do token, nunca do corpo da requisicao', () => {
  const rows = toRows('user-A', [entry({ user_id: 'user-B', userId: 'user-B' })])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].user_id, 'user-A')
})

test('SEGURANCA: sem usuario autenticado nao grava nem le', async () => {
  assert.throws(() => toRows('', [entry()]), /autenticado/)
  const { fn } = fakeFetch()
  const store = createDecisionHistoryStore({ url: 'https://x.supabase.co', serviceKey: 'k', fetchImpl: fn })
  await assert.rejects(() => store.list(''), /autenticado/)
})

test('SEGURANCA: leitura sempre filtrada pelo usuario autenticado', async () => {
  const { fn, calls } = fakeFetch()
  const store = createDecisionHistoryStore({ url: 'https://x.supabase.co', serviceKey: 'k', fetchImpl: fn })
  await store.list('user-A', { since: '2026-12-01T00:00:00Z', limit: 99999 })
  assert.match(calls[0].url, /user_id=eq\.user-A/)
  assert.match(calls[0].url, new RegExp(`limit=${DECISION_HISTORY_LIMITS.maxListLimit}`))
})

test('SEGURANCA: tentativa de injecao no user_id e codificada', async () => {
  const { fn, calls } = fakeFetch()
  const store = createDecisionHistoryStore({ url: 'https://x.supabase.co', serviceKey: 'k', fetchImpl: fn })
  await store.list('a&user_id=eq.b')
  assert.doesNotMatch(calls[0].url, /user_id=eq\.b/)
})

test('insercao idempotente: ignora duplicados, nunca sobrescreve', async () => {
  const { fn, calls } = fakeFetch()
  const store = createDecisionHistoryStore({ url: 'https://x.supabase.co', serviceKey: 'k', fetchImpl: fn })
  const r = await store.insert('user-A', [entry(), entry()])
  // Dois envios do mesmo id: o banco insere um; os dois contam como aceitos.
  assert.equal(r.inserted, 1)
  assert.equal(r.accepted.length, 2)
  assert.equal(calls[0].options.method, 'POST')
  assert.match(calls[0].url, /on_conflict=user_id,entry_id&select=entry_id/)
  assert.match(calls[0].options.headers.Prefer, /ignore-duplicates,return=representation/)
})

test('validacao: descarta decisao, contexto, ticker ou data invalidos e snapshot grande demais', () => {
  const rows = toRows('u', [
    entry({ decision: 'COMPRA AGORA' }),
    entry({ context: 'x' }),
    entry({ ticker: '' }),
    entry({ at: 'ontem' }),
    entry({ snapshot: { big: 'x'.repeat(5000) } }),
    entry({ ticker: 'petr4;drop' }),
  ])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].ticker, 'PETR4DROP')
})

test('limite de registros por requisicao', () => {
  const many = Array.from({ length: 500 }, (_, i) => entry({ id: `e${i}` }))
  assert.equal(toRows('u', many).length, DECISION_HISTORY_LIMITS.maxEntriesPerRequest)
})

test('migration: RLS ligado e forcado, sem policies, sem privilegios para anon/authenticated, chave por usuario', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261208_decision_history.sql', import.meta.url), 'utf8').toLowerCase()
  assert.match(sql, /enable row level security/)
  assert.match(sql, /force row level security/)
  assert.match(sql, /revoke all on table public\.invest_track_decision_history from anon, authenticated/)
  assert.doesNotMatch(sql, /create policy/)
  assert.match(sql, /primary key \(user_id, entry_id\)/)
  assert.match(sql, /decisao registrada e imutavel/)
  assert.doesNotMatch(sql, /drop table|alter table public\.invest_track_(users|cloud_data)/)
})
