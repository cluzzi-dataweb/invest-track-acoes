// Risco de concentracao da carteira com cobertura parcial de cotacoes. Puro.
//
// Com algum ativo sem cotacao, o total da carteira e desconhecido. O peso de um
// ativo calculado so sobre os ativos cotados e um LIMITE SUPERIOR do peso real
// (os sem cotacao so podem aumentar o total). Consequencias:
// - limite superior abaixo do teto -> aumento de posicao liberado (confirmado);
// - limite superior no teto ou acima -> nao da para confirmar: aumento bloqueado;
// - reduzir por concentracao exige peso exato (cobertura completa).

export const CONCENTRATION_CONFIG = {
  maxWeightToBuy: 25, // % da carteira: acima disso nao sugere aumentar
  rebalanceWeight: 35, // % da carteira: acima disso sugere reduzir
  minAssets: 3, // com 1-2 ativos o peso alto e estrutural: trava nao se aplica
}

export const WEIGHT_KIND = {
  EXACT: 'exact',
  UPPER_BOUND: 'upper-bound',
  UNKNOWN: 'unknown',
}

function clampPct(value, fallback) {
  const n = Number(value)
  if (value === null || value === undefined || value === '' || !Number.isFinite(n)) return fallback
  return Math.min(100, Math.max(1, n))
}

// Limites vindos das configuracoes do usuario, saneados.
export function resolveLimits(settings = {}) {
  const maxWeightToBuy = clampPct(settings.maxWeightToBuy, CONCENTRATION_CONFIG.maxWeightToBuy)
  const rebalanceWeight = Math.max(maxWeightToBuy, clampPct(settings.rebalanceWeight, CONCENTRATION_CONFIG.rebalanceWeight))
  return { maxWeightToBuy, rebalanceWeight, minAssets: CONCENTRATION_CONFIG.minAssets }
}

// items: [{ id, value }] com value = valor de mercado (NaN sem cotacao).
export function assessConcentration(items, limits = CONCENTRATION_CONFIG) {
  const list = Array.isArray(items) ? items : []
  const priced = list.filter((i) => Number.isFinite(i?.value) && i.value > 0)
  const pricedTotal = priced.reduce((acc, i) => acc + i.value, 0)
  const complete = list.length > 0 && priced.length === list.length
  const applies = list.length >= limits.minAssets
  const coverage = { priced: priced.length, total: list.length, complete }

  const byId = new Map()
  for (const item of list) {
    const hasValue = Number.isFinite(item?.value) && item.value > 0 && pricedTotal > 0
    const weightPct = hasValue ? (item.value / pricedTotal) * 100 : NaN
    const kind = !hasValue ? WEIGHT_KIND.UNKNOWN : complete ? WEIGHT_KIND.EXACT : WEIGHT_KIND.UPPER_BOUND
    let buyAllowed = true
    let rebalance = false
    let reason = ''

    if (!applies) {
      reason = `carteira com menos de ${limits.minAssets} ativos: trava de concentracao nao se aplica`
    } else if (kind === WEIGHT_KIND.UNKNOWN) {
      buyAllowed = false
      reason = 'sem cotacao: peso desconhecido'
    } else if (kind === WEIGHT_KIND.EXACT) {
      buyAllowed = weightPct < limits.maxWeightToBuy
      rebalance = weightPct >= limits.rebalanceWeight
      if (!buyAllowed) reason = `pesa ${weightPct.toFixed(0)}% da carteira (teto ${limits.maxWeightToBuy}%)`
    } else {
      buyAllowed = weightPct < limits.maxWeightToBuy
      if (!buyAllowed) {
        reason = `peso nao confirmado: ate ${weightPct.toFixed(0)}% com ${priced.length} de ${list.length} ativos cotados (teto ${limits.maxWeightToBuy}%)`
      }
    }

    byId.set(item.id, { weightPct, kind, buyAllowed, rebalance, applies, reason })
  }

  return { coverage, applies, limits, byId }
}

export function formatWeight(entry) {
  if (!entry || !Number.isFinite(entry.weightPct)) return '-'
  const pct = `${entry.weightPct.toFixed(0)}%`
  return entry.kind === WEIGHT_KIND.UPPER_BOUND ? `≤ ${pct}` : pct
}
