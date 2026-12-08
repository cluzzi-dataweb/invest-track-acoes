import test from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { consensusRows, createMarketDataStore, refreshAssetMap, isMarketDataEnabled, CVM_URLS, assetMapRows } from '../server/marketDataStore.js'
import { createDailyEvaluation } from '../server/dailyEvaluation.js'

const NOW = '2026-12-08T23:30:00.000Z'

test('MARKET_DATA_ENABLED desligado por padrao', () => {
  assert.equal(isMarketDataEnabled({}), false)
  assert.equal(isMarketDataEnabled({ MARKET_DATA_ENABLED: '1' }), true)
})

test('consensusRows: valida cada registro pelas regras da tabela; ausente fica nulo, nunca zero', () => {
  const market = new Map([
    ['ITUB4', { analyst: { targetMean: 45, targetMin: 38, targetMax: NaN, analystsCount: 14, recommendationRaw: 'buy', distribution: { buy: 7, junk: 'x' } } }],
    ['OLDD3', { analyst: { targetMean: 10, analystsCount: 3, stale: true } }], // last-good de outro dia
    ['ZERO3', { analyst: { targetMean: 10, analystsCount: 0 } }],
    ['NANT3', { analyst: { targetMean: NaN, analystsCount: 5 } }],
    ['NEGA3', { analyst: { targetMean: 12, targetMin: -1, analystsCount: 5 } }],
    ['MUIT3', { analyst: { targetMean: 12, analystsCount: 900 } }],
    ['bad ticker', { analyst: { targetMean: 12, analystsCount: 5 } }],
    ['NADA3', {}],
  ])
  const rows = consensusRows(market, '2026-12-08', NOW)
  assert.deepEqual(rows.map((r) => r.ticker), ['ITUB4', 'NEGA3'])
  assert.equal(rows[0].target_high, null)
  assert.equal(rows[1].target_low, null)
  assert.deepEqual(rows[0].distribution, { buy: 7 })
  assert.equal(rows[0].fetched_at, NOW)
  assert.deepEqual(consensusRows(market, null, NOW), [])
  assert.deepEqual(consensusRows(market, '2026-12-08', 'ontem'), [])
})

test('store: consenso com ignore-duplicates, cadastro com merge em lotes de 500', async () => {
  const calls = []
  const fetchImpl = async (url, opts) => { calls.push({ url, opts, n: JSON.parse(opts.body).length }); return { ok: true, status: 201, text: async () => '' } }
  const store = createMarketDataStore({ url: 'https://x.supabase.co/', serviceKey: 'k', fetchImpl })
  assert.deepEqual(await store.insertConsensus([{ ticker: 'A' }]), { sent: 1, failed: [] })
  await store.upsertAssetMap(Array.from({ length: 1071 }, (_, i) => ({ ticker: `T${i}` })))
  assert.match(calls[0].url, /invest_track_consensus_snapshot\?on_conflict=ticker,session_key$/)
  assert.match(calls[0].opts.headers.Prefer, /resolution=ignore-duplicates/)
  assert.match(calls[1].url, /invest_track_asset_map\?on_conflict=ticker$/)
  assert.match(calls[1].opts.headers.Prefer, /resolution=merge-duplicates/)
  assert.deepEqual(calls.slice(1).map((c) => c.n), [500, 500, 71])
  await assert.rejects(createMarketDataStore({}).insertConsensus([{}]), /nao configurado/)
})

test('consenso: um registro recusado pelo banco nao impede os demais', async () => {
  const fetchImpl = async (_url, opts) => {
    const rows = JSON.parse(opts.body)
    const bad = rows.some((r) => r.ticker === 'RUIM3')
    return bad ? { ok: false, status: 400, text: async () => 'check violation' } : { ok: true, status: 201, text: async () => '' }
  }
  const store = createMarketDataStore({ url: 'https://x', serviceKey: 'k', fetchImpl })
  assert.deepEqual(await store.insertConsensus([{ ticker: 'BOM3' }, { ticker: 'RUIM3' }, { ticker: 'OK4' }]), { sent: 2, failed: ['RUIM3'] })
  await assert.rejects(store.insertConsensus([{ ticker: 'RUIM3' }]), /400/)
})

