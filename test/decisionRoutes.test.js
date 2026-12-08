import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDecisionHistoryStore, isDecisionHistoryEnabled, isAuthSecretConfigured, DEV_TOKEN_SECRET } from '../server/decisionHistoryStore.js'
import { createDecisionRoutes } from '../server/decisionRoutes.js'

// Simulador do PostgREST do Supabase: aplica user_id=eq, decided_at gt/gte/lt, o filtro
// or=(...) do cursor composto, order decided_at desc + entry_id desc, limit e a chave
// primaria (user_id, entry_id) com ignore-duplicates. return=representation devolve SO
// as linhas inseridas (como o PostgREST real); return=minimal devolve 201 sem corpo.
function fakeSupabase() {
  const rows = new Map()
  let down = false
  const fetchImpl = async (url, options) => {
    if (down) throw new Error('fetch failed')
    const u = new URL(url)
    if (options.method === 'POST') {
      const created = []
      for (const r of JSON.parse(options.body)) {
        const key = `${r.user_id}|${r.entry_id}`
        if (!rows.has(key)) { rows.set(key, r); created.push({ entry_id: r.entry_id }) } // ignore-duplicates
      }
      const body = /return=representation/.test(options.headers?.Prefer || '') ? JSON.stringify(created) : ''
      return { ok: true, status: 201, json: async () => JSON.parse(body), text: async () => body }
    }
    let out = [...rows.values()]
    for (const [k, v] of u.searchParams) {
      if (k === 'user_id') out = out.filter((r) => `eq.${r.user_id}` === v)
      if (k === 'decided_at' && v.startsWith('gt.')) out = out.filter((r) => r.decided_at > v.slice(3))
      if (k === 'decided_at' && v.startsWith('gte.')) out = out.filter((r) => r.decided_at >= v.slice(4))
      if (k === 'decided_at' && v.startsWith('lt.')) out = out.filter((r) => r.decided_at < v.slice(3))
      if (k === 'or') {
        const m = /^\(decided_at\.lt\."([^"]+)",and\(decided_at\.eq\."([^"]+)",entry_id\.lt\."((?:[^"\\]|\\.)*)"\)\)$/.exec(v)
        assert.ok(m, `filtro or inesperado: ${v}`)
        const id = m[3].replace(/\\(.)/g, '$1')
        out = out.filter((r) => r.decided_at < m[1] || (r.decided_at === m[2] && r.entry_id < id))
      }
    }
    out.sort((a, b) => b.decided_at.localeCompare(a.decided_at) || b.entry_id.localeCompare(a.entry_id))
    out = out.slice(0, Number(u.searchParams.get('limit')))
    return { ok: true, status: 200, json: async () => out, text: async () => JSON.stringify(out) }
  }
  return { rows, fetchImpl, setDown: (v) => { down = v } }
}

function setup() {
  const db = fakeSupabase()
  const store = createDecisionHistoryStore({ url: 'https://x.supabase.co', serviceKey: 'service', fetchImpl: db.fetchImpl })
  const handle = createDecisionRoutes({ store, isEnabled: () => true })
  return { db, handle }
}

const entry = (i, over = {}) => ({
  id: `ITUB4|s:2026-12-${String(i).padStart(2, '0')}:close|p`, kind: 'periodic', eventKey: `s:2026-12-${String(i).padStart(2, '0')}:close`,
  sessionKey: `2026-12-${String(i).padStart(2, '0')}`, priceBasis: 'close', paramsId: '1.1.0:a15-m3',
  ticker: 'ITUB4', at: `2026-12-${String(i).padStart(2, '0')}T21:00:00.000Z`, context: 'position', engineVersion: '1.1.0',
  ruleId: 'R15-MANTER', decision: 'MANTER', headline: 'x', changeReason: 'y', snapshot: { price: 39 }, ...over,
})

test('SEGURANCA: usuario B nao le registros do usuario A', async () => {
  const { handle } = setup()
  await handle({ method: 'POST', userId: 'user-A', body: { entries: [entry(1), entry(2)] } })
  const b = await handle({ method: 'GET', userId: 'user-B', query: {} })
  assert.equal(b.status, 200)
  assert.equal(b.body.entries.length, 0)
  const a = await handle({ method: 'GET', userId: 'user-A', query: {} })
  assert.equal(a.body.entries.length, 2)
})

test('SEGURANCA: usuario B nao grava em nome de A (user_id do corpo e da query ignorados)', async () => {
  const { db, handle } = setup()
  await handle({ method: 'POST', userId: 'user-B', query: { user_id: 'user-A' }, body: { user_id: 'user-A', entries: [entry(3, { user_id: 'user-A', userId: 'user-A' })] } })
  assert.deepEqual([...db.rows.values()].map((r) => r.user_id), ['user-B'])
  const a = await handle({ method: 'GET', userId: 'user-A', query: { user_id: 'user-B' } })
  assert.equal(a.body.entries.length, 0)
})

test('SEGURANCA: sem usuario autenticado = 401; desligado = 503 sem tocar no banco', async () => {
  const { db, handle } = setup()
  assert.equal((await handle({ method: 'GET', userId: '' })).status, 401)
  const off = createDecisionRoutes({ store: createDecisionHistoryStore({ url: 'https://x', serviceKey: 'k', fetchImpl: db.fetchImpl }), isEnabled: () => false })
  const r = await off({ method: 'POST', userId: 'u', body: { entries: [entry(1)] } })
  assert.equal(r.status, 503)
  assert.equal(r.body.enabled, false)
  assert.equal(db.rows.size, 0)
})

