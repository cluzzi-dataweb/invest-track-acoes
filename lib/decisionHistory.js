// Historico de decisoes do motor. Puro.
//
// Dois tipos de registro (kind):
// - 'change'   : a recomendacao mudou (decisao, regra ou contexto) desde a ultima mudanca.
// - 'periodic' : avaliacao do ativo por PREGAO, inclusive MANTER, AGUARDAR e DADOS
//                INSUFICIENTES. Preferencia pelo fechamento valido do pregao ('close');
//                sem ele, uma avaliacao intradiaria ('intraday') ou sem cotacao
//                ('unavailable') — nunca as duas do mesmo tipo no mesmo pregao.
//
// Deduplicacao entre dispositivos pelo EVENTO DE MERCADO, nao pelo relogio local:
// - periodic: ticker + pregao + base do preco
// - change  : ticker + horario do negocio (ou pregao) + regra + decisao
// Dois aparelhos que avaliam o mesmo negocio geram o mesmo id; a uniao e idempotente.
//
// Registros sao imutaveis: guardam versao do motor, id dos parametros e um retrato
// dos dados disponiveis no momento. Nada e recalculado depois. Os campos outcome.*
// (7/30/90/180 dias) serao preenchidos por um processo futuro que considere
// proventos, eventos corporativos, custos e benchmark, sem tocar na decisao.

export const HISTORY_CONFIG = {
  // ~1 KB por registro: 2000 ~ 2M caracteres, folga no localStorage (~5M) para carteira e caches.
  // O historico completo fica na nuvem; aqui so a janela recente + pendentes de envio.
  maxEntries: 2000,
  outcomeHorizonsDays: [7, 30, 90, 180],
}

export const KIND = { CHANGE: 'change', PERIODIC: 'periodic' }
export const PRICE_BASIS = { CLOSE: 'close', INTRADAY: 'intraday', UNAVAILABLE: 'unavailable' }

const round = (v, d = 2) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null)
const kindOf = (e) => e?.kind || KIND.CHANGE // F1: registros sem kind eram mudancas

export function decisionSnapshot(result, extra = {}) {
  const att = result?.asset?.attractiveness || {}
  const timing = result?.asset?.timing || {}
  const fit = result?.position?.fit || {}
  return {
    price: round(extra.price),
    quoteStatus: extra.quoteStatus ?? null,
    quoteTime: extra.quoteTime ?? null,
    upsidePct: round(att.upsidePct, 1),
    analystsCount: Number.isFinite(att.analystsCount) ? att.analystsCount : null,
    consensus: att.consensus?.label ?? null,
    attractiveness: att.level ?? null,
    timing: timing.level ?? null,
    sma50: round(timing.sma50),
    rsi: round(timing.rsi, 0),
    fit: fit.level ?? null,
    weightPct: round(fit.weightPct, 1),
    weightKind: fit.kind ?? null,
    risk: result?.risk?.level ?? null,
    pnlPct: round(extra.pnlPct, 1),
    protectionsTriggered: result?.protections?.triggered ?? [],
    protectionsPending: result?.protections?.pending ?? [],
    protectionsUnverified: result?.protections?.unverified ?? [],
    missing: result?.data?.missing ?? [],
  }
}

// Base do preco de uma avaliacao periodica a partir do status da cotacao.
export function priceBasisFor(quoteStatus) {
  if (quoteStatus === 'last-close') return PRICE_BASIS.CLOSE
  if (quoteStatus === 'live' || quoteStatus === 'delayed') return PRICE_BASIS.INTRADAY
  return PRICE_BASIS.UNAVAILABLE
}

// Evento de mercado da avaliacao: horario do negocio; sem ele, o pregao.
export function marketEventKey({ quoteTime, sessionKey }) {
  const t = Date.parse(quoteTime ?? '')
  if (Number.isFinite(t)) return `q:${new Date(t).toISOString()}`
  return sessionKey ? `s:${sessionKey}` : null
}

