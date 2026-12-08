import test from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { consensusRows, createMarketDataStore, refreshAssetMap, isMarketDataEnabled, CVM_URLS } from '../server/marketDataStore.js'
import { createDailyEvaluation } from '../server/dailyEvaluation.js'

const NOW = '2026-12-08T23:30:00.000Z'

test('MARKET_DATA_ENABLED desligado por padrao', () => {
  assert.equal(isMarketDataEnabled({}), false)
  assert.equal(isMarketDataEnabled({ MARKET_DATA_ENABLED: '1' }), true)
})

test('consensusRows: so consenso do proprio pregao, com alvo e analistas validos', () => {
  const market = new Map([
    ['ITUB4', { analyst: { targetMean: 45, targetMin: 38, targetMax: NaN, analystsCount: 14, recommendationRaw: 'buy', distribution: { buy: 7, junk: 'x' } } }],
    ['OLDD3', { analyst: { targetMean: 10, analystsCount: 3, stale: true } }], // last-good de outro dia
    ['ZERO3', { analyst: { targetMean: 10, analystsCount: 0 } }],
    ['NANT3', { analyst: { targetMean: NaN, analystsCount: 5 } }],
    ['NADA3', {}],
  ])
  const rows = consensusRows(market, '2026-12-08', NOW)
  assert.deepEqual(rows.map((r) => r.ticker), ['ITUB4'])
  assert.equal(rows[0].target_high, null) // ausente fica nulo, nunca zero
  assert.deepEqual(rows[0].distribution, { buy: 7 })
  assert.equal(rows[0].fetched_at, NOW)
  assert.deepEqual(consensusRows(market, null, NOW), [])
})

test('store: consenso com ignore-duplicates, mapa com merge, lotes de 500', async () => {
  const calls = []
  const fetchImpl = async (url, opts) => { calls.push({ url, opts, n: JSON.parse(opts.body).length }); return { ok: true, status: 201, text: async () => '' } }
  const store = createMarketDataStore({ url: 'https://x.supabase.co/', serviceKey: 'k', fetchImpl })
  await store.insertConsensus([{ ticker: 'A' }])
  await store.upsertAssetMap(Array.from({ length: 1071 }, (_, i) => ({ ticker: `T${i}` })))
  assert.match(calls[0].url, /invest_track_consensus_snapshot\?on_conflict=ticker,session_key$/)
  assert.match(calls[0].opts.headers.Prefer, /resolution=ignore-duplicates/)
  assert.match(calls[1].url, /invest_track_asset_map\?on_conflict=ticker$/)
  assert.match(calls[1].opts.headers.Prefer, /resolution=merge-duplicates/)
  assert.deepEqual(calls.slice(1).map((c) => c.n), [500, 500, 71])
  const bad = createMarketDataStore({ url: 'https://x', serviceKey: 'k', fetchImpl: async () => ({ ok: false, status: 409, text: async () => 'conflito' }) })
  await assert.rejects(bad.insertConsensus([{}]), /409/)
  await assert.rejects(createMarketDataStore({}).insertConsensus([{}]), /nao configurado/)
})

function zipOf(name, text) {
  const nameBuf = Buffer.from(name); const raw = Buffer.from(text, 'latin1'); const comp = deflateRawSync(raw)
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(comp.length, 18); lh.writeUInt16LE(nameBuf.length, 26)
  const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(comp.length, 20); ch.writeUInt16LE(nameBuf.length, 28)
  const cd = Buffer.concat([ch, nameBuf]); const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(30 + nameBuf.length + comp.length, 16)
  return Buffer.concat([lh, nameBuf, comp, cd, end])
}
const FCA = 'CNPJ_Companhia;Data_Referencia;Versao;Nome_Empresarial;Valor_Mobiliario;Codigo_Negociacao;Data_Fim_Negociacao\n07.859.971/0001-30;2026-01-01;1;TAESA;Units;TAEE11;'
const FII = 'CNPJ_Fundo_Classe;Data_Referencia;Nome_Fundo_Classe;Codigo_ISIN\n97.521.225/0001-25;2025-12-01;MAXI;BRMXRFCTF013\n01.657.856/0001-05;2025-12-01;A;BRRTELCTF002\n43.862.625/0001-75;2025-12-01;B;BRRTELCTF002'