test('SEGURANCA: nunca liga com o segredo de token padrao (tokens forjaveis)', () => {
  assert.equal(isAuthSecretConfigured({}), false)
  assert.equal(isAuthSecretConfigured({ AUTH_TOKEN_SECRET: DEV_TOKEN_SECRET }), false)
  assert.equal(isAuthSecretConfigured({ AUTH_TOKEN_SECRET: 'curto' }), false)
  assert.equal(isDecisionHistoryEnabled({ DECISION_HISTORY_ENABLED: '1' }), false)
  assert.equal(isDecisionHistoryEnabled({ DECISION_HISTORY_ENABLED: '1', AUTH_TOKEN_SECRET: 'segredo-proprio-com-mais-de-16' }), true)
  assert.equal(isDecisionHistoryEnabled({ AUTH_TOKEN_SECRET: 'segredo-proprio-com-mais-de-16' }), false)
})

test('limites: mais de 200 registros por envio = 413; corpo invalido = 400', async () => {
  const { handle } = setup()
  const many = Array.from({ length: 201 }, (_, i) => entry(1, { id: `e${i}` }))
  assert.equal((await handle({ method: 'POST', userId: 'u', body: { entries: many } })).status, 413)
  assert.equal((await handle({ method: 'POST', userId: 'u', body: { entries: 'x' } })).status, 400)
})

test('deduplicacao e concorrencia: dois aparelhos enviando o mesmo evento ao mesmo tempo = 1 registro', async () => {
  const { db, handle } = setup()
  const results = await Promise.all([1, 2, 3].map(() => handle({ method: 'POST', userId: 'u', body: { entries: [entry(5), entry(6)] } })))
  assert.ok(results.every((r) => r.status === 201 && r.body.accepted.length === 2))
  assert.equal(db.rows.size, 2)
})

test('registro invalido e recusado de vez (nao fica em reenvio infinito)', async () => {
  const { handle } = setup()
  const r = await handle({ method: 'POST', userId: 'u', body: { entries: [entry(7), entry(8, { decision: 'COMPRA JA' })] } })
  assert.deepEqual(r.body.rejected, [entry(8).id])
})

test('paginacao: limite respeitado e cursor "before" continua de onde parou', async () => {
  const { handle } = setup()
  await handle({ method: 'POST', userId: 'u', body: { entries: [1, 2, 3, 4, 5].map((i) => entry(i)) } })
  const p1 = await handle({ method: 'GET', userId: 'u', query: { limit: '2' } })
  assert.deepEqual(p1.body.entries.map((e) => e.sessionKey), ['2026-12-05', '2026-12-04'])
  const p2 = await handle({ method: 'GET', userId: 'u', query: { limit: '2', before: p1.body.nextBefore } })
  assert.deepEqual(p2.body.entries.map((e) => e.sessionKey), ['2026-12-03', '2026-12-02'])
  const p3 = await handle({ method: 'GET', userId: 'u', query: { limit: '2', before: p2.body.nextBefore } })
  assert.equal(p3.body.entries.length, 1)
  assert.equal(p3.body.nextBefore, null)
})

test('paginacao: registros com o MESMO horario nunca se perdem na virada de pagina', async () => {
  const { handle } = setup()
  const same = '2026-12-08T23:30:00.000Z'
  const ids = ['A', 'B', 'C', 'D', 'E'].map((t) => `${t}3|s:2026-12-08:close|p`)
  await handle({ method: 'POST', userId: 'u', body: { entries: ids.map((id, i) => entry(8, { id, ticker: `${'ABCDE'[i]}AAA3`, at: same })) } })
  const seen = []
  let before = null
  for (let page = 0; page < 5; page += 1) {
    const p = await handle({ method: 'GET', userId: 'u', query: { limit: '2', ...(before ? { before } : {}) } })
    seen.push(...p.body.entries.map((e) => e.id))
    before = p.body.nextBefore
    if (!before) break
  }
  assert.deepEqual(seen.sort(), ids.slice().sort())
})

test('gravacao informa inseridos x ja existentes (idempotencia)', async () => {
  const { handle } = setup()
  const first = await handle({ method: 'POST', userId: 'u', body: { entries: [entry(1), entry(2)] } })
  assert.equal(first.body.inserted, 2)
  assert.equal(first.body.duplicates, 0)
  const again = await handle({ method: 'POST', userId: 'u', body: { entries: [entry(1), entry(2), entry(3)] } })
  assert.deepEqual([again.body.inserted, again.body.duplicates, again.body.accepted.length], [1, 2, 3])
})

test('Supabase fora do ar: 503 com retry e sem detalhe interno; ao voltar, reenvio idempotente', async () => {
  const { db, handle } = setup()
  db.setDown(true)
  const fail = await handle({ method: 'POST', userId: 'u', body: { entries: [entry(9)] } })
  assert.equal(fail.status, 503)
  assert.equal(fail.body.retry, true)
  assert.doesNotMatch(JSON.stringify(fail.body), /fetch failed|supabase|service/i)
  db.setDown(false)
  const ok = await handle({ method: 'POST', userId: 'u', body: { entries: [entry(9)] } })
  assert.equal(ok.status, 201)
  await handle({ method: 'POST', userId: 'u', body: { entries: [entry(9)] } })
  assert.equal(db.rows.size, 1)
})

test('backends local e Vercel usam a mesma rota compartilhada', async () => {
  const { readFileSync } = await import('node:fs')
  for (const f of ['../server/index.js', '../api/index.js']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8')
    assert.match(src, /createDecisionRoutes\(/, f)
    assert.match(src, /userId: (req\.auth\.userId|auth\.userId)/, f)
    assert.match(src, /authSecretConfigured: isAuthSecretConfigured\(\)/, f)
  }
})