function zipOf(name, text) {
  const nameBuf = Buffer.from(name); const raw = Buffer.from(text, 'latin1'); const comp = deflateRawSync(raw)
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(comp.length, 18); lh.writeUInt16LE(nameBuf.length, 26)
  const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(comp.length, 20); ch.writeUInt16LE(nameBuf.length, 28)
  const cd = Buffer.concat([ch, nameBuf]); const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(30 + nameBuf.length + comp.length, 16)
  return Buffer.concat([lh, nameBuf, comp, cd, end])
}
const FCA_H = 'CNPJ_Companhia;Data_Referencia;Versao;Nome_Empresarial;Valor_Mobiliario;Codigo_Negociacao;Data_Fim_Negociacao'
const FCA_PREV = `${FCA_H}\n07.859.971/0001-30;2025-01-01;1;TAESA;Units;TAEE11;\n02.998.611/0001-04;2025-01-01;1;CTEEP;Ações Preferenciais;TRPL4;\n32.785.497/0001-97;2025-01-01;1;NATURA HOLDING;Ações Ordinárias;NTCO3;\n11.111.111/0001-11;2025-01-01;1;ATRASADA;Ações Ordinárias;ATRS3;`
const FCA_CUR = `${FCA_H}\n07.859.971/0001-30;2026-01-01;1;TAESA;Units;TAEE11;\n02.998.611/0001-04;2026-01-01;1;ISA ENERGIA;Ações Preferenciais;ISAE4;\n02.998.611/0001-04;2026-01-01;1;ISA ENERGIA;Ações Ordinárias;ISAE3;`
const CAD = 'CNPJ_CIA;DENOM_SOCIAL;DT_CANCEL;MOTIVO_CANCEL;SIT\n07.859.971/0001-30;TAESA;;;ATIVO\n02.998.611/0001-04;ISA;;;ATIVO\n32.785.497/0001-97;NATURA HOLDING;2025-07-01;ELISÃO POR INCORPORAÇÃO;CANCELADA\n11.111.111/0001-11;ATRASADA;;;ATIVO'
const FII_H = 'CNPJ_Fundo_Classe;Data_Referencia;Data_Entrega;Nome_Fundo_Classe;Codigo_ISIN'
const FII_PREV = `${FII_H}\n97.521.225/0001-25;2025-12-01;2026-01-20;MAXI;BRMXRFCTF013\n11.026.627/0001-38;2025-05-01;2025-06-20;PARADO;BRPARDCTF001`
const FII_CUR = `${FII_H}\n97.521.225/0001-25;2026-10-01;2026-11-14;MAXI;BRMXRFCTF013\n01.657.856/0001-05;2026-10-01;2026-11-10;A;BRRTELCTF002\n43.862.625/0001-75;2026-10-01;2026-11-11;B;BRRTELCTF002`
const SMALL = { equityActive: 1, fiiActive: 1, companies: 1, keepRatio: 0.8 }

function cvmFetch(year, { skipCurrent = false } = {}) {
  const files = {
    [CVM_URLS.fca(year - 1)]: zipOf(`fca_cia_aberta_valor_mobiliario_${year - 1}.csv`, FCA_PREV),
    [CVM_URLS.fii(year - 1)]: zipOf(`inf_mensal_fii_geral_${year - 1}.csv`, FII_PREV),
    [CVM_URLS.cad()]: Buffer.from(CAD, 'latin1'),
  }
  if (!skipCurrent) {
    files[CVM_URLS.fca(year)] = zipOf(`fca_cia_aberta_valor_mobiliario_${year}.csv`, FCA_CUR)
    files[CVM_URLS.fii(year)] = zipOf(`inf_mensal_fii_geral_${year}.csv`, FII_CUR)
  }
  return async (url) => (files[url] ? { ok: true, status: 200, arrayBuffer: async () => files[url] } : { ok: false, status: 404 })
}

