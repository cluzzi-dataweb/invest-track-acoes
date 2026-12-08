// F2A: le o cadastro de ativos (invest_track_asset_map) uma vez e responde por ticker.
// Usado pela busca, pela rota /api/assets/info (app) e pela rotina diaria: o mesmo dado
// chega ao motor nos dois lados (regra de nao contradicao).
// Ausencia nao e evidencia: ticker fora do cadastro ou cadastro desatualizado/indisponivel
// nunca muda decisao; so "encerrado"/"sem-registro-atual" com cadastro em dia.
import { classifyAssetType } from './assetType.js'

export const CATALOG_STALE_DAYS = 21 // tres atualizacoes semanais perdidas
const INACTIVE = new Set(['encerrado', 'sem-registro-atual'])

export function assetInfo(ticker, row, { quoteType = null, nowMs = Date.now() } = {}) {
  const t = String(ticker || '').trim().toUpperCase()
  if (!row) {
    const c = classifyAssetType({ ticker: t, quoteType })
    return { ticker: t, status: 'nao-mapeado', type: c.type, confidence: c.confidence, successors: [], note: null, source: null, referenceDate: null, publishedAt: null, fetchedAt: null, stale: false, evidence: c.evidence }
  }
  const fetchedMs = Date.parse(row.fetched_at || '')
  const stale = !Number.isFinite(fetchedMs) || nowMs - fetchedMs > CATALOG_STALE_DAYS * 86400000
  const cvm = { kind: row.asset_type === 'desconhecido' ? null : row.asset_type, status: row.status, source: row.source, referenceDate: row.reference_date }
  const c = classifyAssetType({ ticker: t, cvm, quoteType })
  return {
    ticker: t,
    status: row.status,
    type: c.type,
    confidence: c.confidence,
    successors: Array.isArray(row.successors) ? row.successors : [],
    note: row.note || null,
    source: row.source,
    referenceDate: row.reference_date || null,
    publishedAt: row.published_at || null,
    fetchedAt: row.fetched_at || null,
    stale,
    evidence: c.evidence,
  }
}

// Entrada do motor: so o necessario e so quando ha evidencia valida.
export function registryInput(info) {
  if (!info || info.stale || !INACTIVE.has(info.status)) return null
  return { status: info.status, successors: info.successors || [], note: info.note || null, referenceDate: info.referenceDate || null }
}

export function createAssetCatalog({ load, ttlMs = 6 * 3600000, now = () => Date.now(), log = () => {} }) {
  let cache = { at: 0, map: null, error: null }
  let pending = null
  async function ensure() {
    if (cache.map && now() - cache.at < ttlMs) return cache.map
    if (!pending) {
      pending = (async () => {
        try {
          const rows = await load()
          cache = { at: now(), map: new Map((rows || []).map((r) => [String(r.ticker).toUpperCase(), r])), error: null }
        } catch (error) {
          log(error)
          // Mantem a ultima leitura boa; tenta de novo em 5 min.
          cache = { at: now() - ttlMs + 300000, map: cache.map, error: String(error?.message || error) }
        } finally {
          pending = null
        }
      })()
    }
    await pending
    return cache.map
  }
  return {
    async lookup(tickers, quoteTypes = {}) {
      const map = await ensure()
      const out = new Map()
      for (const raw of tickers) {
        const t = String(raw || '').trim().toUpperCase()
        if (!t) continue
        out.set(t, map ? assetInfo(t, map.get(t), { quoteType: quoteTypes[t], nowMs: now() }) : { ...assetInfo(t, null, { quoteType: quoteTypes[t] }), status: 'indisponivel' })
      }
      return out
    },
    available: () => Boolean(cache.map && cache.map.size),
  }
}

// Busca do Yahoo -> resultado do app. Tipo por evidencia (nunca ETF/fundo = FII no chute).
export function searchResult(item, info) {
  return {
    ticker: info.ticker,
    name: item.longname ?? item.shortname ?? info.ticker,
    type: info.type,
    typeConfidence: info.confidence,
    status: info.status,
    successors: info.successors,
    sector: '-',
    exchange: 'B3',
  }
}
