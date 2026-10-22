// Pure, dependency-free helpers for cloud login/sync. Used by Node tests and the
// browser (window.CloudSync). No network/DOM access here.

export const CLOUD_UNAVAILABLE_MESSAGE =
  'Servidor da nuvem indisponivel no momento. Seus dados neste navegador continuam salvos. Tente novamente em alguns minutos.'

const NETWORK_FAILURE_PATTERNS = [
  /fetch failed/i,
  /failed to fetch/i,
  /networkerror/i,
  /network request failed/i,
  /aborted/i,
  /falha ao acessar api/i,
]

// Turns a raw "<status> <details>" error message into something the user can act on.
export function describeCloudError(message) {
  const raw = String(message ?? '').trim()
  if (!raw) return ''

  const statusMatch = raw.match(/^(\d{3})\s*(.*)$/)
  const status = statusMatch ? Number(statusMatch[1]) : null
  if ((status !== null && status >= 500) || NETWORK_FAILURE_PATTERNS.some((re) => re.test(raw))) {
    return CLOUD_UNAVAILABLE_MESSAGE
  }

  return statusMatch && statusMatch[2] ? statusMatch[2].trim() : raw
}

function normalizeTicker(ticker) {
  return String(ticker ?? '').trim().toUpperCase().replace(/\.SA$/, '')
}

function list(value) {
  return Array.isArray(value) ? value : []
}

function obj(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function timeOf(item) {
  const t = Date.parse(item?.updatedAt ?? item?.createdAt ?? '')
  return Number.isFinite(t) ? t : -Infinity
}

function byTicker(items) {
  const map = new Map()
  for (const item of list(items)) {
    const key = normalizeTicker(item?.ticker)
    if (key && !map.has(key)) map.set(key, item)
  }
  return map
}

function idSet(items) {
  return new Set(list(items).map((item) => item?.id).filter(Boolean))
}

// Portfolio entries the cloud does not have, or that were edited more recently here.
function localOnlyPortfolio(local, cloud) {
  const cloudMap = byTicker(cloud)
  const result = []
  for (const [ticker, item] of byTicker(local)) {
    const remote = cloudMap.get(ticker)
    if (!remote || timeOf(item) > timeOf(remote)) result.push(ticker)
  }
  return result
}

// What exists only in this browser and would be lost if the cloud snapshot replaced it.
export function findLocalOnlyItems(localPayload, cloudPayload) {
  const local = obj(localPayload)
  const cloud = obj(cloudPayload)

  const portfolio = localOnlyPortfolio(local.portfolio, cloud.portfolio)
  const cloudSales = idSet(cloud.salesHistory)
  const salesHistory = list(local.salesHistory).filter((s) => s?.id && !cloudSales.has(s.id)).length
  const cloudWatch = byTicker(cloud.watchlist)
  const watchlist = [...byTicker(local.watchlist).keys()].filter((t) => !cloudWatch.has(t))

  return { portfolio, salesHistory, watchlist, total: portfolio.length + salesHistory + watchlist.length }
}

function unionById(cloudItems, localItems) {
  const seen = idSet(cloudItems)
  return [...list(cloudItems), ...list(localItems).filter((item) => !item?.id || !seen.has(item.id))]
}

// Cloud snapshot plus everything only this browser has. For the same ticker the most
// recently edited version wins; settings always come from the cloud.
export function mergePayloads(localPayload, cloudPayload) {
  const local = obj(localPayload)
  const cloud = obj(cloudPayload)

  const localMap = byTicker(local.portfolio)
  const cloudMap = byTicker(cloud.portfolio)
  const portfolio = [...cloudMap].map(([ticker, remote]) => {
    const mine = localMap.get(ticker)
    return mine && timeOf(mine) > timeOf(remote) ? mine : remote
  })
  for (const [ticker, mine] of localMap) {
    if (!cloudMap.has(ticker)) portfolio.push(mine)
  }

  const cloudWatch = byTicker(cloud.watchlist)
  const watchlist = [...cloudWatch.values(), ...[...byTicker(local.watchlist)].filter(([t]) => !cloudWatch.has(t)).map(([, item]) => item)]

  return {
    ...cloud,
    portfolio,
    salesHistory: unionById(cloud.salesHistory, local.salesHistory),
    watchlist,
    alerts: unionById(cloud.alerts, local.alerts),
    trailingHighs: { ...obj(local.trailingHighs), ...obj(cloud.trailingHighs) },
    dismissedTickers: { ...obj(local.dismissedTickers), ...obj(cloud.dismissedTickers) },
    settings: obj(cloud.settings),
  }
}