export function entryId(ticker, eventKey, ruleId, decision = '', kind = KIND.CHANGE) {
  const T = String(ticker).toUpperCase()
  return kind === KIND.PERIODIC ? `${T}|${eventKey}|p` : `${T}|${eventKey}|${ruleId}|${decision}|c`
}

function lastChangeByTicker(history) {
  const map = new Map()
  for (const e of Array.isArray(history) ? history : []) {
    if (kindOf(e) !== KIND.CHANGE) continue
    const prev = map.get(e.ticker)
    if (!prev || String(e.at) > String(prev.at)) map.set(e.ticker, e)
  }
  return map
}

function periodicIndex(history) {
  const map = new Map() // ticker|session -> Set(basis)
  for (const e of Array.isArray(history) ? history : []) {
    if (kindOf(e) !== KIND.PERIODIC || !e.sessionKey) continue
    const k = `${e.ticker}|${e.sessionKey}`
    if (!map.has(k)) map.set(k, new Set())
    map.get(k).add(e.priceBasis)
  }
  return map
}

function baseEntry(ticker, item, r, nowIso, sessionKey, paramsId) {
  return {
    ticker,
    at: nowIso,
    sessionKey: sessionKey || null,
    context: item.context || r.context,
    engineVersion: r.engineVersion,
    paramsId: r.paramsId || paramsId || null,
    ruleId: r.ruleId,
    decision: r.decision,
    headline: r.headline,
    snapshot: decisionSnapshot(r, item.extra || {}),
    outcome: Object.fromEntries(HISTORY_CONFIG.outcomeHorizonsDays.map((d) => [`d${d}`, null])),
  }
}

// evaluations: [{ ticker, context, result, extra: { price, quoteStatus, quoteTime, pnlPct } }]
// opts: { nowIso, sessionKey (pregao corrente ou ultimo encerrado), paramsId }
// Retorna { history, added }. Aceita (history, evaluations, nowIso) por compatibilidade.
export function recordDecisions(history, evaluations, opts = {}) {
  const { nowIso, sessionKey = null, paramsId = null } = typeof opts === 'string' ? { nowIso: opts } : opts
  const list = Array.isArray(history) ? history.slice() : []
  const ids = new Set(list.map((e) => e.id))
  const last = lastChangeByTicker(list)
  const periodic = periodicIndex(list)
  const added = []
  const push = (entry) => {
    if (ids.has(entry.id)) return
    ids.add(entry.id)
    list.push(entry)
    added.push(entry)
  }

  for (const item of Array.isArray(evaluations) ? evaluations : []) {
    const r = item?.result
    if (!r || !item.ticker) continue
    const ticker = String(item.ticker).toUpperCase()
    const extra = item.extra || {}
    const context = item.context || r.context

    // 1. Mudanca de recomendacao
    const prev = last.get(ticker)
    if (!prev || prev.decision !== r.decision || prev.ruleId !== r.ruleId || prev.context !== context) {
      const eventKey = marketEventKey({ quoteTime: extra.quoteTime, sessionKey }) || `t:${nowIso}`
      const entry = {
        id: entryId(ticker, eventKey, r.ruleId, r.decision, KIND.CHANGE),
        kind: KIND.CHANGE,
        eventKey,
        priceBasis: priceBasisFor(extra.quoteStatus),
        ...baseEntry(ticker, item, r, nowIso, sessionKey, paramsId),
        previousDecision: prev ? prev.decision : null,
        previousRuleId: prev ? prev.ruleId : null,
        changeReason: describeChange(prev, r),
      }
      push(entry)
      last.set(ticker, entry)
    }

    // 2. Avaliacao periodica (uma por pregao; fechamento substitui a falta dele)
    if (sessionKey) {
      const basis = priceBasisFor(extra.quoteStatus)
      const key = `${ticker}|${sessionKey}`
      const seen = periodic.get(key) || new Set()
      // No maximo um de cada base por pregao; fechamento encerra o pregao; avaliacao
      // sem cotacao nao impede a intradiaria posterior.
      const wanted = seen.has(PRICE_BASIS.CLOSE) || seen.has(basis) ? null
        : basis === PRICE_BASIS.UNAVAILABLE && seen.has(PRICE_BASIS.INTRADAY) ? null
          : basis
      if (wanted) {
        const eventKey = `s:${sessionKey}:${wanted}`
        push({
          id: entryId(ticker, eventKey, r.ruleId, r.decision, KIND.PERIODIC),
          kind: KIND.PERIODIC,
          eventKey,
          priceBasis: wanted,
          ...baseEntry(ticker, item, r, nowIso, sessionKey, paramsId),
          previousDecision: prev ? prev.decision : null,
          previousRuleId: prev ? prev.ruleId : null,
          changeReason: 'Avaliacao periodica do pregao',
        })
        seen.add(wanted)
        periodic.set(key, seen)
      }
    }
  }
  return { history: list.sort((a, b) => String(a.at).localeCompare(String(b.at))), added }
}

