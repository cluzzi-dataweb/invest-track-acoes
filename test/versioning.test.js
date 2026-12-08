import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// Cache: pagina, app.js, CSS e TODOS os modulos (inclusive dependencias internas)
// precisam carregar a mesma versao; senao o navegador pode misturar motores.
const root = new URL('../', import.meta.url)
const html = readFileSync(new URL('index.html', root), 'utf8')
const app = readFileSync(new URL('app.js', root), 'utf8')
const vercel = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8'))
const libs = readdirSync(new URL('lib/', root)).filter((f) => f.endsWith('.js'))

const appVersion = app.match(/const APP_VERSION = "([^"]+)"/)?.[1]
const pageVersion = html.match(/data-app-version="([^"]+)"/)?.[1]
const importMap = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports

test('app.js e index.html declaram a mesma versao', () => {
  assert.ok(appVersion)
  assert.equal(pageVersion, appVersion)
})

test('todo ?v= da pagina usa a mesma versao', () => {
  const versions = new Set([...html.matchAll(/\?v=([\w.-]+)/g)].map((m) => m[1]))
  assert.deepEqual([...versions], [appVersion])
})

test('todo modulo em lib/ esta no import map com a versao atual', () => {
  for (const lib of libs) {
    assert.equal(importMap[`./lib/${lib}`], `./lib/${lib}?v=${appVersion}`, lib)
  }
})

test('imports da pagina e entre modulos nao fixam versao propria (o import map decide)', () => {
  const moduleBlock = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
  assert.doesNotMatch(moduleBlock, /\?v=/)
  for (const lib of libs) {
    const src = readFileSync(new URL(`lib/${lib}`, root), 'utf8')
    for (const m of src.matchAll(/from '([^']+)'/g)) {
      assert.match(m[1], /^\.\/[\w]+\.js$/, `${lib} importa ${m[1]}`)
    }
  }
})

test('todo modulo em lib/ e publicado pelo vercel.json', () => {
  const published = new Set(vercel.builds.map((b) => b.src))
  for (const lib of libs) assert.ok(published.has(`lib/${lib}`), lib)
})
