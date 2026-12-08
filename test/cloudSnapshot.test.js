import test from 'node:test'
import assert from 'node:assert/strict'
import { createCloudSnapshotter, snapshotKey } from '../server/cloudSnapshot.js'

function memory(initial = {}) {
  const rows = new Map(Object.entries(initial))
  let reads = 0
  return {
    rows,
    get reads() { return reads },
    read: async (k) => { reads += 1; return rows.get(k) ?? null },
    write: async (k, data) => { rows.set(k, { data, updatedAt: 'now' }) },
  }
}

test('copia o estado atual uma vez por conta por deploy', async () => {
  const db = memory({ 'legacy:u1': { data: { portfolio: [{ ticker: 'AAAA3' }] }, updatedAt: 't1' } })
  const snap = createCloudSnapshotter({ ...db, read: db.read, write: db.write, deployTag: 'abc1234' })
  assert.equal(await snap('legacy:u1'), 'saved')
  const saved = db.rows.get(snapshotKey('legacy:u1', 'abc1234')).data
  assert.deepEqual(saved.data.portfolio, [{ ticker: 'AAAA3' }])
  assert.equal(saved.sourceUpdatedAt, 't1')
  const readsBefore = db.reads
  assert.equal(await snap('legacy:u1'), 'skip', 'mesma instancia nao consulta de novo')
  assert.equal(db.reads, readsBefore)
})

test('nao sobrescreve copia existente (outra instancia) e ignora conta vazia', async () => {
  const db = memory({ 'legacy:u1': { data: { portfolio: [{ ticker: 'NOVO3' }] } }, [snapshotKey('legacy:u1', 'd1')]: { data: { data: { portfolio: [{ ticker: 'ORIGINAL3' }] } } } })
  const snap = createCloudSnapshotter({ read: db.read, write: db.write, deployTag: 'd1' })
  assert.equal(await snap('legacy:u1'), 'exists')
  assert.deepEqual(db.rows.get(snapshotKey('legacy:u1', 'd1')).data.data.portfolio, [{ ticker: 'ORIGINAL3' }])
  assert.equal(await snap('legacy:u2'), 'empty')
})

test('falha ao copiar nao lanca (a gravacao segue) e sem deploy nao faz nada', async () => {
  const snap = createCloudSnapshotter({ read: async () => { throw new Error('rede') }, write: async () => {}, deployTag: 'd1' })
  assert.equal(await snap('legacy:u1'), 'error')
  const none = createCloudSnapshotter({ read: async () => { throw new Error('nao deveria ler') }, write: async () => {}, deployTag: '' })
  assert.equal(await none('legacy:u1'), 'skip')
})