test('refreshAssetMap: troca de codigo, incorporacao, FII parado, ambiguo, FCA atrasado e evento curado', async () => {
  let saved = null
  const events = [{ ticker: 'NTCO3', kind: 'acao', date: '2025-07-01', successors: ['NATU3'], note: 'Incorporada.', sourceUrl: 'https://exemplo/ri' }]
  const r = await refreshAssetMap({ store: { upsertAssetMap: async (rows) => { saved = rows } }, fetchImpl: cvmFetch(2026), now: () => Date.parse(NOW), events, minimums: SMALL })
  const by = Object.fromEntries(saved.map((x) => [x.ticker, x]))
  assert.deepEqual([by.TRPL4.status, by.TRPL4.successors], ['sem-registro-atual', ['ISAE4']], 'mesmo CNPJ, mesma classe')
  assert.equal(by.NTCO3.status, 'encerrado')
  assert.deepEqual(by.NTCO3.successors, ['NATU3'])
  assert.match(by.NTCO3.note, /cancelado em 2025-07-01 \(ELISÃO POR INCORPORAÇÃO\).*Fonte: https:\/\/exemplo\/ri/)
  assert.deepEqual([by.ATRS3.status, by.ATRS3.reference_date], ['ativo', '2025-01-01'], 'FCA do ano ainda nao entregue: mantem a situacao anterior')
  assert.equal(by.PARD11.status, 'sem-registro-atual')
  assert.deepEqual([by.RTEL11.status, by.RTEL11.cnpj], ['ambiguo', null])
  assert.deepEqual([by.MXRF11.reference_date, by.MXRF11.published_at, by.MXRF11.fetched_at], ['2026-10-01', '2026-11-14', NOW], 'referencia, entrega e coleta separadas')
  assert.equal(r.inactive, 3)
})

test('refreshAssetMap: arquivo do ano ausente (janeiro) segue com o anterior', async () => {
  let saved = null
  await refreshAssetMap({ store: { upsertAssetMap: async (rows) => { saved = rows } }, fetchImpl: cvmFetch(2027, { skipCurrent: true }), now: () => Date.parse('2027-01-05T10:00:00Z'), events: [], minimums: SMALL })
  assert.ok(saved.find((x) => x.ticker === 'MXRF11'))
})

test('refreshAssetMap: arquivo incompleto, cadastro encolhendo ou erro HTTP nao gravam nada', async () => {
  let wrote = false
  const store = { upsertAssetMap: async () => { wrote = true }, countAssetMap: async () => 100 }
  await assert.rejects(refreshAssetMap({ store, fetchImpl: cvmFetch(2026), now: () => Date.parse(NOW), events: [] }), /incompletos/)
  await assert.rejects(refreshAssetMap({ store, fetchImpl: cvmFetch(2026), now: () => Date.parse(NOW), events: [], minimums: SMALL }), /encolheria de 100/)
  await assert.rejects(refreshAssetMap({ store, fetchImpl: async () => ({ ok: false, status: 503 }), now: () => Date.parse(NOW) }), /HTTP 503/)
  assert.equal(wrote, false)
})

test('assetMapRows: ambiguo nunca leva CNPJ', () => {
  const rows = assetMapRows(new Map([['X1AA11', { ticker: 'X1AA11', cnpj: '1', kind: 'fii', status: 'ambiguo', source: 'cvm-fii-mensal' }]]), NOW)
  assert.equal(rows[0].cnpj, null)
})

test('avaliacao diaria: consenso gravado nas execucoes com dados baixados; falha nao derruba as decisoes', async () => {
  const market = new Map([['AAAA3', { analyst: { targetMean: 45, analystsCount: 8, targetMin: 35, targetMax: 55 } }]])
  let saved = null
  const base = {
    listAccounts: async () => [{ userId: 'u', email: 'u@exemplo.com.br', data: { portfolio: [], watchlist: [{ ticker: 'AAAA3' }], settings: {} } }],
    loadMarket: async () => market,
    store: { list: async () => ({ entries: [] }), insert: async (_u, e) => ({ inserted: e.length, duplicates: 0 }) },
    readStatus: async () => saved,
    writeStatus: async (s) => { saved = JSON.parse(JSON.stringify(s)) },
    now: () => Date.parse('2026-12-08T23:30:00Z'),
  }
  const got = []
  const run = createDailyEvaluation({ ...base, consensus: { insertConsensus: async (rows) => { got.push(...rows); return { sent: rows.length, failed: [] } } } })
  const s = await run({ final: true })
  assert.equal(s.consensusRecorded, 1)
  assert.deepEqual(got.map((r) => [r.ticker, r.session_key]), [['AAAA3', '2026-12-08']])
  saved = null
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
