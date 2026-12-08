// Handler real da Vercel em processo, sem Supabase (memoria), com dados ficticios.
// Cobre: rotas antigas desativadas, isolamento entre contas, token adulterado,
// token assinado com segredo antigo (rotacao) e producao sem banco (sem falsa confirmacao).
import test from 'node:test'
import assert from 'node:assert/strict'

for (const k of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'VERCEL_ENV']) delete process.env[k]
process.env.VERCEL = '1'
process.env.AUTH_TOKEN_SECRET = 'valor-ficticio-de-teste-nao-e-segredo-real-1'
const { default: handler } = await import('../api/index.js')

async function call(method, path, body, token) {
  const req = { method, url: path, headers: { host: 'x', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body }
  let status = 0
  let out = ''
  const res = {
    statusCode: 200,
    setHeader() {},
    writeHead(s) { status = s },
    end(b) { out = b ?? ''; status = status || this.statusCode },
  }
  await handler(req, res)
  let parsed = null
  try { parsed = JSON.parse(out) } catch {}
  return { status: status || res.statusCode, body: parsed }
}

const register = async (email) => (await call('POST', '/api/auth/register', { email, password: 'senha-teste-123' })).body.token

test('rotas antigas respondem 410 com ou sem login, em qualquer metodo', async () => {
  const token = await register('rotas@example.invalid')
  for (const path of ['/api/storage/perfil-qualquer-123', '/api/storage', '/api/cloud/data']) {
    assert.equal((await call('GET', path)).status, 410, path)
    assert.equal((await call('PUT', path, { data: { portfolio: [{ ticker: 'X' }] } })).status, 410, path)
    assert.equal((await call('GET', path, null, token)).status, 410, path)
  }
})

test('cada conta so le e grava os proprios dados', async () => {
  const a = await register('conta-a@example.invalid')
  const b = await register('conta-b@example.invalid')
  const put = await call('PUT', '/api/legacy-cloud/data', { data: { portfolio: [{ ticker: 'AAAA3' }] }, baseUpdatedAt: null }, a)
  assert.equal(put.status, 201)
  assert.equal((await call('GET', '/api/legacy-cloud/data', null, b)).status, 404, 'B nao ve os dados de A')
  const bPut = await call('PUT', '/api/legacy-cloud/data', { data: { portfolio: [{ ticker: 'BBBB3' }] }, baseUpdatedAt: put.body.updatedAt }, b)
  assert.equal(bPut.status, 409, 'versao de A nao serve para gravar em B')
  const aGet = await call('GET', '/api/legacy-cloud/data', null, a)
  assert.deepEqual(aGet.body.data.portfolio.map((p) => p.ticker), ['AAAA3'])
  assert.equal((await call('GET', '/api/legacy-cloud/data')).status, 401)
  assert.equal((await call('PUT', '/api/legacy-cloud/data', { data: {}, baseUpdatedAt: null })).status, 401)
  assert.equal((await call('GET', '/api/decisions')).status, 401)
})

test('token adulterado (outro usuario no payload) e recusado', async () => {
  const a = await register('adulterado@example.invalid')
  const [payload, sig] = a.split('.')
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString())
  const forged = Buffer.from(JSON.stringify({ ...claims, uid: 'outro-usuario' })).toString('base64url')
  assert.equal((await call('GET', '/api/auth/me', null, `${forged}.${sig}`)).status, 401)
  assert.equal((await call('GET', '/api/legacy-cloud/data', null, `${forged}.${sig}`)).status, 401)
})

test('apos rotacao do segredo, token antigo deixa de valer', async () => {
  const old = await register('rotacao@example.invalid')
  assert.equal((await call('GET', '/api/auth/me', null, old)).status, 200)
  const previous = process.env.AUTH_TOKEN_SECRET
  process.env.AUTH_TOKEN_SECRET = 'valor-ficticio-de-teste-nao-e-segredo-real-2'
  try {
    assert.equal((await call('GET', '/api/auth/me', null, old)).status, 401)
    assert.equal((await call('GET', '/api/legacy-cloud/data', null, old)).status, 401)
  } finally {
    process.env.AUTH_TOKEN_SECRET = previous
  }
})

test('producao sem banco recusa contas e dados (nada fica so na memoria)', async () => {
  const token = await register('prod@example.invalid')
  process.env.VERCEL_ENV = 'production'
  try {
    assert.equal((await call('POST', '/api/auth/register', { email: 'novo@example.invalid', password: 'senha-teste-123' })).status, 503)
    assert.equal((await call('POST', '/api/auth/login', { email: 'prod@example.invalid', password: 'senha-teste-123' })).status, 503)
    assert.equal((await call('PUT', '/api/legacy-cloud/data', { data: { portfolio: [] }, baseUpdatedAt: null }, token)).status, 503)
    assert.equal((await call('GET', '/api/legacy-cloud/data', null, token)).status, 503)
    const h = await call('GET', '/api/health')
    assert.equal(h.body.cloudDurable, false)
    assert.equal(h.body.cloudRequired, true)
    assert.deepEqual(h.body.marketData, { enabled: false }, 'F2A desligada sem MARKET_DATA_ENABLED')
  } finally {
    delete process.env.VERCEL_ENV
  }
})

test('avaliacao diaria so com o segredo do agendador', async () => {
  assert.equal((await call('GET', '/api/cron/daily-eval')).status, 401)
  assert.equal((await call('GET', '/api/cron/asset-map')).status, 401)
  const token = await register('cron@example.invalid')
  assert.equal((await call('GET', '/api/cron/daily-eval', null, token)).status, 401, 'token de usuario nao dispara')
  process.env.CRON_SECRET = 'valor-ficticio-de-teste-do-agendador-0123456789'
  try {
    const req = { method: 'GET', url: '/api/cron/daily-eval?final=1', headers: { host: 'x', authorization: `Bearer ${process.env.CRON_SECRET}` } }
    let status = 0
    let out = ''
    await handler(req, { statusCode: 200, setHeader() {}, writeHead(s) { status = s }, end(b) { out = b; status = status || this.statusCode } })
    assert.equal(status, 200)
    assert.equal(JSON.parse(out).lastStatus, 'desligado', 'sem banco/historico: nao grava nada')
    const req2 = { method: 'GET', url: '/api/cron/asset-map', headers: { host: 'x', authorization: `Bearer ${process.env.CRON_SECRET}` } }
    await handler(req2, { statusCode: 200, setHeader() {}, writeHead(s) { status = s }, end(b) { out = b; status = status || this.statusCode } })
    assert.equal(JSON.parse(out).lastStatus, 'desligado', 'F2A: sem MARKET_DATA_ENABLED nao baixa nem grava')
  } finally {
    delete process.env.CRON_SECRET
  }
})
