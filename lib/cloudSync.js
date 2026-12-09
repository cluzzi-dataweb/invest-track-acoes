import { isTrailingReliable } from './trailing.js'

// Pure helpers for cloud login/sync. Used by Node tests and the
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

// Comparacao para mostrar ao usuario ANTES de qualquer troca de dados: posicoes com
// quantidade ou preco medio diferentes, ativos so de um lado, vendas e configuracoes.
export function describeDivergence(localPayload, cloudPayload) {
  const local = obj(localPayload)
  const cloud = obj(cloudPayload)
  const lm = byTicker(local.portfolio)
  const cm = byTicker(cloud.portfolio)
  const pos = (a) => ({ quantity: Number(a?.quantity), avgPrice: Number(a?.avgPrice) })
  const changed = []
  const onlyLocal = []
  for (const [ticker, mine] of lm) {
    const remote = cm.get(ticker)
    if (!remote) { onlyLocal.push(ticker); continue }
    const a = pos(mine)
    const b = pos(remote)
    if (a.quantity !== b.quantity || a.avgPrice !== b.avgPrice) {
      changed.push({ ticker, local: a, cloud: b, newer: timeOf(mine) > timeOf(remote) ? 'local' : 'nuvem' })
    }
  }
  const onlyCloud = [...cm.keys()].filter((t) => !lm.has(t))
  const ls = idSet(local.salesHistory)
  const cs = idSet(cloud.salesHistory)
  const ld = obj(local.settings)
  const cd = obj(cloud.settings)
  const settings = Object.keys(ld).filter((k) => k in cd && JSON.stringify(ld[k]) !== JSON.stringify(cd[k]))
  return {
    changed,
    onlyLocal,
    onlyCloud,
    salesOnlyLocal: [...ls].filter((id) => !cs.has(id)).length,
    salesOnlyCloud: [...cs].filter((id) => !ls.has(id)).length,
    settings,
  }
}

function unionById(cloudItems, localItems) {
  const seen = idSet(cloudItems)
  return [...list(cloudItems), ...list(localItems).filter((item) => !item?.id || !seen.has(item.id))]
}

// --- Trailing: estado de protecao com identidade e versao ----------------------
// Cada maxima pertence a uma ATIVACAO do trailing (asset.trailingSince; null = ativo
// antigo sem data comprovada). Regras de conflito, por ativo:
//  1. So vale estado da ativacao atual do ativo (reativar/recomecar descarta o antigo).
//  2. Mesma ativacao, as duas confiaveis: fica a MAIOR maxima (a maxima desde a
//     ativacao so sobe; dois aparelhos atualizando nunca regridem).
//  3. So uma confiavel: fica a confiavel (validacao nunca rebaixa estado confiavel).
//  4. Nenhuma confiavel: fica a alteracao mais recente (meta.updatedAt). Revalidar sem
//     mudar nada nao muda updatedAt, entao validacao antiga nao vence correcao nova.
//  5. Correcao manual (meta.correctedAt, levado adiante nas atualizacoes seguintes da
//     mesma ativacao): estado anterior a ela deixa de valer, mesmo com maxima MAIOR
//     (corrigir para baixo e legitimo; a regra 2 nao pode desfaze-la).
//  6. Invalidacao: estado nao confiavel mais recente sobre o MESMO valor derruba a
//     validacao antiga desse valor (uma maxima invalidada nao ressuscita).
//  Auditoria: uniao por id, nunca apagada pelo merge.
const AUDIT_MAX = 200

function trailingCandidate(source, ticker) {
  const highs = obj(source.trailingHighs)
  const metas = obj(source.trailingMeta)
  const hasHigh = Object.prototype.hasOwnProperty.call(highs, ticker)
  const meta = metas[ticker]
  if (!hasHigh && !meta) return null
  const high = hasHigh ? Number(highs[ticker]) : undefined
  return {
    high,
    meta,
    reliable: Number.isFinite(high) && isTrailingReliable(meta, high),
    at: Date.parse(meta?.updatedAt ?? meta?.checkedAt ?? '') || -Infinity,
    correctedAt: Date.parse(meta?.correctedAt ?? '') || -Infinity,
    value: Number.isFinite(Number(meta?.value)) && meta?.value !== null ? Number(meta.value) : high,
  }
}

