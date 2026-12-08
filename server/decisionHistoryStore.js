// Historico de decisoes no Supabase (tabela propria, independente do jsonb de dados).
// Compartilhado por server/index.js (dev) e api/index.js (Vercel).
//
// Seguranca:
// - O user_id vem SEMPRE do token verificado pelo backend; qualquer user_id no corpo
//   da requisicao e ignorado. Toda leitura filtra por esse user_id.
// - A tabela tem RLS ligado e nenhuma policy (supabase/migrations/...): so o backend,
//   com a service role, acessa. O navegador nunca fala direto com a tabela.
// - Insercao idempotente (ignore-duplicates em user_id + entry_id): registros sao
//   imutaveis; reenviar o mesmo historico nao duplica nem sobrescreve.
// - Desligado por padrao: so funciona com DECISION_HISTORY_ENABLED=1 e a migration aplicada.

const DECISIONS = new Set(['COMPRAR', 'MANTER', 'AGUARDAR', 'REDUZIR', 'VENDER', 'DADOS INSUFICIENTES'])
const CONTEXTS = new Set(['position', 'watch'])
const KINDS = new Set(['change', 'periodic'])
const BASES = new Set(['close', 'intraday', 'unavailable'])

export const DECISION_HISTORY_LIMITS = {
  maxEntriesPerRequest: 200,
  maxSnapshotBytes: 4096,
  maxTextLength: 500,
  maxListLimit: 1000,
}

import { DEV_TOKEN_SECRET, isAuthSecretConfigured } from './authSecret.js'

export { DEV_TOKEN_SECRET, isAuthSecretConfigured }

// Liga so com a flag E um segredo de token proprio (nunca com o segredo padrao).
export function isDecisionHistoryEnabled(env = process.env) {
  return String(env.DECISION_HISTORY_ENABLED ?? '').trim() === '1' && isAuthSecretConfigured(env)
}

function text(value, max = DECISION_HISTORY_LIMITS.maxTextLength) {
  return String(value ?? '').slice(0, max)
}

function validIso(value) {
  const t = Date.parse(String(value ?? ''))
  return Number.isFinite(t) ? new Date(t).toISOString() : null
}

// Converte entradas do cliente em linhas da tabela para o usuario autenticado.
export function toRows(userId, entries) {
  const uid = String(userId ?? '').trim()
  if (!uid) throw new Error('Usuario nao autenticado.')
  const list = Array.isArray(entries) ? entries.slice(0, DECISION_HISTORY_LIMITS.maxEntriesPerRequest) : []
  const rows = []
  for (const e of list) {
    if (!e || typeof e !== 'object') continue
    const ticker = text(e.ticker, 16).toUpperCase().replace(/[^A-Z0-9]/g, '')
    const decidedAt = validIso(e.at)
    if (!ticker || !decidedAt || !DECISIONS.has(e.decision) || !CONTEXTS.has(e.context)) continue
    const snapshot = e.snapshot && typeof e.snapshot === 'object' ? e.snapshot : {}
    if (JSON.stringify(snapshot).length > DECISION_HISTORY_LIMITS.maxSnapshotBytes) continue
    rows.push({
      user_id: uid, // nunca e.user_id
      entry_id: text(e.id, 160),
      kind: KINDS.has(e.kind) ? e.kind : 'change',
      event_key: e.eventKey ? text(e.eventKey, 80) : null,
      session_key: /^\d{4}-\d{2}-\d{2}$/.test(String(e.sessionKey ?? '')) ? e.sessionKey : null,
      price_basis: BASES.has(e.priceBasis) ? e.priceBasis : null,
      params_id: e.paramsId ? text(e.paramsId, 40) : null,
      ticker,
      decided_at: decidedAt,
      context: e.context,
      engine_version: text(e.engineVersion, 20),
      rule_id: text(e.ruleId, 60),
      decision: e.decision,
      previous_decision: DECISIONS.has(e.previousDecision) ? e.previousDecision : null,
      headline: text(e.headline),
      change_reason: text(e.changeReason),
      snapshot,
      outcome: {},
    })
  }
  return rows.filter((r) => r.entry_id && r.rule_id && r.engine_version)
}

const CURSOR_SEP = '~'

// Cursor 'ISO~entry_id' (ou so ISO, formato antigo).
export function parseCursor(value) {
  const raw = String(value ?? '')
  if (!raw) return null
  const i = raw.indexOf(CURSOR_SEP)
  const at = validIso(i >= 0 ? raw.slice(0, i) : raw)
  if (!at) return null
  const id = i >= 0 ? raw.slice(i + 1, i + 161) : ''
  return { at, id: id || null }
}

// Valor entre aspas para filtros or=() do PostgREST (virgula, ponto, dois-pontos e parenteses).
function quoteValue(v) {
  return `"${String(v).replace(/[\\"]/g, (c) => `\\${c}`)}"`
}

