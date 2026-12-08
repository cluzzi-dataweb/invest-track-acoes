import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

// Regressao: o corpo da funcao do trigger saiu com "as $" (um "$" engolido pelo shell)
// e a migration falhava no Postgres. Validacao completa em Postgres real: docs/PUBLICACAO.md.
test('migrations: delimitadores $$ balanceados e nenhum "$" solto abrindo corpo de funcao', () => {
  const dir = new URL('../supabase/migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql'))) {
    const sql = readFileSync(new URL(f, dir), 'utf8').replace(/--.*$/gm, '')
    const dollars = sql.match(/\$\$/g) || []
    assert.equal(dollars.length % 2, 0, `${f}: $$ desbalanceado`)
    assert.doesNotMatch(sql, /\bas \$(?!\$)/, `${f}: corpo de funcao aberto com um so $`)
  }
})