const sameValue = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9

function activationOf(asset) {
  if (!asset) return undefined
  if (!(Number(asset.trailingStop) > 0)) return undefined // trailing desligado
  return asset.trailingSince || null
}

function matchesActivation(c, activation) {
  const since = c.meta?.since
  if (since === undefined) {
    // Legado (sem identidade gravada): so vale se for posterior a ativacao atual.
    if (activation === null) return 2
    return c.at >= Date.parse(activation) ? 1 : 0
  }
  return (since || null) === activation ? 2 : 0
}

export function mergeTrailingState(portfolio, local, cloud) {
  const trailingHighs = {}
  const trailingMeta = {}
  for (const asset of list(portfolio)) {
    const ticker = normalizeTicker(asset?.ticker)
    const activation = activationOf(asset)
    if (!ticker || activation === undefined) continue
    const candidates = [trailingCandidate(cloud, ticker), trailingCandidate(local, ticker)]
      .filter(Boolean)
      .map((c) => ({ ...c, match: matchesActivation(c, activation) }))
      .filter((c) => c.match > 0)
    if (!candidates.length) continue
    const best = Math.max(...candidates.map((c) => c.match))
    const sameActivation = candidates.filter((c) => c.match === best)
    // Regra 5: nada anterior a ultima correcao manual.
    const resetAt = Math.max(...sameActivation.map((c) => c.correctedAt))
    const afterReset = sameActivation.filter((c) => c.at >= resetAt)
    const tier = afterReset.length ? afterReset : sameActivation
    // Regra 6: validacao derrubada por avaliacao mais nova do mesmo valor.
    const invalidated = (c) => tier.some((o) => o !== c && !o.reliable && o.at > c.at && sameValue(o.value, c.high))
    const reliable = tier.filter((c) => c.reliable && Number.isFinite(c.high) && !invalidated(c))
    let chosen
    if (reliable.length) chosen = reliable.reduce((a, b) => (b.high > a.high ? b : a))
    else chosen = tier.reduce((a, b) => (b.at > a.at ? b : a)) // empate: nuvem (primeira)
    if (chosen.high !== undefined) trailingHighs[ticker] = chosen.high
    if (chosen.meta) trailingMeta[ticker] = chosen.meta
  }
  // Sem trailing ligado (ou fora da carteira): nada e descartado; comportamento anterior
  // (lado da nuvem prevalece e a validacao acompanha a maxima). Religar o trailing cria
  // nova ativacao, entao uma maxima antiga guardada nunca volta a valer.
  const held = new Set(list(portfolio).filter((asset) => activationOf(asset) !== undefined).map((asset) => normalizeTicker(asset?.ticker)).filter(Boolean))
  const lh = obj(local.trailingHighs), ch = obj(cloud.trailingHighs), lm = obj(local.trailingMeta), cm = obj(cloud.trailingMeta)
  for (const t of new Set([...Object.keys(lh), ...Object.keys(ch), ...Object.keys(lm), ...Object.keys(cm)])) {
    if (held.has(normalizeTicker(t))) continue
    const fromCloud = Object.prototype.hasOwnProperty.call(ch, t)
    if (fromCloud) trailingHighs[t] = ch[t]
    else if (Object.prototype.hasOwnProperty.call(lh, t)) trailingHighs[t] = lh[t]
    const meta = fromCloud ? cm[t] : (lm[t] ?? cm[t])
    if (meta) trailingMeta[t] = meta
  }
  const trailingAudit = unionById(local.trailingAudit, cloud.trailingAudit)
    .sort((a, b) => String(b?.at ?? '').localeCompare(String(a?.at ?? '')))
    .slice(0, AUDIT_MAX)
  return { trailingHighs, trailingMeta, trailingAudit }
}

