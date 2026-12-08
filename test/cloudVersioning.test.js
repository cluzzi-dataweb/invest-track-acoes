import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createVersionedCloudPut, createVersionedSupabaseWriter, createVersionedLocalWriter, nextVersion } from '../server/cloudVersioning.js'

// PostgREST simulado: chave unica user_id (POST duplicado = 409) e PATCH condicional
// (filtros user_id=eq e updated_at=eq aplicados na mesma operacao, como no Postgres).
function fakeSupabase() {
  const rows = new Map()
  let down = false
  const fetchImpl = async (url, options) => {
    if (down) throw new Error('fetch failed')
    const u = new URL(url)
    const json = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) })
    if (options.method === 'POST') {
      const row = JSON.parse(options.body)
      if (rows.has(row.user_id)) return json(409, { code: '23505' })
      rows.set(row.user_id, row)
      return json(201, [row])
    }
    if (options.method === 'PATCH') {
      const uid = u.searchParams.get('user_id').replace(/^eq\./, '')
      const ver = u.searchParams.get('updated_at').replace(/^eq\./, '')
      const cur = rows.get(uid)
      if (!cur || cur.updated_at !== ver) return json(200, [])
      const next = { ...cur, ...JSON.parse(options.body) }
      rows.set(uid, next)
      return json(200, [next])
    }
    return json(405, {})
  }
  return { rows, fetchImpl, setDown: (v) => { down = v } }
}

function setup() {
  const db = fakeSupabase()
  const writeIfVersion = createVersionedSupabaseWriter({ url: 'https://x.supabase.co', serviceKey: 'k', table: 't', fetchImpl: db.fetchImpl })
  const put = createVersionedCloudPut({ writeIfVersion, keyFor: (uid) => `legacy:${uid}` })
  return { db, put }
}

test('versao antiga do app (sem baseUpdatedAt) nao grava: 428, nuvem intacta', async () => {
  const { db, put } = setup()
  const first = await put({ userId: 'u', body: { data: { portfolio: [1] }, baseUpdatedAt: null } })
  assert.equal(first.status, 201)
  const old = await put({ userId: 'u', body: { data: { portfolio: [] } } })
  assert.equal(old.status, 428)
  assert.equal(old.body.reload, true)
  assert.deepEqual(db.rows.get('legacy:u').data, { portfolio: [1] })
})

test('dois aparelhos com a mesma versao lida: so o primeiro grava, o segundo recebe 409', async () => {
  const { db, put } = setup()
  const created = await put({ userId: 'u', body: { data: { v: 0 }, baseUpdatedAt: null } })
  const base = created.body.updatedAt
  const [a, b] = await Promise.all([
    put({ userId: 'u', body: { data: { v: 'A' }, baseUpdatedAt: base } }),
    put({ userId: 'u', body: { data: { v: 'B' }, baseUpdatedAt: base } }),
  ])
  assert.deepEqual([a.status, b.status].sort(), [201, 409])
  const winner = a.status === 201 ? 'A' : 'B'
  assert.equal(db.rows.get('legacy:u').data.v, winner)
  // O perdedor le de novo (nova versao) e grava a combinacao.
  const retry = await put({ userId: 'u', body: { data: { v: `${winner}+outro` }, baseUpdatedAt: db.rows.get('legacy:u').updated_at } })
  assert.equal(retry.status, 201)
})

test('criacao concorrente (nuvem vazia nos dois): um cria, o outro recebe 409', async () => {
  const { put } = setup()
  const results = await Promise.all([1, 2].map((i) => put({ userId: 'u', body: { data: { i }, baseUpdatedAt: null } })))
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409])
})

test('versao sempre avanca, mesmo com relogio igual ou atrasado', () => {
  const base = '2026-12-08T12:00:00.000Z'
  assert.ok(nextVersion(base, Date.parse(base)) > base)
  assert.ok(nextVersion(base, Date.parse(base) - 60000) > base)
})

test('isolamento: user_id vem do login, nunca do corpo', async () => {
  const { db, put } = setup()
  await put({ userId: 'B', body: { user_id: 'A', userId: 'A', data: { x: 1 }, baseUpdatedAt: null } })
  assert.deepEqual([...db.rows.keys()], ['legacy:B'])
  assert.equal((await put({ userId: '', body: { data: {}, baseUpdatedAt: null } })).status, 401)
})

test('Supabase fora do ar: 503 com nova tentativa, sem detalhe interno; corpo invalido: 400', async () => {
  const { db, put } = setup()
  db.setDown(true)
  const r = await put({ userId: 'u', body: { data: { a: 1 }, baseUpdatedAt: null } })
  assert.equal(r.status, 503)
  assert.equal(r.body.retry, true)
  assert.doesNotMatch(JSON.stringify(r.body), /fetch failed|supabase/i)
  db.setDown(false)
  assert.equal((await put({ userId: 'u', body: { data: [1], baseUpdatedAt: null } })).status, 400)
})

test('gravacao local (dev sem Supabase) tambem e versionada e serializada', async () => {
  const store = new Map()
  const w = createVersionedLocalWriter({ read: async (k) => store.get(k) ?? null, write: async (k, v) => { store.set(k, v) } })
  const first = await w('u', { a: 1 }, null)
  const [x, y] = await Promise.all([w('u', { a: 2 }, first.updatedAt), w('u', { a: 3 }, first.updatedAt)])
  assert.equal([x, y].filter((r) => r.ok).length, 1)
  assert.equal([x, y].filter((r) => r.conflict).length, 1)
})

test('backends local e Vercel usam a mesma rota versionada', () => {
  for (const f of ['../server/index.js', '../api/index.js']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8')
    assert.match(src, /createVersionedCloudPut\(/, f)
    assert.match(src, /handleLegacyCloudPut\(\{ userId: (req\.auth\.userId|auth\.userId)/, f)
  }
})
