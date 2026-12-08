// F2A: dados de mercado compartilhados (nao sao dados de usuario) no Supabase.
// Tabelas: supabase/migrations/20261209_f2a_market_data.sql (so com autorizacao).
// Desligado por padrao: MARKET_DATA_ENABLED=1 depois da migration aplicada.
// - Consenso: um retrato por ticker e pregao, coletado pela rotina diaria com os dados que
//   ela ja baixou. E a FOTO do consenso no dia da coleta (fetched_at), nao uma recomendacao
//   publicada naquele dia; o Yahoo nao informa a data de publicacao. Registro imutavel.
//   Consenso "stale" (last-good de outro dia) nunca e gravado como se fosse do pregao.
// - Cadastro de ativos: ticker -> CNPJ/tipo/situacao (CVM + eventos curados), semanal.
//   Protecoes: arquivo incompleto nao grava; data de referencia nunca regride (trigger);
//   linhas nunca sao apagadas pelo batch.
import { applyTickerEvents, buildCompanyStatus, buildEquityRegistry, buildFiiMap, mergeAssetMaps, parseCvmCsv, readZipEntries } from './cvmAssetMap.js'
import { TICKER_EVENTS } from './tickerEvents.js'
import { brtDateKey } from '../lib/b3Calendar.js'

export function isMarketDataEnabled(env = process.env) {
  return String(env.MARKET_DATA_ENABLED ?? '').trim() === '1'
}

const finite = (v) => (Number.isFinite(v) ? v : null)
const positive = (v) => (Number.isFinite(v) && v > 0 ? v : null)
const CONSENSUS_TICKER = /^[A-Z0-9]{1,16}$/

// Linha valida pelas mesmas regras da tabela (um registro ruim nao derruba o lote).
// fetched_at = momento REAL da busca (o dado pode vir do cache da API). So vale como retrato
// do pregao se foi coletado no proprio dia (BRT); senao fica para a recuperacao.
export function consensusRows(market, sessionKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(sessionKey || ''))) return []
  const rows = []
  for (const [ticker, entry] of market) {
    const a = entry?.analyst
    if (!CONSENSUS_TICKER.test(String(ticker))) continue
    if (!a || a.stale || !positive(a.targetMean)) continue
    const fetchedMs = Date.parse(String(entry.analystFetchedAt || ''))
    if (!Number.isFinite(fetchedMs) || brtDateKey(fetchedMs) !== sessionKey) continue
    const analysts = Math.round(Number(a.analystsCount))
    if (!(analysts >= 1 && analysts <= 200)) continue
    const dist = a.distribution && typeof a.distribution === 'object' ? a.distribution : {}
    rows.push({
      ticker,
      session_key: sessionKey,
      target_mean: a.targetMean,
      target_low: positive(a.targetMin),
      target_high: positive(a.targetMax),
      analysts,
      recommendation: a.recommendationRaw ? String(a.recommendationRaw).slice(0, 30) : null,
      distribution: Object.fromEntries(Object.entries(dist).filter(([, v]) => Number.isFinite(Number(v))).slice(0, 10).map(([k, v]) => [String(k).slice(0, 20), Number(v)])),
      source: 'yahoo',
      fetched_at: new Date(fetchedMs).toISOString(),
    })
  }
  return rows
}

// Tickers sem retrato valido do pregao que valem nova tentativa: falha de busca, dado de
// cache antigo ou de outro dia. Sem cobertura de analistas (resposta valida, vazia) nao repete.
export function consensusGaps(market, sessionKey, recorded) {
  const ok = new Set(consensusRows(market, sessionKey).map((r) => r.ticker))
  const gaps = []
  for (const [ticker, entry] of market) {
    if (ok.has(ticker) || recorded.has(ticker) || !CONSENSUS_TICKER.test(String(ticker))) continue
    if (entry?.analystNoCoverage) continue
    gaps.push(ticker)
  }
  return gaps
}

export function assetMapRows(map, fetchedAtIso) {
  const rows = []
  for (const v of map.values()) {
    rows.push({
      ticker: v.ticker,
      asset_type: v.kind || 'desconhecido',
      cnpj: v.status === 'ambiguo' ? null : (v.cnpj || null),
      issuer_name: v.issuerName ? String(v.issuerName).slice(0, 200) : null,
      status: v.status,
      successors: Array.isArray(v.successors) ? v.successors.slice(0, 5) : [],
      note: v.note ? String(v.note).slice(0, 500) : null,
      source: v.source,
      reference_date: v.referenceDate || null,
      source_version: Number.isInteger(v.sourceVersion) && v.sourceVersion > 0 ? v.sourceVersion : null,
      published_at: v.publishedAt || null,
      fetched_at: fetchedAtIso,
    })
  }
  return rows
}

