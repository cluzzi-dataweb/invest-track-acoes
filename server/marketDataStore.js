// F2A: dados de mercado compartilhados (nao sao dados de usuario) no Supabase.
// Tabelas: supabase/migrations/20261209_f2a_market_data.sql (so com autorizacao).
// Desligado por padrao: MARKET_DATA_ENABLED=1 depois da migration aplicada.
// - Consenso: um retrato por ticker e pregao, so na execucao final; registro imutavel.
//   Consenso "stale" (last-good de outro dia) nunca e gravado como se fosse do pregao.
// - Mapa de ativos: ticker -> CNPJ/tipo vindo da CVM; atualizado (upsert) pelo batch.
import { buildEquityMap, buildFiiMap, mergeAssetMaps, parseCvmCsv, readZipEntries } from './cvmAssetMap.js'

export function isMarketDataEnabled(env = process.env) {
  return String(env.MARKET_DATA_ENABLED ?? '').trim() === '1'
}

const finite = (v) => (Number.isFinite(v) ? v : null)

export function consensusRows(market, sessionKey, fetchedAtIso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(sessionKey || ''))) return []
  const rows = []
  for (const [ticker, entry] of market) {
    const a = entry?.analyst
    if (!a || a.stale || !(a.analystsCount > 0) || !Number.isFinite(a.targetMean) || a.targetMean <= 0) continue
    const dist = a.distribution && typeof a.distribution === 'object' ? a.distribution : {}
    rows.push({
      ticker,
      session_key: sessionKey,
      target_mean: a.targetMean,
      target_low: finite(a.targetMin),
      target_high: finite(a.targetMax),
      analysts: Math.round(a.analystsCount),
      recommendation: a.recommendationRaw ? String(a.recommendationRaw).slice(0, 30) : null,
      distribution: Object.fromEntries(Object.entries(dist).filter(([, v]) => Number.isFinite(Number(v))).slice(0, 10).map(([k, v]) => [String(k).slice(0, 20), Number(v)])),
      source: 'yahoo',
      fetched_at: fetchedAtIso,
    })
  }
  return rows
}

export function assetMapRows(map, fetchedAtIso) {
  const rows = []
  for (const v of map.values()) {
    rows.push({
      ticker: v.ticker,
      asset_type: v.kind || 'desconhecido',
      cnpj: v.cnpj || null,
      issuer_name: v.issuerName ? String(v.issuerName).slice(0, 200) : null,
      status: v.status,
      source: v.source,
      reference_date: v.referenceDate || null,
      fetched_at: fetchedAtIso,
    })
  }
  return rows
}

export function createMarketDataStore({ url, serviceKey, fetchImpl = fetch } = {}) {
  const base = String(url ?? '').replace(/\/$/, '')
  const configured = () => Boolean(base && serviceKey)
  const headers = (extra = {}) => ({ apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json', ...extra })
  async function post(table, conflict, resolution, rows) {
    if (!configured()) throw new Error('Banco em nuvem nao configurado.')
    for (let i = 0; i < rows.length; i += 500) {
      const response = await fetchImpl(`${base}/rest/v1/${table}?on_conflict=${conflict}`, {
        method: 'POST', headers: headers({ Prefer: `resolution=${resolution},return=minimal` }), body: JSON.stringify(rows.slice(i, i + 500)),
      })
      if (!response.ok) {
        const body = typeof response.text === 'function' ? await response.text() : ''
        throw new Error(`Falha em ${table}: ${response.status} ${String(body).slice(0, 160)}`)
      }
    }
    return rows.length
  }
  return {
    configured,
    insertConsensus: (rows) => post('invest_track_consensus_snapshot', 'ticker,session_key', 'ignore-duplicates', rows),
    upsertAssetMap: (rows) => post('invest_track_asset_map', 'ticker', 'merge-duplicates', rows),
  }
}

export const CVM_URLS = {
  fca: (year) => `https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_${year}.zip`,
  fii: (year) => `https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_${year}.zip`,
}

// Baixa ~2 MB (FCA + informe mensal FII), monta o mapa e grava. No inicio do ano, se o
// arquivo do ano ainda nao existir ou vier vazio, usa o do ano anterior.
export async function refreshAssetMap({ store, fetchImpl = fetch, now = () => Date.now(), timeoutMs = 20000 }) {
  const year = new Date(now()).getUTCFullYear()
  async function load(kind, pick, build) {
    for (const y of [year, year - 1]) {
      const response = await fetchImpl(CVM_URLS[kind](y), { signal: AbortSignal.timeout(timeoutMs) })
      if (response.status === 404) continue
      if (!response.ok) throw new Error(`CVM ${kind} ${y}: HTTP ${response.status}`)
      const files = readZipEntries(Buffer.from(await response.arrayBuffer()), pick)
      const csv = [...files.values()][0]
      const map = csv ? build(parseCvmCsv(csv)) : new Map()
      if (map.size) return map
    }
    throw new Error(`CVM ${kind}: arquivo sem dados`)
  }
  const equity = await load('fca', (n) => n.includes('valor_mobiliario'), buildEquityMap)
  const fii = await load('fii', (n) => n.includes('_geral_'), buildFiiMap)
  const rows = assetMapRows(mergeAssetMaps(equity, fii), new Date(now()).toISOString())
  await store.upsertAssetMap(rows)
  const count = (pred) => rows.filter(pred).length
  return { rows: rows.length, fii: count((r) => r.asset_type === 'fii'), ambiguous: count((r) => r.status === 'ambiguo') }
}
