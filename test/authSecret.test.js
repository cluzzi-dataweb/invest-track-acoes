import { test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import { DEV_TOKEN_SECRET, resolveTokenSecret, isAuthAvailable, isAuthSecretConfigured, isProductionRuntime } from '../server/authSecret.js'
import { verifyToken } from '../server/auth.js'

const STRONG = 'segredo-de-producao-com-32-caracteres!'

function forge(secret, uid = 'vitima') {
  const p = Buffer.from(JSON.stringify({ uid, email: 'v@x.com', exp: Math.floor(Date.now() / 1000) + 300 })).toString('base64url')
  return `${p}.${crypto.createHmac('sha256', secret).update(p).digest('base64url')}`
}

function withEnv(vars, fn) {
  const keys = ['AUTH_TOKEN_SECRET', 'VERCEL', 'NODE_ENV']
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]))
  for (const k of keys) delete process.env[k]
  Object.assign(process.env, vars)
  try { return fn() } finally {
    for (const k of keys) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k] }
  }
}

test('SEGURANCA: producao sem segredo, com segredo vazio ou com o padrao = autenticacao recusada', () => {
  for (const prod of [{ VERCEL: '1' }, { NODE_ENV: 'production' }]) {
    assert.equal(isProductionRuntime(prod), true)
    assert.equal(resolveTokenSecret({ ...prod }), null)
    assert.equal(resolveTokenSecret({ ...prod, AUTH_TOKEN_SECRET: '' }), null)
    assert.equal(resolveTokenSecret({ ...prod, AUTH_TOKEN_SECRET: '   ' }), null)
    assert.equal(resolveTokenSecret({ ...prod, AUTH_TOKEN_SECRET: DEV_TOKEN_SECRET }), null)
    assert.equal(isAuthAvailable({ ...prod }), false)
    assert.equal(resolveTokenSecret({ ...prod, AUTH_TOKEN_SECRET: STRONG }), STRONG)
  }
})

test('desenvolvimento local continua funcionando com o segredo de dev', () => {
  assert.equal(resolveTokenSecret({}), DEV_TOKEN_SECRET)
  assert.equal(isAuthAvailable({}), true)
  assert.equal(isAuthSecretConfigured({}), false) // mas nunca libera recurso sensivel
})

test('segredo curto: login funciona, mas nao conta como forte (historico fica desligado)', () => {
  assert.equal(resolveTokenSecret({ VERCEL: '1', AUTH_TOKEN_SECRET: 'curto' }), 'curto')
  assert.equal(isAuthSecretConfigured({ AUTH_TOKEN_SECRET: 'curto' }), false)
  assert.equal(isAuthSecretConfigured({ AUTH_TOKEN_SECRET: STRONG }), true)
})

test('SEGURANCA: token forjado com o segredo padrao e recusado quando ha segredo proprio', () => {
  withEnv({ VERCEL: '1', AUTH_TOKEN_SECRET: STRONG }, () => {
    assert.equal(verifyToken(forge(DEV_TOKEN_SECRET)), null)
    assert.equal(verifyToken(forge(STRONG)).userId, 'vitima')
  })
})

test('SEGURANCA: em producao sem segredo valido nenhum token e aceito (nem o assinado com o padrao)', () => {
  withEnv({ VERCEL: '1' }, () => {
    assert.equal(verifyToken(forge(DEV_TOKEN_SECRET)), null)
    assert.equal(verifyToken(forge('')), null)
  })
})

test('SEGURANCA: nenhum backend tem segredo embutido; ambos recusam login sem segredo', () => {
  for (const f of ['../server/auth.js', '../api/index.js', '../server/index.js']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8')
    assert.doesNotMatch(src, /invest-track-dev-secret/, f)
    assert.doesNotMatch(src, /AUTH_TOKEN_SECRET\s*\?\?/, f)
  }
  assert.match(readFileSync(new URL('../api/index.js', import.meta.url), 'utf8'), /pathname\.startsWith\('\/api\/auth\/'\) && !isAuthAvailable\(\)/)
  assert.match(readFileSync(new URL('../server/index.js', import.meta.url), 'utf8'), /app\.use\('\/api\/auth', .*isAuthAvailable\(\)/)
})

test('qualidade do segredo vai alem do comprimento (sem expor o valor)', async () => {
  const { assessTokenSecret } = await import('../server/authSecret.js')
  const strong = (s) => assessTokenSecret({ AUTH_TOKEN_SECRET: s }).strong
  assert.equal(strong('a'.repeat(64)), false) // longo e repetido
  assert.equal(strong('minha-senha-secreta-do-invest-track-2026'), false) // padrao conhecido
  assert.equal(strong('curto-mas-aleatorio-x9'), false)
  assert.equal(strong('Q7v$kP2zR9!mW4tX8bN1cL6yH3jF0sDg'), true) // 32 aleatorios
  assert.equal(strong(DEV_TOKEN_SECRET), false)
  assert.deepEqual(Object.keys(assessTokenSecret({ AUTH_TOKEN_SECRET: 'x'.repeat(40) })), ['strong'])
})
