import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildBackup, parseBackup, isPayloadEmpty } from '../lib/backup.js'

const samplePayload = { portfolio: [{ ticker: 'PETR4' }], salesHistory: [], watchlist: [], alerts: [] }

test('buildBackup wraps payload in an envelope', () => {
  const b = buildBackup(samplePayload, '2026-08-04T10:00:00.000Z')
  assert.equal(b.app, 'invest-track')
  assert.equal(b.version, 1)
  assert.equal(b.exportedAt, '2026-08-04T10:00:00.000Z')
  assert.deepEqual(b.data, samplePayload)
})

test('parseBackup accepts a valid envelope', () => {
  const text = JSON.stringify(buildBackup(samplePayload, '2026-08-04T10:00:00.000Z'))
  const r = parseBackup(text)
  assert.equal(r.ok, true)
  assert.deepEqual(r.data.portfolio, samplePayload.portfolio)
})

test('parseBackup rejects invalid JSON', () => {
  const r = parseBackup('{not json')
  assert.equal(r.ok, false)
  assert.ok(r.error)
})

test('parseBackup rejects wrong app', () => {
  const r = parseBackup(JSON.stringify({ app: 'outra-coisa', version: 1, data: samplePayload }))
  assert.equal(r.ok, false)
})

test('parseBackup rejects unsupported version', () => {
  const r = parseBackup(JSON.stringify({ app: 'invest-track', version: 999, data: samplePayload }))
  assert.equal(r.ok, false)
})

test('parseBackup tolerates a raw payload with a portfolio array', () => {
  const r = parseBackup(JSON.stringify(samplePayload))
  assert.equal(r.ok, true)
  assert.equal(r.data.portfolio.length, 1)
})

test('parseBackup rejects empty text', () => {
  assert.equal(parseBackup('').ok, false)
})

test('isPayloadEmpty', () => {
  assert.equal(isPayloadEmpty({ portfolio: [], salesHistory: [], watchlist: [], alerts: [] }), true)
  assert.equal(isPayloadEmpty({}), true)
  assert.equal(isPayloadEmpty({ portfolio: [{ ticker: 'X' }] }), false)
  assert.equal(isPayloadEmpty({ portfolio: [], salesHistory: [{ id: 1 }] }), false)
})

import { ownershipAction, pickUpgradeRestore, markRestored } from '../lib/backup.js'
import { mergeBeforePush } from '../lib/cloudSync.js'

test('ownershipAction: mesma conta mantem, anonimo adota, outra conta isola', () => {
  assert.equal(ownershipAction('u:1', 'u:1'), 'keep')
  assert.equal(ownershipAction(null, 'u:1'), 'adopt')
  assert.equal(ownershipAction('u:2', 'u:1'), 'isolate')
})

test('pickUpgradeRestore prefere a nuvem com dados, senao o aparelho', () => {
  const local = { portfolio: [{ ticker: 'AAAA3' }] }
  const cloud = { portfolio: [{ ticker: 'BBBB3' }] }
  assert.equal(pickUpgradeRestore({ local, cloud }).source, 'nuvem')
  assert.equal(pickUpgradeRestore({ local, cloud: { portfolio: [] } }).source, 'aparelho')
  assert.equal(pickUpgradeRestore({ local: { portfolio: [] }, cloud: null }), null)
  assert.equal(pickUpgradeRestore(null), null)
})

test('markRestored: ativo restaurado sobrevive a exclusao antiga na sincronizacao', () => {
  const restored = markRestored({ portfolio: [{ ticker: 'ITUB4', quantity: 10, updatedAt: '2026-01-01T00:00:00Z' }] }, '2026-12-08T12:00:00.000Z')
  const cloud = { portfolio: [], portfolioDeletions: { ITUB4: '2026-12-01T00:00:00.000Z' } }
  const merged = mergeBeforePush(restored, cloud, '2026-12-02T00:00:00.000Z')
  assert.deepEqual(merged.portfolio.map((a) => a.ticker), ['ITUB4'])
  assert.equal(restored.portfolio[0].quantity, 10)
})