function describeChange(prev, r) {
  if (!prev) return 'Primeira decisao registrada para o ativo'
  if (prev.decision !== r.decision) return `${prev.decision} -> ${r.decision}: ${r.headline}`
  return `Mesma decisao (${r.decision}), regra mudou de ${prev.ruleId} para ${r.ruleId}: ${r.headline}`
}

// Corta o excesso pelos mais antigos, NUNCA removendo:
// - registros ainda nao sincronizados (keepIds);
// - a ultima mudanca de cada ativo (base da deteccao de mudancas).
// Periodicos saem antes das mudancas.
export function pruneHistory(history, max = HISTORY_CONFIG.maxEntries, keepIds = new Set()) {
  const list = (Array.isArray(history) ? history : []).slice().sort((a, b) => String(a.at).localeCompare(String(b.at)))
  if (list.length <= max) return list
  const keep = new Set([...lastChangeByTicker(list).values()].map((e) => e.id))
  for (const id of keepIds) keep.add(id)
  let overflow = list.length - max
  const drop = new Set()
  for (const k of [KIND.PERIODIC, KIND.CHANGE]) {
    for (const e of list) {
      if (overflow <= 0) break
      if (kindOf(e) === k && !keep.has(e.id) && !drop.has(e.id)) {
        drop.add(e.id)
        overflow -= 1
      }
    }
  }
  return list.filter((e) => !drop.has(e.id))
}

// Uniao entre dispositivos/nuvem: por id; registros sao imutaveis.
export function mergeHistories(a, b, keepIds) {
  const map = new Map()
  for (const e of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
    if (e && e.id && !map.has(e.id)) map.set(e.id, e)
  }
  return pruneHistory([...map.values()], HISTORY_CONFIG.maxEntries, keepIds)
}

// Mudancas de recomendacao desde um instante (ex.: ultima visita), uma por ativo.
export function changesSince(history, sinceIso) {
  const out = new Map()
  for (const e of (Array.isArray(history) ? history : []).slice().sort((x, y) => String(y.at).localeCompare(String(x.at)))) {
    if (kindOf(e) !== KIND.CHANGE) continue
    if (sinceIso && String(e.at) <= String(sinceIso)) continue
    if (!e.previousDecision || e.previousDecision === e.decision) continue
    if (!out.has(e.ticker)) out.set(e.ticker, e)
  }
  return [...out.values()]
}

// Ultima protecao identificada por ativo (para R01 nao esconder protecao critica).
export function lastProtectionByTicker(history) {
  const out = {}
  for (const e of (Array.isArray(history) ? history : []).slice().sort((x, y) => String(y.at).localeCompare(String(x.at)))) {
    if (out[e.ticker] !== undefined) continue
    const keys = [...(e.snapshot?.protectionsTriggered || []), ...(e.snapshot?.protectionsPending || [])]
    out[e.ticker] = keys.length ? { protections: keys, at: e.at } : null
  }
  return out
}
