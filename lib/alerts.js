// Modelo de alertas: varios por ativo, deduplicados por (ativo, tipo), com historico.
// Puro e sem dependencias. Consumido pelos testes e pelo navegador (window.Alerts).
//
// Compatibilidade: o formato antigo ({ id, ticker, type, message, priority,
// createdAt, read }) continua valido; normalizeAlert so ACRESCENTA campos.

export const ALERT_STATUS = {
  ACTIVE: 'active',
  NEEDS_UPDATE: 'needs-update', // gatilho anterior, dados atuais nao permitem confirmar
  RESOLVED: 'resolved', // historico: parou de disparar ou saiu da carteira
}

export const ALERT_TYPES = {
  TARGET: 'preco-alvo atingido',
  TRAILING: 'trailing stop acionado',
  STOP_LOSS: 'stop loss acionado',
  TREND: 'perda de tendencia',
  RSI: 'RSI extremo',
  VOLUME_DROP: 'queda com volume',
  ANALYST_NEAR_TARGET: 'ativo proximo do alvo dos analistas',
  BUY_ZONE: 'recompra atingida',
  OPPORTUNITY: 'oportunidade analistas',
}

const AUTO_TYPES = new Set(Object.values(ALERT_TYPES).map((t) => t.toLowerCase()))
export const CRITICAL_TYPES = new Set([ALERT_TYPES.STOP_LOSS, ALERT_TYPES.TRAILING, ALERT_TYPES.TARGET].map((t) => t.toLowerCase()))

const PRIORITY_RANK = { alta: 3, media: 2, baixa: 1 }

function rank(priority) {
  return PRIORITY_RANK[String(priority || '').toLowerCase()] ?? 2
}

function cleanTicker(value) {
  return String(value ?? '').trim().toUpperCase().replace(/\.SA$/i, '')
}

export function alertKey(ticker, type) {
  return `${cleanTicker(ticker)}|${String(type ?? '').trim().toLowerCase()}`
}

export function isActiveAlert(alert) {
  return alert?.status !== ALERT_STATUS.RESOLVED
}

export function normalizeAlert(raw) {
  if (!raw || typeof raw !== 'object') return null
  const ticker = cleanTicker(raw.ticker)
  if (!ticker) return null
  const type = String(raw.type ?? '').trim() || 'monitorar'
  const createdAt = typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date(0).toISOString()
  let status = Object.values(ALERT_STATUS).includes(raw.status) ? raw.status : ALERT_STATUS.ACTIVE
  const extra = {}

  // Formato antigo criava um lembrete "TICKER: monitorar" para cada ativo, sem gatilho.
  // Vai para o historico (nao e apagado) para nao poluir os alertas reais.
  const legacyPlaceholder = raw.status === undefined && raw.origin === undefined &&
    type.toLowerCase() === 'monitorar' && String(raw.message ?? '') === `${ticker}: monitorar`
  if (legacyPlaceholder) {
    status = ALERT_STATUS.RESOLVED
    extra.resolvedAt = createdAt
    extra.resolvedReason = 'lembrete automatico antigo, sem gatilho'
  }
  const origin = raw.origin === 'manual' || raw.origin === 'auto'
    ? raw.origin
    : (AUTO_TYPES.has(type.toLowerCase()) ? 'auto' : 'manual')
  const priority = PRIORITY_RANK[String(raw.priority || '').toLowerCase()] ? String(raw.priority).toLowerCase() : 'media'
  const occurrences = Number.isInteger(raw.occurrences) && raw.occurrences > 0 ? raw.occurrences : 1

  return {
    ...raw,
    id: String(raw.id ?? ''),
    ticker,
    type,
    message: String(raw.message ?? `${ticker}: ${type}`),
    priority,
    createdAt,
    read: raw.read === true,
    key: alertKey(ticker, type),
    status,
    origin,
    lastSeenAt: typeof raw.lastSeenAt === 'string' && raw.lastSeenAt ? raw.lastSeenAt : createdAt,
    occurrences,
    ...extra,
  }
}

export function normalizeAlerts(list) {
  if (!Array.isArray(list)) return []
  const seen = new Set()
  const out = []
  for (const raw of list) {
    const a = normalizeAlert(raw)
    if (!a || !a.id || seen.has(a.id)) continue
    seen.add(a.id)
    out.push(a)
  }
  return out
}