export function createMarketDataStore({ url, serviceKey, fetchImpl = fetch, timeoutMs = 10000, now = () => Date.now() } = {}) {
  const base = String(url ?? '').replace(/\/$/, '')
  const configured = () => Boolean(base && serviceKey)
  const headers = (extra = {}) => ({ apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json', ...extra })
  async function send(table, conflict, resolution, rows, ms = timeoutMs) {
    const response = await fetchImpl(`${base}/rest/v1/${table}?on_conflict=${conflict}`, {
      method: 'POST', headers: headers({ Prefer: `resolution=${resolution},return=minimal` }), body: JSON.stringify(rows),
      signal: AbortSignal.timeout(Math.max(1000, ms)),
    })
    if (!response.ok) {
      const body = typeof response.text === 'function' ? await response.text() : ''
      throw new Error(`Falha em ${table}: ${response.status} ${String(body).slice(0, 160)}`)
    }
  }
  async function post(table, conflict, resolution, rows) {
    if (!configured()) throw new Error('Banco em nuvem nao configurado.')
    for (let i = 0; i < rows.length; i += 500) await send(table, conflict, resolution, rows.slice(i, i + 500))
    return rows.length
  }
  return {
    configured,
    // Lote primeiro; se o banco recusar, grava um a um para isolar o registro com problema.
    // Com prazo (deadlineMs): o que nao couber no tempo fica em "failed" e e regravado depois.
    async insertConsensus(rows, { deadlineMs = Infinity } = {}) {
      if (!configured()) throw new Error('Banco em nuvem nao configurado.')
      if (!rows.length) return { sent: 0, failed: [] }
      const left = () => Math.min(timeoutMs, deadlineMs - now())
      try {
        await send('invest_track_consensus_snapshot', 'ticker,session_key', 'ignore-duplicates', rows, left())
        return { sent: rows.length, failed: [] }
      } catch (batchError) {
        const failed = []
        for (const r of rows) {
          if (left() < 1000) { failed.push(r.ticker); continue }
          try { await send('invest_track_consensus_snapshot', 'ticker,session_key', 'ignore-duplicates', [r], left()) } catch { failed.push(r.ticker) }
        }
        if (failed.length === rows.length) throw batchError
        return { sent: rows.length - failed.length, failed }
      }
    },
    // UMA requisicao = uma transacao no PostgREST: ou o cadastro inteiro e atualizado, ou nada
    // (falha no meio nunca deixa o cadastro parcialmente atualizado). ~1.300 linhas, ~400 KB.
    async upsertAssetMap(rows) {
      if (!configured()) throw new Error('Banco em nuvem nao configurado.')
      if (rows.length > 20000) throw new Error('cadastro grande demais para uma unica transacao')
      await send('invest_track_asset_map', 'ticker', 'merge-duplicates', rows, 25000)
      return rows.length
    },
    async countAssetMap() {
      if (!configured()) return null
      const response = await fetchImpl(`${base}/rest/v1/invest_track_asset_map?select=ticker&status=eq.ativo&limit=1`, { method: 'HEAD', headers: headers({ Prefer: 'count=exact' }) })
      if (!response.ok) throw new Error(`Falha ao contar o cadastro: ${response.status}`)
      const total = Number(String(response.headers?.get?.('content-range') ?? '').split('/')[1])
      return Number.isFinite(total) ? total : null
    },
    // Cadastro inteiro (~1.100 linhas, ~200 KB): uma leitura, cacheada por quem chama.
    async listAssetMap() {
      if (!configured()) return []
      const out = []
      for (let offset = 0; offset < 20000; offset += 1000) {
        const response = await fetchImpl(`${base}/rest/v1/invest_track_asset_map?select=ticker,asset_type,cnpj,issuer_name,status,successors,note,source,reference_date,published_at,fetched_at&order=ticker&limit=1000&offset=${offset}`, { headers: headers() })
        if (!response.ok) throw new Error(`Falha ao ler o cadastro: ${response.status}`)
        const page = JSON.parse((await response.text()) || '[]')
        out.push(...page)
        if (page.length < 1000) break
      }
      return out
    },
    // Retratos de consenso de um ticker (mais recentes primeiro).
    async listConsensus(ticker, { limit = 120 } = {}) {
      if (!configured()) return []
      const t = String(ticker || '').toUpperCase()
      if (!CONSENSUS_TICKER.test(t)) return []
      const response = await fetchImpl(`${base}/rest/v1/invest_track_consensus_snapshot?ticker=eq.${t}&select=session_key,target_mean,target_low,target_high,analysts,recommendation,fetched_at&order=session_key.desc&limit=${Math.min(400, Math.max(1, Number(limit) || 120))}`, { headers: headers() })
      if (!response.ok) throw new Error(`Falha ao ler o consenso: ${response.status}`)
      return JSON.parse((await response.text()) || '[]')
    },
  }
}

export const CVM_URLS = {
  fca: (year) => `https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_${year}.zip`,
  fii: (year) => `https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_${year}.zip`,
  cad: () => 'https://dados.cvm.gov.br/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv',
}
// Minimos de sanidade (dez/2026: ~450 acoes/units ativas e ~600 FIIs).
export const ASSET_MAP_MINIMUMS = { equityActive: 300, fiiActive: 300, companies: 500, keepRatio: 0.8 }

// FCA de 5 anos: trocas de codigo antigas (ex.: TRPL4 -> ISAE4, ultimo FCA com TRPL4 em 2023).
export const FCA_YEARS = 5

// Baixa ~5,5 MB (FCA de 5 anos, informe FII do ano atual e anterior, cadastro), monta e grava.
// Nada e gravado se algum arquivo faltar, vier truncado ou encolher demais.
export async function refreshAssetMap({ store, fetchImpl = fetch, now = () => Date.now(), timeoutMs = 20000, events = TICKER_EVENTS, minimums = ASSET_MAP_MINIMUMS }) {
  const year = new Date(now()).getUTCFullYear()
  const get = async (url, optional = false) => {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) })
    if (optional && response.status === 404) return null
    if (!response.ok) throw new Error(`CVM ${url.split('/').pop()}: HTTP ${response.status}`)
    return Buffer.from(await response.arrayBuffer())
  }
  const csvFromZip = (buf, pick) => (buf ? [...readZipEntries(buf, pick).values()][0] || null : null)
  // Ano atual pode nao existir em janeiro (404): segue so com o anterior.
  const [fcaCur, fcaPrev, fiiCur, fiiPrev, cad, ...fcaOlder] = await Promise.all([
    get(CVM_URLS.fca(year), true), get(CVM_URLS.fca(year - 1)),
    get(CVM_URLS.fii(year), true), get(CVM_URLS.fii(year - 1)),
    get(CVM_URLS.cad()),
    ...Array.from({ length: FCA_YEARS - 2 }, (_, i) => get(CVM_URLS.fca(year - 2 - i), true)),
  ])
  const pickFca = (n) => n.includes('valor_mobiliario')
  const pickFii = (n) => n.includes('_geral_')
  const companies = buildCompanyStatus(parseCvmCsv(cad))
  const equity = buildEquityRegistry({
    current: parseCvmCsv(csvFromZip(fcaCur, pickFca)),
    previous: [fcaPrev, ...fcaOlder].map((buf) => parseCvmCsv(csvFromZip(buf, pickFca))),
    companies,
  })
  const fii = buildFiiMap([...parseCvmCsv(csvFromZip(fiiPrev, pickFii)), ...parseCvmCsv(csvFromZip(fiiCur, pickFii))])
  const map = applyTickerEvents(mergeAssetMaps(equity, fii), events)
  const rows = assetMapRows(map, new Date(now()).toISOString())
  const count = (pred) => rows.filter(pred).length
  const equityActive = count((r) => r.status === 'ativo' && r.asset_type !== 'fii')
  const fiiActive = count((r) => r.status === 'ativo' && r.asset_type === 'fii')
  const min = minimums
  if (companies.size < min.companies || equityActive < min.equityActive || fiiActive < min.fiiActive) {
    throw new Error(`arquivos da CVM incompletos (empresas ${companies.size}, acoes ${equityActive}, FIIs ${fiiActive}): nada gravado`)
  }
  const stored = typeof store.countAssetMap === 'function' ? await store.countAssetMap() : null
  if (Number.isFinite(stored) && stored > 0 && equityActive + fiiActive < stored * min.keepRatio) {
    throw new Error(`cadastro encolheria de ${stored} para ${equityActive + fiiActive} ativos: nada gravado`)
  }
  await store.upsertAssetMap(rows)
  return {
    rows: rows.length, equityActive, fiiActive,
    ambiguous: count((r) => r.status === 'ambiguo'),
    inactive: count((r) => r.status === 'encerrado' || r.status === 'sem-registro-atual'),
    currentYearFiles: { fca: Boolean(fcaCur), fii: Boolean(fiiCur) },
  }
}