export function fromRow(row) {
  return {
    id: row.entry_id,
    kind: row.kind || 'change',
    eventKey: row.event_key ?? null,
    sessionKey: row.session_key ?? null,
    priceBasis: row.price_basis ?? null,
    paramsId: row.params_id ?? null,
    ticker: row.ticker,
    at: row.decided_at,
    context: row.context,
    engineVersion: row.engine_version,
    ruleId: row.rule_id,
    decision: row.decision,
    previousDecision: row.previous_decision,
    headline: row.headline,
    changeReason: row.change_reason,
    snapshot: row.snapshot || {},
    outcome: row.outcome || {},
  }
}

export function createDecisionHistoryStore({ url, serviceKey, table = 'invest_track_decision_history', fetchImpl = fetch } = {}) {
  const base = String(url ?? '').replace(/\/$/, '')
  const headers = (extra = {}) => ({
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    ...extra,
  })
  const configured = () => Boolean(base && serviceKey)

  async function request(path, options) {
    const response = await fetchImpl(`${base}/rest/v1/${table}${path}`, options)
    if (!response.ok) {
      const body = typeof response.text === 'function' ? await response.text() : ''
      throw new Error(`Falha no historico de decisoes: ${response.status} ${String(body).slice(0, 160)}`)
    }
    // return=minimal: o PostgREST responde 201 SEM corpo. Ler texto e so entao interpretar
    // (json() em corpo vazio lancava erro e a gravacao bem-sucedida virava 503).
    if (response.status === 204) return null
    const raw = typeof response.text === 'function' ? await response.text() : JSON.stringify(await response.json())
    return raw ? JSON.parse(raw) : null
  }

  return {
    configured,
    async insert(userId, entries) {
      if (!configured()) throw new Error('Banco em nuvem nao configurado.')
      const rows = toRows(userId, entries)
      if (!rows.length) return { accepted: [], inserted: 0, insertedIds: [], duplicates: 0 }
      // return=representation + select=entry_id: o banco devolve SO as linhas realmente
      // inseridas (ignore-duplicates omite as que ja existiam). Aceito = inserido + ja existente.
      const created = await request('?on_conflict=user_id,entry_id&select=entry_id', {
        method: 'POST',
        headers: headers({ Prefer: 'resolution=ignore-duplicates,return=representation' }),
        body: JSON.stringify(rows),
      })
      const insertedIds = (Array.isArray(created) ? created : []).map((r) => r.entry_id)
      return { accepted: rows.map((r) => r.entry_id), inserted: insertedIds.length, insertedIds, duplicates: rows.length - insertedIds.length }
    },
    // Total de registros de todas as contas (monitoramento de crescimento). Sem ler dados.
    async count() {
      if (!configured()) return null
      const response = await fetchImpl(`${base}/rest/v1/${table}?select=entry_id&limit=1`, { method: 'HEAD', headers: headers({ Prefer: 'count=exact' }) })
      if (!response.ok) return null
      const range = String(response.headers?.get?.('content-range') ?? '')
      const total = Number(range.split('/')[1])
      return Number.isFinite(total) ? total : null
    },
    // Paginacao por chave composta (decided_at, entry_id): registros com o mesmo horario
    // nunca se perdem na virada de pagina. 'before' aceita o cursor devolvido (nextBefore)
    // ou, por compatibilidade, so um horario ISO.
    async list(userId, { since, before, limit } = {}) {
      if (!configured()) throw new Error('Banco em nuvem nao configurado.')
      const uid = String(userId ?? '').trim()
      if (!uid) throw new Error('Usuario nao autenticado.')
      const lim = Math.min(DECISION_HISTORY_LIMITS.maxListLimit, Math.max(1, Number(limit) || 500))
      const sinceIso = validIso(since)
      const filters = [`user_id=eq.${encodeURIComponent(uid)}`]
      // gte: registro gravado no mesmo instante do ultimo visto volta (o cliente deduplica por id).
      if (sinceIso) filters.push(`decided_at=gte.${encodeURIComponent(sinceIso)}`)
      const cursor = parseCursor(before)
      if (cursor?.id) {
        filters.push(`or=${encodeURIComponent(`(decided_at.lt.${quoteValue(cursor.at)},and(decided_at.eq.${quoteValue(cursor.at)},entry_id.lt.${quoteValue(cursor.id)}))`)}`)
      } else if (cursor) {
        filters.push(`decided_at=lt.${encodeURIComponent(cursor.at)}`)
      }
      const rows = await request(`?${filters.join('&')}&select=*&order=decided_at.desc,entry_id.desc&limit=${lim}`, { method: 'GET', headers: headers() })
      const entries = (Array.isArray(rows) ? rows : []).map(fromRow)
      const last = entries[entries.length - 1]
      // Pagina cheia: o proximo pedido continua depois do ultimo (horario, id) recebido.
      return { entries, nextBefore: entries.length === lim ? `${validIso(last.at)}${CURSOR_SEP}${last.id}` : null }
    },
  }
}
