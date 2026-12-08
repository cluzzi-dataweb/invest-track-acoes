import test from 'node:test'
import assert from 'node:assert/strict'
import { assetInfo, registryInput, createAssetCatalog, searchResult } from '../server/assetCatalog.js'

const NOW = Date.parse('2026-12-08T23:30:00Z')
const row = (over = {}) => ({ ticker: 'TRPL4', asset_type: 'acao', status: 'sem-registro-atual', successors: ['ISAE4'], note: 'Codigo ausente do FCA atual', source: 'cvm-fca', reference_date: '2025-01-01', published_at: null, fetched_at: '2026-12-07T10:00:00Z', ...over })

test('busca: ETF nao vira FII; sem cadastro o tipo e so indicativo ou desconhecido', () => {
  assert.deepEqual(['type', 'typeConfidence'].map((k) => searchResult({ longname: 'iShares BOVA' }, assetInfo('BOVA11', null, { quoteType: 'ETF' }))[k]), ['etf', 'indicativo'])
  assert.equal(searchResult({}, assetInfo('MXRF11', null, { quoteType: 'MUTUALFUND' })).type, 'desconhecido')
  const fii = searchResult({ shortname: 'Maxi' }, assetInfo('MXRF11', row({ ticker: 'MXRF11', asset_type: 'fii', status: 'ativo', successors: [] }), { quoteType: 'MUTUALFUND', nowMs: NOW }))
  assert.deepEqual([fii.type, fii.typeConfidence, fii.status], ['fii', 'confirmado', 'ativo'])
})

test('registryInput: so cadastro inativo e em dia chega ao motor', () => {
  assert.deepEqual(registryInput(assetInfo('TRPL4', row(), { nowMs: NOW })), { status: 'sem-registro-atual', successors: ['ISAE4'], note: 'Codigo ausente do FCA atual', referenceDate: '2025-01-01' })
  assert.equal(registryInput(assetInfo('TRPL4', row({ fetched_at: '2026-10-01T00:00:00Z' }), { nowMs: NOW })), null, 'cadastro desatualizado nao decide')
  assert.equal(registryInput(assetInfo('ITUB4', row({ status: 'ativo' }), { nowMs: NOW })), null)
  assert.equal(registryInput(assetInfo('XXXX3', null)), null, 'fora do cadastro nao e evidencia')
  assert.equal(registryInput(assetInfo('RTEL11', row({ status: 'ambiguo' }), { nowMs: NOW })), null)
})

test('catalogo: uma leitura por TTL; falha mantem a ultima boa; indisponivel nao inventa', async () => {
  let clock = NOW
  let loads = 0
  let fail = false
  const cat = createAssetCatalog({ load: async () => { loads += 1; if (fail) throw new Error('fora'); return [row()] }, now: () => clock, ttlMs: 1000 })
  assert.equal((await cat.lookup(['trpl4'])).get('TRPL4').status, 'sem-registro-atual')
  await cat.lookup(['TRPL4'])
  assert.equal(loads, 1)
  clock += 2000
  fail = true
  assert.equal((await cat.lookup(['TRPL4'])).get('TRPL4').status, 'sem-registro-atual', 'mantem a ultima leitura boa')
  const empty = createAssetCatalog({ load: async () => { throw new Error('fora') }, now: () => clock })
  const info = (await empty.lookup(['ITUB4'])).get('ITUB4')
  assert.equal(info.status, 'indisponivel')
  assert.equal(registryInput(info), null)
})