test('refreshAssetMap: arquivo do ano ausente usa o ano anterior; grava e resume', async () => {
  const files = {
    [CVM_URLS.fca(2027)]: zipOf('fca_cia_aberta_valor_mobiliario_2027.csv', FCA),
    [CVM_URLS.fii(2026)]: zipOf('inf_mensal_fii_geral_2026.csv', FII),
  }
  const fetchImpl = async (url) => (files[url]
    ? { ok: true, status: 200, arrayBuffer: async () => files[url] }
    : { ok: false, status: 404 })
  let saved = null
  const r = await refreshAssetMap({ store: { upsertAssetMap: async (rows) => { saved = rows } }, fetchImpl, now: () => Date.parse('2027-01-05T10:00:00Z') })
  assert.deepEqual(r, { rows: 3, fii: 2, ambiguous: 1 })
  assert.deepEqual(saved.map((x) => [x.ticker, x.asset_type, x.status]).sort(), [['MXRF11', 'fii', 'ativo'], ['RTEL11', 'fii', 'ambiguo'], ['TAEE11', 'unit', 'ativo']])
})

test('refreshAssetMap: erro HTTP da CVM nao grava nada', async () => {
  let wrote = false
  await assert.rejects(
    refreshAssetMap({ store: { upsertAssetMap: async () => { wrote = true } }, fetchImpl: async () => ({ ok: false, status: 503 }), now: () => Date.parse('2026-12-08T10:00:00Z') }),
    /HTTP 503/,
  )
  assert.equal(wrote, false)
})

test('avaliacao diaria: consenso gravado so na execucao final; falha nao derruba as decisoes', async () => {
  const market = new Map([['AAAA3', { analyst: { targetMean: 45, analystsCount: 8, targetMin: 35, targetMax: 55 } }]])
  const base = {
    listAccounts: async () => [{ userId: 'u', data: { portfolio: [], watchlist: [{ ticker: 'AAAA3' }], settings: {} } }],
    loadMarket: async () => market,
    store: { list: async () => ({ entries: [] }), insert: async () => ({}) },
    readStatus: async () => null,
    writeStatus: async () => {},
    now: () => Date.parse('2026-12-08T23:30:00Z'),
  }
  const got = []
  const run = createDailyEvaluation({ ...base, consensus: { insertConsensus: async (rows) => { got.push(...rows); return rows.length } } })
  assert.equal((await run({ final: false })).consensusRecorded, undefined)
  const s = await run({ final: true })
  assert.equal(s.consensusRecorded, 1)
  assert.deepEqual(got.map((r) => [r.ticker, r.session_key]), [['AAAA3', '2026-12-08']])

  const broken = createDailyEvaluation({ ...base, consensus: { insertConsensus: async () => { throw new Error('tabela inexistente') } } })
  const sb = await broken({ final: true })
  assert.equal(sb.lastStatus, 'ok')
  assert.match(sb.consensusError, /tabela inexistente/)
})

test('migration F2A: so cria objetos novos, sem tocar tabelas existentes', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261209_f2a_market_data.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '')
  assert.doesNotMatch(sql, /drop table|truncate\s+public|delete\s+from|alter table public\.invest_track_(users|cloud_data|decision_history)/i)
  for (const t of ['invest_track_asset_map', 'invest_track_consensus_snapshot']) {
    assert.match(sql, new RegExp(`alter table public\\.${t} force row level security`))
    assert.match(sql, new RegExp(`revoke all on table public\\.${t} from anon, authenticated`))
  }
})