// Insere ou atualiza o alerta ativo com a mesma chave. Retorna { alerts, created, notify, alert }.
export function upsertAlert(alerts, incoming, nowIso, idFn) {
  const list = Array.isArray(alerts) ? alerts.slice() : []
  const ticker = cleanTicker(incoming?.ticker)
  const type = String(incoming?.type ?? '').trim()
  if (!ticker || !type) return { alerts: list, created: false, notify: false, alert: null }

  const key = alertKey(ticker, type)
  const index = list.findIndex((a) => a.key === key && isActiveAlert(a))
  const priority = PRIORITY_RANK[String(incoming.priority || '').toLowerCase()] ? String(incoming.priority).toLowerCase() : 'media'

  if (index >= 0) {
    const prev = list[index]
    const escalated = rank(priority) > rank(prev.priority)
    const updated = {
      ...prev,
      message: incoming.message || prev.message,
      priority: escalated ? priority : prev.priority,
      status: ALERT_STATUS.ACTIVE,
      lastSeenAt: nowIso,
      occurrences: (prev.occurrences || 1) + 1,
      read: escalated ? false : prev.read,
    }
    list[index] = updated
    return { alerts: list, created: false, notify: escalated, alert: updated }
  }

  const alert = normalizeAlert({
    id: idFn(),
    ticker,
    type,
    message: incoming.message || `${ticker}: ${type}`,
    priority,
    createdAt: nowIso,
    lastSeenAt: nowIso,
    read: false,
    status: ALERT_STATUS.ACTIVE,
    origin: incoming.origin === 'manual' ? 'manual' : (AUTO_TYPES.has(type.toLowerCase()) ? 'auto' : 'manual'),
    occurrences: 1,
  })
  list.unshift(alert)
  return { alerts: list, created: true, notify: true, alert }
}

// Fecha o ciclo de um ativo: o que nao disparou com dados validos e resolvido;
// com dados nao confiaveis, os alertas automaticos ficam "precisa atualizar".
export function reconcileAutoAlerts(alerts, { ticker, firedTypes = [], dataActionable }, nowIso) {
  const clean = cleanTicker(ticker)
  const fired = new Set(firedTypes.map((t) => String(t).toLowerCase()))
  return (Array.isArray(alerts) ? alerts : []).map((a) => {
    if (a.ticker !== clean || a.origin !== 'auto' || !isActiveAlert(a)) return a
    const type = a.type.toLowerCase()
    if (!dataActionable) {
      return a.status === ALERT_STATUS.NEEDS_UPDATE ? a : { ...a, status: ALERT_STATUS.NEEDS_UPDATE }
    }
    if (fired.has(type)) {
      return a.status === ALERT_STATUS.ACTIVE ? a : { ...a, status: ALERT_STATUS.ACTIVE }
    }
    return { ...a, status: ALERT_STATUS.RESOLVED, resolvedAt: nowIso, resolvedReason: 'condicao deixou de ocorrer' }
  })
}

export function resolveAlertsForTicker(alerts, ticker, nowIso, reason) {
  const clean = cleanTicker(ticker)
  return (Array.isArray(alerts) ? alerts : []).map((a) =>
    a.ticker === clean && a.origin === 'auto' && isActiveAlert(a)
      ? { ...a, status: ALERT_STATUS.RESOLVED, resolvedAt: nowIso, resolvedReason: reason }
      : a,
  )
}

function time(value) {
  const t = Date.parse(String(value ?? ''))
  return Number.isFinite(t) ? t : 0
}

export function sortAlerts(alerts) {
  return (Array.isArray(alerts) ? alerts.slice() : []).sort((a, b) => {
    const activeDiff = Number(isActiveAlert(b)) - Number(isActiveAlert(a))
    if (activeDiff) return activeDiff
    if (isActiveAlert(a)) {
      const p = rank(b.priority) - rank(a.priority)
      if (p) return p
      const c = Number(CRITICAL_TYPES.has(b.type.toLowerCase())) - Number(CRITICAL_TYPES.has(a.type.toLowerCase()))
      if (c) return c
      return time(b.lastSeenAt || b.createdAt) - time(a.lastSeenAt || a.createdAt)
    }
    return time(b.resolvedAt) - time(a.resolvedAt)
  })
}

export function pruneAlerts(alerts, maxResolved = 200) {
  const list = Array.isArray(alerts) ? alerts : []
  const keepResolved = new Set(
    list.filter((a) => !isActiveAlert(a))
      .sort((a, b) => time(b.resolvedAt) - time(a.resolvedAt))
      .slice(0, maxResolved)
      .map((a) => a.id),
  )
  return list.filter((a) => isActiveAlert(a) || keepResolved.has(a.id))
}