// Antes de cada envio automatico: le a nuvem e combina, para um aparelho desatualizado
// nao apagar o que outro gravou. Escopo: posicoes e trailing (o resto segue o local).
// - Mesmo ativo nos dois lados: vence a edicao mais recente (updatedAt).
// - So na nuvem: mantido se criado/editado depois da ultima sincronizacao deste
//   aparelho (veio de outro); senao foi removido aqui e continua removido.
// - So aqui: mantido (nunca se perde dado local).
// --- Exclusoes de posicoes -----------------------------------------------------
// portfolioDeletions: { TICKER: ISO da exclusao }. Uma posicao NAO editada depois da
// exclusao e descartada nos dois lados; editar/recadastrar depois vence (dado novo).
const DELETIONS_MAX = 500

export function mergeDeletions(...sources) {
  const out = {}
  for (const src of sources) {
    for (const [t, at] of Object.entries(obj(src))) {
      const ticker = normalizeTicker(t)
      const ms = Date.parse(at ?? '')
      if (!ticker || !Number.isFinite(ms)) continue
      if (!out[ticker] || ms > Date.parse(out[ticker])) out[ticker] = new Date(ms).toISOString()
    }
  }
  const kept = Object.entries(out).sort((a, b) => b[1].localeCompare(a[1])).slice(0, DELETIONS_MAX)
  return Object.fromEntries(kept)
}

export function applyDeletions(portfolio, deletions) {
  const del = obj(deletions)
  return list(portfolio).filter((asset) => {
    const at = Date.parse(del[normalizeTicker(asset?.ticker)] ?? '')
    return !Number.isFinite(at) || timeOf(asset) > at
  })
}

export function mergeBeforePush(localPayload, cloudPayload, lastSyncAt) {
  const local = obj(localPayload)
  const cloud = obj(cloudPayload)
  const lastSync = Date.parse(lastSyncAt ?? '')
  const localMap = byTicker(local.portfolio)
  const cloudMap = byTicker(cloud.portfolio)
  const portfolio = []
  for (const [ticker, mine] of localMap) {
    const remote = cloudMap.get(ticker)
    portfolio.push(remote && timeOf(remote) > timeOf(mine) ? remote : mine)
  }
  for (const [ticker, remote] of cloudMap) {
    if (localMap.has(ticker)) continue
    if (!Number.isFinite(lastSync) || timeOf(remote) > lastSync) portfolio.push(remote)
  }
  const portfolioDeletions = mergeDeletions(local.portfolioDeletions, cloud.portfolioDeletions)
  const kept = applyDeletions(portfolio, portfolioDeletions)
  return { ...local, portfolio: kept, portfolioDeletions, ...mergeTrailingState(kept, local, cloud) }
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
  const portfolioDeletions = mergeDeletions(local.portfolioDeletions, cloud.portfolioDeletions)
  const kept = applyDeletions(portfolio, portfolioDeletions)

  const cloudWatch = byTicker(cloud.watchlist)
  const watchlist = [...cloudWatch.values(), ...[...byTicker(local.watchlist)].filter(([t]) => !cloudWatch.has(t)).map(([, item]) => item)]

  return {
    ...cloud,
    portfolio: kept,
    portfolioDeletions,
    salesHistory: unionById(cloud.salesHistory, local.salesHistory),
    watchlist,
    alerts: unionById(cloud.alerts, local.alerts),
    // Trailing: identidade da ativacao + versao (ver mergeTrailingState).
    ...mergeTrailingState(kept, local, cloud),
    dismissedTickers: { ...obj(local.dismissedTickers), ...obj(cloud.dismissedTickers) },
    settings: obj(cloud.settings),
  }
}
