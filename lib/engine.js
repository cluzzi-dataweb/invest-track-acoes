// Motor unico de decisao do B3 Monitor. Puro e deterministico.
//
// TODA recomendacao exibida (carteira, central, alertas, radar, Top 10, Orion)
// sai de evaluate(). Nenhuma tela reconstroi o motivo depois: a justificativa,
// os fatores e as condicoes de mudanca nascem da propria regra aplicada.
//
// Separacao explicita:
// - Avaliacao do ATIVO (geral): atratividade e momento de entrada.
// - Avaliacao da POSICAO (pessoal): protecoes, adequacao a carteira, risco da posicao.
// - Qualidade dos dados: o que foi usado e o que faltou.
//
// PRECEDENCIA (a primeira regra que se aplica decide; ver RULES):
//  1. Qualidade minima dos dados (sem preco valido para analise -> DADOS INSUFICIENTES)
//  2. Protecoes validas configuradas pelo usuario (stop, trailing, alvo) -> VENDER
//  3. Protecoes pendentes de confirmacao (atingidas em preco que nao vale para gatilho) -> AGUARDAR
//  4. Protecao nao validada que pode estar acionada (trailing em revisao) -> AGUARDAR
//  4b. Codigo encerrado/sem registro atual na CVM (R18) -> DADOS INSUFICIENTES
//  5. Riscos relevantes apontados pelos analistas -> VENDER / REDUZIR
//  6. Limite de concentracao excedido -> REDUZIR
//  7. Realizacao: lucro relevante com pouco potencial restante -> REDUZIR
//  8. Sem base para avaliar o ativo (analistas/cobertura) -> DADOS INSUFICIENTES
//  9. Atratividade alta -> passa pelos bloqueios de compra, nesta ordem:
//     protecao nao validada, limite de concentracao, concentracao nao confirmada,
//     analistas desatualizados, RSI esticado -> so entao COMPRAR (a media de 50
//     pregoes aparece como complemento, nao bloqueia)
// 10. Demais casos -> MANTER (posicao) / AGUARDAR (fora da carteira)
//
// O consenso dos analistas entra na atratividade (passo 9) e nos riscos (passo 5);
// nunca anula uma protecao valida. Ausencia de dado nunca vira avaliacao favoravel.
// Nenhum numero aqui e probabilidade de lucro.
//
// F1.1 (revisao das regras, calibracao mantida):
// - R01 nao esconde protecao: com cotacao invalida, protecao atingida no ultimo preco
//   conhecido ou identificada na avaliacao anterior vira R03 (AGUARDAR), nunca some.
// - R03 respeita a direcao de cada protecao: stop/trailing confirmam ABAIXO do limite,
//   alvo de venda confirma A PARTIR do alvo.
// - R05/R06 exigem sinais CONVERGENTES (consenso negativo E alvo abaixo do preco).
//   Sinal negativo isolado aparece como risco e fator contra, sem ordem de saida.
// - R08: o motivo e o pouco potencial restante; o lucro so indica que ha ganho a
//   proteger. Lucro sozinho nunca dispara realizacao (teste dedicado).
// - R13: abaixo da SMA50 afeta o MOMENTO de entrada (curto prazo), nao a avaliacao
//   de 12 meses do ativo. Cada dimensao declara o proprio horizonte.
// - Parametros de atratividade ajustaveis pelo usuario dentro de limites seguros
//   (resolveEngineConfig); nunca alteram a precedencia das protecoes.

import { computeConsensus } from './consensus.js'

// 1.2.0 (F2A): R18 — codigo encerrado ou sem registro atual na CVM nao recebe recomendacao.
// 1.3.0: media de 50 pregoes vira informacao complementar (R13 so com RSI esticado);
//        R19 — analistas desatualizados nao sustentam compra; criterios do usuario
//        (potencial, minimo de analistas, exigir consenso de compra) voltam a valer.
export const ENGINE_VERSION = '1.3.0'

export const DECISION = {
  BUY: 'COMPRAR',
  HOLD: 'MANTER',
  WAIT: 'AGUARDAR',
  REDUCE: 'REDUZIR',
  SELL: 'VENDER',
  NO_DATA: 'DADOS INSUFICIENTES',
}

export const ENGINE_CONFIG = {
  minAnalysts: 3,
  attractiveUpsidePct: 15,
  moderateUpsidePct: 5,
  strongNegativeUpsidePct: -10,
  realizeProfitPct: 15,
  realizeMaxUpsidePct: 5,
  rsiStretched: 70,
  rsiDepressed: 30,
  volumeDropPct: -3,
  volumeMultiplier: 1.8,
  nearProtectionPct: 5,
}

// Parametros do usuario (os mesmos criterios de oportunidade do app original:
// potencial minimo, minimo de analistas e exigir consenso de compra), com limites
// iguais aos do formulario original. Todo o resto da calibracao e fixo.
export const USER_PARAMS = {
  minAnalysts: { min: 1, max: 20, label: 'Minimo de analistas cobrindo o ativo' },
  attractiveUpsidePct: { min: 5, max: 50, label: 'Potencial minimo ate o preco-alvo medio (%)' },
}

// Configuracao efetiva + identificador estavel dos parametros (gravado no historico).
export function resolveEngineConfig(user = {}) {
  const config = { ...ENGINE_CONFIG }
  const overrides = {}
  for (const [key, lim] of Object.entries(USER_PARAMS)) {
    const v = num(user?.[key])
    if (!Number.isFinite(v)) continue
    const clamped = Math.min(lim.max, Math.max(lim.min, Math.round(v)))
    if (clamped !== ENGINE_CONFIG[key]) overrides[key] = clamped
    config[key] = clamped
  }
  // requireBuy (padrao true): consenso MANTER com potencial suficiente so conta como
  // atrativo se o usuario desligar a exigencia. Consenso de VENDA nunca conta.
  config.requireBuy = user?.requireBuy !== false
  if (!config.requireBuy) overrides.requireBuy = false
  // moderado nunca passa do alto
  config.moderateUpsidePct = Math.min(config.moderateUpsidePct, config.attractiveUpsidePct)
  const paramsId = `${ENGINE_VERSION}:a${config.attractiveUpsidePct}-m${config.minAnalysts}${config.requireBuy ? '' : '-h'}`
  return { config, paramsId, overrides, isDefault: Object.keys(overrides).length === 0 }
}

// Documentacao viva das regras (exibida no detalhe tecnico e usada nos testes).
export const RULES = {
  'R01-SEM-PRECO': { order: 1, decision: DECISION.NO_DATA, summary: 'Sem cotacao valida para analise' },
  'R02-PROTECAO-ACIONADA': { order: 2, decision: DECISION.SELL, summary: 'Stop, trailing ou alvo do usuario atingido com cotacao valida para gatilho' },
  'R03-PROTECAO-PENDENTE': { order: 3, decision: DECISION.WAIT, summary: 'Protecao atingida no ultimo preco conhecido (ou na avaliacao anterior), sem cotacao valida para confirmar' },
  // Avaliada logo apos as protecoes (R02-R04) e antes dos analistas (R05).
  'R18-CADASTRO-INATIVO': { order: 4.5, decision: DECISION.NO_DATA, summary: 'Codigo com negociacao encerrada ou sem registro atual na CVM (nunca e oportunidade)' },
  'R04-TRAILING-NAO-VALIDADO': { order: 4, decision: DECISION.WAIT, summary: 'Trailing com maxima nao validada pode estar acionado' },
  'R05-ANALISTAS-SAIDA': { order: 5, decision: DECISION.SELL, summary: 'Consenso de venda E alvo medio muito abaixo do preco (sinais convergentes)' },
  'R06-ANALISTAS-NEGATIVO': { order: 6, decision: DECISION.REDUCE, summary: 'Consenso de venda E alvo medio abaixo do preco (sinais convergentes)' },
  'R07-CONCENTRACAO-EXCESSO': { order: 7, decision: DECISION.REDUCE, summary: 'Peso exato acima do limite de reducao' },
  'R08-REALIZACAO': { order: 8, decision: DECISION.REDUCE, summary: 'Pouco potencial restante segundo os analistas, com ganho relevante a proteger (lucro sozinho nao dispara)' },
  'R09-SEM-ANALISTAS': { order: 9, decision: DECISION.NO_DATA, summary: 'Sem dados ou cobertura de analistas para avaliar o ativo' },
  'R10-COMPRA-BLOQ-PROTECAO': { order: 10, decision: DECISION.WAIT, summary: 'Atrativo, mas ha protecao nao validada' },
  'R11-COMPRA-BLOQ-CONCENTRACAO': { order: 11, decision: DECISION.HOLD, summary: 'Atrativo, mas o peso ja esta no teto' },
  'R12-COMPRA-BLOQ-NAO-CONFIRMADA': { order: 12, decision: DECISION.WAIT, summary: 'Atrativo, mas a concentracao nao pode ser confirmada' },
  'R19-ANALISTAS-DESATUALIZADOS': { order: 12.5, decision: DECISION.WAIT, summary: 'Atrativo, mas a consulta aos analistas falhou e so ha o ultimo valor obtido (desatualizado)' },
  'R13-COMPRA-AGUARDA-MOMENTO': { order: 13, decision: DECISION.WAIT, summary: 'Atrativo em 12 meses, mas a alta recente foi forte demais (RSI esticado): entrada cara no curto prazo' },
  'R14-COMPRA': { order: 14, decision: DECISION.BUY, summary: 'Consenso e potencial atendem aos seus criterios e a carteira comporta (media de 50 pregoes e complementar)' },
  'R15-MANTER': { order: 15, decision: DECISION.HOLD, summary: 'Posicao sem gatilho de compra ou de saida' },
  'R16-SEM-OPORTUNIDADE': { order: 16, decision: DECISION.WAIT, summary: 'Fora da carteira, sem oportunidade fundamentada' },
  'R17-EVITAR-ENTRADA': { order: 17, decision: DECISION.WAIT, summary: 'Fora da carteira, analistas negativos: nao entrar' },
}

// --- utilitarios -------------------------------------------------------------

function num(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return NaN
  const n = Number(value)
  return Number.isFinite(n) ? n : NaN
}

const pos = (v) => (Number.isFinite(num(v)) && num(v) > 0 ? num(v) : NaN)

function brl(v) {
  if (!Number.isFinite(v)) return '-'
  return `R$ ${v.toFixed(2).replace('.', ',')}`
}

function pct(v, signed = true) {
  if (!Number.isFinite(v)) return '-'
  const s = Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1).replace('.', ',')
  return `${signed && v > 0 ? '+' : ''}${s}%`
}

// So a primeira letra: preserva siglas e valores (ex.: R$).
const lowerFirst = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t)

function level(key, label, reason, extra = {}) {
  return { level: key, label, reason, ...extra }
}

// Horizonte de cada dimensao (exibido junto da avaliacao).
export const DIMENSION_HORIZON = {
  attractiveness: '12 meses (preco-alvo dos analistas)',
  timing: 'Curto prazo (ultimos 50 pregoes)',
  fit: 'Gestao da carteira (peso atual)',
  risk: 'Posicao atual e proximos pregoes',
  protections: 'Imediato (regras suas)',
}

// --- dimensoes ---------------------------------------------------------------

function assessAttractiveness(input, price, cfg) {
  const a = input.analyst || {}
  if (!a.available) {
    const why = a.coverage === 'none'
      ? 'Sem cobertura de analistas na fonte (comum em FIIs)'
      : a.coverage === 'failed' ? 'Consulta aos analistas falhou' : 'Sem dados de analistas'
    return level('indeterminada', 'Nao avaliada', why, { available: false, coverageOk: false })
  }
  const count = num(a.analystsCount)
  const consensus = computeConsensus(a)
  const target = pos(a.targetMean)
  const upside = Number.isFinite(target) && Number.isFinite(price) ? (target / price - 1) * 100 : NaN
  const base = { available: true, consensus, analystsCount: count, targetMean: target, upsidePct: upside }

  if (!(count >= cfg.minAnalysts)) {
    return level('indeterminada', 'Nao avaliada', `Cobertura insuficiente: ${Number.isFinite(count) ? count : 0} analista(s), minimo ${cfg.minAnalysts}`, { ...base, coverageOk: false })
  }
  if (!Number.isFinite(upside) || !consensus.available) {
    return level('indeterminada', 'Nao avaliada', 'Sem preco-alvo ou consenso dos analistas', { ...base, coverageOk: false })
  }

  const label = consensus.label
  const sell = label === 'VENDA' || label === 'VENDA FORTE'
  const buy = label === 'COMPRA' || label === 'COMPRA FORTE' || (cfg.requireBuy === false && label === 'MANTER')
  const desc = `consenso ${label.toLowerCase()} de ${count} analistas, alvo medio ${brl(target)} (${pct(upside)})`
  const ok = { ...base, coverageOk: true, stale: a.stale === true }

  if (sell || upside < 0) return level('baixa', 'Baixa', desc, ok)
  if (buy && upside >= cfg.attractiveUpsidePct) return level('alta', 'Alta', desc, ok)
  if (upside >= cfg.moderateUpsidePct && !sell) return level('moderada', 'Moderada', desc, ok)
  return level('baixa', 'Baixa', desc, ok)
}

function assessTiming(input, price, cfg) {
  const h = input.history || {}
  if (!h.usable) {
    return level('indeterminado', 'Nao avaliado', `Historico insuficiente${h.reason ? ` (${h.reason})` : ''}`, { available: false })
  }
  const sma50 = pos(h.sma50)
  if (!Number.isFinite(sma50) || !Number.isFinite(price)) {
    return level('indeterminado', 'Nao avaliado', 'Media de 50 pregoes indisponivel', { available: false })
  }
  const rsi = num(h.rsi)
  const drop = num(h.dayChangePct)
  const vol = num(h.latestVolume)
  const avgVol = num(h.avgVolume)
  const extra = { available: true, sma50, rsi }

  if (price < sma50) {
    return level('desfavoravel', 'Desfavoravel', `Abaixo da media de 50 pregoes (${brl(sma50)}): tendencia de queda`, extra)
  }
  if (Number.isFinite(drop) && drop <= cfg.volumeDropPct && vol > 0 && avgVol > 0 && vol >= avgVol * cfg.volumeMultiplier) {
    return level('desfavoravel', 'Desfavoravel', `Queda de ${pct(drop)} com volume ${(vol / avgVol).toFixed(1).replace('.', ',')}x a media`, extra)
  }
  if (Number.isFinite(rsi) && rsi >= cfg.rsiStretched) {
    return level('esticado', 'Esticado', `RSI ${Math.round(rsi)}: alta forte e recente, entrada cara no curto prazo`, extra)
  }
  return level('favoravel', 'Favoravel', `Acima da media de 50 pregoes (${brl(sma50)})`, extra)
}

function assessFit(input) {
  if (input.context === 'watch') {
    return level('nao-se-aplica', 'Fora da carteira', 'Ativo fora da carteira: peso avaliado ao entrar', { available: false })
  }
  const c = input.concentration
  if (!c) return level('indeterminada', 'Nao avaliada', 'Concentracao nao avaliada', { available: false })
  const w = num(c.weightPct)
  const lim = input.limits || {}
  const weightTxt = c.kind === 'upper-bound' ? `ate ${pct(w, false)}` : pct(w, false)
  const extra = { available: c.kind !== 'unknown', weightPct: w, kind: c.kind }
  if (c.applies === false) return level('adequada', 'Adequada', c.reason || 'Carteira pequena: trava de concentracao nao se aplica', extra)
  if (c.kind === 'unknown') return level('indeterminada', 'Nao avaliada', c.reason || 'Peso desconhecido', extra)
  if (c.rebalance) return level('excesso', 'Excesso', `Pesa ${weightTxt} da carteira (limite de reducao ${lim.rebalanceWeight ?? '-'}%)`, extra)
  if (c.buyAllowed === false && c.kind === 'exact') return level('no-limite', 'No limite', `Pesa ${weightTxt} da carteira (teto para aportar ${lim.maxWeightToBuy ?? '-'}%)`, extra)
  if (c.buyAllowed === false) return level('nao-confirmada', 'Nao confirmada', c.reason || `Peso ${weightTxt}: nao confirmado`, extra)
  return level('adequada', 'Adequada', `Pesa ${weightTxt} da carteira (teto ${lim.maxWeightToBuy ?? '-'}%)`, extra)
}

// Estado de cada protecao configurada: armada, acionada (confirmada pela cotacao
// valida para gatilho), pendente (atingida em preco que nao vale para gatilho) ou
// nao validada (trailing com maxima em revisao).
function assessProtections(input, price) {
  const items = []
  if (input.context === 'watch' || !input.position) return items
  const p = input.position
  const q = input.quote || {}
  const valid = q.triggerValid === true
  const realtime = q.status === 'live'
  const state = (hit) => (!hit ? 'armada' : valid ? 'acionada' : 'pendente')

  const stopPct = pos(p.stopLossPct)
  const avg = pos(p.avgPrice)
  if (Number.isFinite(stopPct) && Number.isFinite(avg)) {
    const limit = avg * (1 - stopPct / 100)
    items.push({ key: 'stop', label: 'Stop loss', limit, state: state(price <= limit), distancePct: (price / limit - 1) * 100, realtime })
  }

  const trailPct = pos(p.trailingPct)
  if (Number.isFinite(trailPct)) {
    const t = input.trailing || {}
    if (t.reliable === false) {
      const candidates = [pos(t.storedHigh), pos(t.suggestedHigh)].filter(Number.isFinite)
      const couldFire = candidates.some((h) => price <= h * (1 - trailPct / 100))
      items.push({
        key: 'trailing', label: 'Trailing stop', limit: NaN, state: 'nao-validada', couldFire, realtime,
        note: t.reason || 'maxima em revisao', candidates: candidates.map((h) => h * (1 - trailPct / 100)),
      })
    } else {
      const high = pos(t.high)
      if (Number.isFinite(high)) {
        const limit = high * (1 - trailPct / 100)
        items.push({ key: 'trailing', label: 'Trailing stop', limit, state: state(price <= limit), distancePct: (price / limit - 1) * 100, high, realtime })
      } else {
        items.push({ key: 'trailing', label: 'Trailing stop', limit: NaN, state: 'armada', note: 'maxima comeca a ser registrada pela proxima cotacao valida', realtime })
      }
    }
  }

  const target = pos(p.sellTarget)
  if (Number.isFinite(target)) {
    items.push({ key: 'alvo', label: 'Preco-alvo de venda', limit: target, state: state(price >= target), distancePct: (target / price - 1) * 100, realtime })
  }
  return items
}

function assessData(input, attractiveness, timing) {
  const q = input.quote || {}
  const used = []
  const missing = []
  const delay = Number.isFinite(num(q.sourceDelayMin)) ? num(q.sourceDelayMin) : null

  if (Number.isFinite(num(q.price))) {
    used.push({
      key: 'cotacao',
      label: 'Cotacao',
      detail: `${brl(num(q.price))} · ${q.label || q.status || '-'}${delay && q.status !== 'delayed' ? ` (fonte com atraso de ~${delay} min)` : ''}${q.quoteTime ? ` · negocio em ${q.quoteTime}` : ''}${q.source ? ` · ${q.source}` : ''}`,
    })
  }
  if (q.analysisValid !== true) missing.push('cotacao valida para analise')
  else if (q.triggerValid !== true) missing.push(`cotacao valida para gatilho (${q.label || q.status})`)
  if (q.calendarEstimated) missing.push('calendario oficial da B3 para este ano (horario estimado)')

  const h = input.history || {}
  if (h.usable) used.push({ key: 'historico', label: 'Historico', detail: `${h.sessions ?? '-'} pregoes ate ${h.lastSessionKey ?? '-'}` })
  else missing.push(`historico de precos${h.reason ? ` (${h.reason})` : ''}`)

  const a = input.analyst || {}
  if (a.available) {
    used.push({ key: 'analistas', label: 'Analistas', detail: `${num(a.analystsCount) || 0} analistas${a.fetchedAt ? ` · consultado em ${a.fetchedAt}` : ''}${a.stale ? ' (desatualizado: a ultima consulta falhou)' : ''}${a.source ? ` · ${a.source}` : ''}` })
    if (a.stale) missing.push('consulta atual aos analistas')
    if (attractiveness.coverageOk === false) missing.push('cobertura minima de analistas')
  } else {
    missing.push(a.coverage === 'none' ? 'cobertura de analistas (a fonte nao tem recomendacoes para este ativo)' : 'dados de analistas')
  }

  if (input.context !== 'watch' && input.concentration && input.concentration.kind === 'upper-bound') {
    missing.push('cotacao de todos os ativos (peso exato na carteira)')
  }
  if (input.context !== 'watch' && input.trailing && input.trailing.reliable === false && pos(input.position?.trailingPct)) {
    missing.push('maxima do trailing validada')
  }

  const lvl = q.analysisValid !== true ? 'insuficiente' : missing.length ? 'parcial' : 'completa'
  const label = { insuficiente: 'Insuficiente', parcial: 'Parcial', completa: 'Completa' }[lvl]
  return { level: lvl, label, reason: missing.length ? `Faltam: ${missing.join('; ')}` : 'Cotacao, historico e analistas disponiveis', used, missing }
}

function assessRisk(input, { protections, attractiveness, timing, fit }, cfg) {
  const severe = []
  const moderate = []
  for (const p of protections) {
    if (p.state === 'acionada') severe.push(`${p.label} acionado`)
    if (p.state === 'pendente') severe.push(`${p.label} possivelmente atingido`)
    if (p.state === 'nao-validada' && p.couldFire) severe.push(`${p.label} pode estar acionado (maxima nao validada)`)
    else if (p.state === 'nao-validada') moderate.push(`${p.label} sem maxima validada`)
    if (p.state === 'armada' && Number.isFinite(p.distancePct) && p.key !== 'alvo' && p.distancePct <= cfg.nearProtectionPct) {
      moderate.push(`preco a ${pct(p.distancePct, false)} do ${p.label.toLowerCase()}`)
    }
  }
  const lbl = attractiveness.consensus?.label
  if (attractiveness.coverageOk && (lbl === 'VENDA FORTE' || attractiveness.upsidePct <= cfg.strongNegativeUpsidePct)) severe.push('analistas apontam queda relevante')
  else if (attractiveness.level === 'baixa' && attractiveness.coverageOk) moderate.push('analistas sem potencial de alta')
  if (timing.level === 'desfavoravel') moderate.push(lowerFirst(timing.reason.split(':')[0]))
  if (fit.level === 'excesso' || fit.level === 'no-limite') moderate.push('concentracao elevada na carteira')

  const unknown = []
  if (attractiveness.level === 'indeterminada') unknown.push('analistas')
  if (timing.level === 'indeterminado') unknown.push('tendencia')

  if (severe.length) return level('alto', 'Alto', severe.join('; '), { factors: [...severe, ...moderate] })
  if (moderate.length) return level('moderado', 'Moderado', moderate.join('; '), { factors: moderate })
  if (unknown.length) return level('nao-avaliado', 'Nao avaliado', `Sem dados para avaliar: ${unknown.join(', ')}`, { factors: [] })
  return level('baixo', 'Baixo', 'Nenhum risco relevante identificado com os dados disponiveis', { factors: [] })
}

function buildFactors(input, price, { attractiveness, timing, fit, protections }, cfg) {
  const favorable = []
  const contrary = []
  const lblC = attractiveness.consensus?.label
  const negC = lblC === 'VENDA' || lblC === 'VENDA FORTE'
  if (attractiveness.coverageOk && negC !== (attractiveness.upsidePct < 0)) {
    contrary.push(negC
      ? 'Sinal isolado: consenso de venda, mas alvo medio ainda acima do preco (sem convergencia para ordem de saida)'
      : 'Sinal isolado: alvo medio abaixo do preco, mas o consenso nao e de venda (sem convergencia para ordem de saida)')
  }
  if (attractiveness.level === 'alta') favorable.push(`Analistas: ${attractiveness.reason}`)
  else if (attractiveness.level === 'moderada') favorable.push(`Analistas: ${attractiveness.reason} (potencial moderado)`)
  else if (attractiveness.level === 'baixa') contrary.push(`Analistas: ${attractiveness.reason}`)

  if (timing.level === 'favoravel') favorable.push(`Tendencia: ${timing.reason}`)
  else if (timing.level === 'desfavoravel' || timing.level === 'esticado') contrary.push(`Tendencia (complementar): ${timing.reason}`)

  const rsi = num(input.history?.rsi)
  if (input.history?.usable && Number.isFinite(rsi) && rsi <= cfg.rsiDepressed) {
    contrary.push(`RSI ${Math.round(rsi)}: queda forte recente (RSI baixo nao e sinal de compra)`)
  }

  if (fit.level === 'adequada' && input.context !== 'watch') favorable.push(`Carteira: ${fit.reason}`)
  else if (['excesso', 'no-limite', 'nao-confirmada'].includes(fit.level)) contrary.push(`Carteira: ${fit.reason}`)

  const buyMore = pos(input.position?.buyMorePrice)
  if (input.context !== 'watch' && Number.isFinite(buyMore) && price <= buyMore) {
    favorable.push(`Preco na sua faixa de recompra (${brl(buyMore)}) — contexto, nao motivo de compra sozinho`)
  }
  const pnl = num(input.position?.pnlPct)
  if (input.context !== 'watch' && Number.isFinite(pnl) && pnl < 0) {
    contrary.push(`Posicao com prejuizo de ${pct(pnl, false)} (estar abaixo do preco medio nao e motivo de compra)`)
  }
  for (const p of protections) {
    if (p.state === 'armada' && Number.isFinite(p.distancePct) && p.key !== 'alvo' && p.distancePct <= cfg.nearProtectionPct) {
      contrary.push(`${p.label} a ${pct(p.distancePct, false)} de distancia (${brl(p.limit)})`)
    }
  }
  return { favorable, contrary }
}

const HORIZON = {
  protection: 'Imediato — protecao configurada por voce',
  analysts: '12 meses — horizonte do preco-alvo dos analistas',
  timing: 'Curto prazo — tendencia dos ultimos 50 pregoes',
  portfolio: 'Gestao da carteira — limites de concentracao',
  data: 'Ate os dados normalizarem',
}

// --- decisao -----------------------------------------------------------------

function nearestArmed(protections) {
  const armed = protections.filter((p) => p.state === 'armada' && Number.isFinite(p.limit) && p.key !== 'alvo')
  armed.sort((a, b) => a.distancePct - b.distancePct)
  return armed[0] || null
}

function protectionConditions(protections) {
  const out = []
  const near = nearestArmed(protections)
  if (near) out.push(`Preco atingir ${near.label.toLowerCase()} em ${brl(near.limit)} -> VENDER`)
  const target = protections.find((p) => p.key === 'alvo' && p.state === 'armada')
  if (target) out.push(`Preco atingir seu alvo de venda ${brl(target.limit)} -> VENDER`)
  return out
}

function decide(input, price, dims, cfg) {
  const { attractiveness: att, timing, fit, protections, data } = dims
  const watch = input.context === 'watch'
  const q = input.quote || {}
  const rule = (id, headline, horizon, conditions = []) => ({ id, decision: RULES[id].decision, headline, horizon, conditions })

  const order = ['stop', 'trailing', 'alvo']
  const pendingHeadline = (pending, where) => {
    const sellSide = pending.key === 'alvo'
    const cmp = sellSide ? `${brl(price)} >= alvo ${brl(pending.limit)}` : `${brl(price)} vs limite ${brl(pending.limit)}`
    return `${pending.label} possivelmente atingido ${where} (${cmp}): aguardando negocio do pregao atual para confirmar`
  }
  const pendingConditions = (pending) => (pending.key === 'alvo'
    ? [`Negocio do pregao atual a partir de ${brl(pending.limit)} -> VENDER (realizar no seu alvo)`, `Negocio abaixo de ${brl(pending.limit)} -> alvo ainda nao atingido`]
    : [`Negocio do pregao atual abaixo de ${brl(pending.limit)} -> VENDER`, `Negocio do pregao atual acima de ${brl(pending.limit)} -> protecao deixa de valer`])

  // 1. Dados minimos — sem esconder protecao critica ja identificada
  if (q.analysisValid !== true) {
    if (!watch) {
      const pending = protections.filter((p) => p.state === 'pendente').sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))[0]
      if (pending && Number.isFinite(price)) {
        return rule('R03-PROTECAO-PENDENTE', pendingHeadline(pending, `na ultima cotacao conhecida (${q.label || 'desatualizada'})`), HORIZON.protection,
          [...pendingConditions(pending), 'Cotacao valida voltar (nova tentativa automatica a cada atualizacao)'])
      }
      const prev = input.previous
      const prevKeys = Array.isArray(prev?.protections) ? prev.protections.filter((k) => order.includes(k)) : []
      if (prevKeys.length) {
        const labels = { stop: 'Stop loss', trailing: 'Trailing stop', alvo: 'Preco-alvo de venda' }
        return rule('R03-PROTECAO-PENDENTE',
          `${labels[prevKeys[0]]} identificado na avaliacao anterior${prev.at ? ` (${prev.at})` : ''} e sem cotacao valida agora para confirmar: confira o preco na corretora`,
          HORIZON.protection, ['Cotacao valida voltar (nova tentativa automatica a cada atualizacao)'])
      }
    }
    return rule('R01-SEM-PRECO', `Sem cotacao valida para analise (${q.label || 'indisponivel'}): nenhuma recomendacao ate os dados normalizarem. Nova tentativa automatica a cada atualizacao`, HORIZON.data,
      ['Cotacao do ativo voltar a ser obtida com horario confiavel'])
  }

  if (!watch) {
    // 2. Protecoes validas
    const fired = protections.filter((p) => p.state === 'acionada').sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))[0]
    if (fired) {
      const how = fired.realtime ? 'confirmado em tempo real' : `identificado com cotacao atrasada (~${q.sourceDelayMin ?? 15} min): confirme o preco na corretora`
      const what = fired.key === 'alvo'
        ? `Seu preco-alvo de venda ${brl(fired.limit)} foi atingido (${brl(price)})`
        : `${fired.label} acionado: ${brl(price)} abaixo do seu limite de ${brl(fired.limit)}`
      return rule('R02-PROTECAO-ACIONADA', `${what} — ${how}`, HORIZON.protection,
        ['A protecao e uma regra sua: para manter a posicao, revise o limite configurado'])
    }
    // 3. Protecoes pendentes
    const pending = protections.filter((p) => p.state === 'pendente').sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))[0]
    if (pending) {
      const where = q.status === 'previous-close' ? 'no fechamento anterior' : `no ultimo preco conhecido (${q.label || q.status})`
      return rule('R03-PROTECAO-PENDENTE', pendingHeadline(pending, where), HORIZON.protection, pendingConditions(pending))
    }
    // 4. Trailing nao validado que pode estar acionado
    const unverified = protections.find((p) => p.state === 'nao-validada' && p.couldFire)
    if (unverified) {
      return rule('R04-TRAILING-NAO-VALIDADO',
        `Trailing stop pode estar acionado, mas a maxima guardada nao foi validada (${unverified.note}): revise antes de decidir`,
        HORIZON.protection, ['Confirmar ou corrigir a maxima do trailing (aba Alertas)'])
    }
  }

  // 4b. Cadastro (CVM/eventos com fonte): codigo inativo nao recebe recomendacao.
  // So com evidencia valida (registry nulo = sem informacao, nada muda). Protecoes vem antes.
  const reg = input.registry
  if (reg && (reg.status === 'encerrado' || reg.status === 'sem-registro-atual')) {
    const what = reg.status === 'encerrado' ? 'Negociacao encerrada' : 'Codigo sem registro atual na CVM'
    const succ = Array.isArray(reg.successors) && reg.successors.length ? ` Possivel codigo atual: ${reg.successors.join(', ')} (confirme a relacao de troca).` : ''
    const tail = watch ? ' Nao e oportunidade de compra.' : ' A posicao nao e alterada automaticamente: confirme na corretora e atualize o codigo se for o caso.'
    return rule('R18-CADASTRO-INATIVO', `${what}${reg.note ? `: ${reg.note}` : ''}.${succ}${tail}`, HORIZON.data,
      [reg.successors?.length ? `Acompanhar ${reg.successors.join(', ')} no lugar deste codigo` : 'Cadastro da CVM voltar a mostrar o codigo ativo'])
  }

  // 5. Riscos apontados pelos analistas
  if (att.coverageOk) {
    const lbl = att.consensus.label
    const negConsensus = lbl === 'VENDA' || lbl === 'VENDA FORTE'
    // Fora da carteira basta um sinal negativo para nao entrar (AGUARDAR, nunca venda).
    if (watch && (negConsensus || att.upsidePct <= cfg.strongNegativeUpsidePct)) {
      return rule('R17-EVITAR-ENTRADA', `Nao recomendado para entrada: ${att.reason}`, HORIZON.analysts, ['Consenso dos analistas melhorar', 'Alvo medio voltar acima do preco'])
    }
    // Posicao: ordem de saida so com sinais convergentes (consenso negativo E alvo abaixo).
    if (negConsensus && att.upsidePct <= cfg.strongNegativeUpsidePct) {
      if (watch) {
        return rule('R17-EVITAR-ENTRADA', `Nao recomendado para entrada: ${att.reason}`, HORIZON.analysts, ['Consenso dos analistas melhorar', 'Alvo medio voltar acima do preco'])
      }
      return rule('R05-ANALISTAS-SAIDA', `Analistas apontam queda relevante (consenso e alvo convergem): ${att.reason}`, HORIZON.analysts,
        ['Consenso dos analistas melhorar', `Alvo medio voltar acima do preco atual (${brl(price)})`])
    }
    if (negConsensus && att.upsidePct < 0) {
      if (watch) {
        return rule('R17-EVITAR-ENTRADA', `Nao recomendado para entrada: ${att.reason}`, HORIZON.analysts, ['Consenso dos analistas melhorar', 'Alvo medio voltar acima do preco'])
      }
      return rule('R06-ANALISTAS-NEGATIVO', `Analistas sem potencial de alta (consenso e alvo convergem): ${att.reason}. Reduzir limita a exposicao`, HORIZON.analysts,
        ['Consenso deixar de ser venda e alvo medio voltar acima do preco -> MANTER', ...protectionConditions(protections)])
    }
  }

  if (!watch) {
    // 6. Concentracao
    if (fit.level === 'excesso') {
      return rule('R07-CONCENTRACAO-EXCESSO', `Posicao concentrada demais: ${fit.reason}. Realizar parte reequilibra o risco`, HORIZON.portfolio,
        [`Peso cair abaixo de ${input.limits?.rebalanceWeight ?? '-'}% -> MANTER`])
    }
    // 7. Realizacao
    const pnl = num(input.position?.pnlPct)
    if (att.coverageOk && Number.isFinite(pnl) && pnl >= cfg.realizeProfitPct && att.upsidePct <= cfg.realizeMaxUpsidePct) {
      return rule('R08-REALIZACAO', `Pouco potencial restante segundo os analistas (alvo medio ${pct(att.upsidePct)}), com lucro de ${pct(pnl)} a proteger: realizar parte`, HORIZON.analysts,
        [`Alvo medio dos analistas subir acima de ${pct(cfg.realizeMaxUpsidePct)} do preco -> MANTER`, ...protectionConditions(protections)])
    }
  }

  // 8. Sem base para avaliar o ativo
  if (att.level === 'indeterminada') {
    const extra = !watch && protections.length ? ' Suas protecoes seguem monitoradas.' : ''
    return rule('R09-SEM-ANALISTAS', `${att.reason}: sem base para recomendar compra ou venda.${extra}`, HORIZON.data,
      [`Dados de pelo menos ${cfg.minAnalysts} analistas disponiveis`, ...protectionConditions(protections)])
  }

  // 9. Caminho de compra
  if (att.level === 'alta') {
    const head = `Atrativo (${att.reason})`
    if (!watch) {
      const trailingReview = protections.find((p) => p.state === 'nao-validada')
      if (trailingReview) {
        return rule('R10-COMPRA-BLOQ-PROTECAO', `${head}, mas o trailing stop esta sem maxima validada: aumento de posicao bloqueado ate a revisao`, HORIZON.protection,
          ['Confirmar ou corrigir a maxima do trailing (aba Alertas)'])
      }
      if (fit.level === 'no-limite') {
        return rule('R11-COMPRA-BLOQ-CONCENTRACAO', `${head}, mas ${fit.reason.charAt(0).toLowerCase()}${fit.reason.slice(1)}: manter sem aumentar`, HORIZON.portfolio,
          [`Peso cair abaixo de ${input.limits?.maxWeightToBuy ?? '-'}% -> pode voltar a COMPRAR`, ...protectionConditions(protections)])
      }
      if (fit.level === 'nao-confirmada' || fit.level === 'indeterminada') {
        return rule('R12-COMPRA-BLOQ-NAO-CONFIRMADA', `${head}, mas a concentracao nao pode ser confirmada (${fit.reason}): aguardar as cotacoes atualizarem`, HORIZON.portfolio,
          ['Cotacoes de todos os ativos atualizarem'])
      }
    }
    // Compra nunca se apoia em consulta que falhou (ultimo valor bom, desatualizado).
    if (att.stale) {
      return rule('R19-ANALISTAS-DESATUALIZADOS', `${head}, mas a ultima consulta aos analistas falhou e este e o valor anterior${input.analyst?.fetchedAt ? ` (consultado em ${input.analyst.fetchedAt})` : ''}: aguardar nova consulta`, HORIZON.data,
        ['Nova consulta aos analistas confirmar os dados (automatico a cada atualizacao)'])
    }
    // So a alta recente forte demais (RSI esticado) segura a compra; a media de 50
    // pregoes e informacao complementar, nunca bloqueio obrigatorio.
    if (timing.level === 'esticado') {
      const scope = watch ? 'entrar' : 'aumentar a posicao'
      return rule('R13-COMPRA-AGUARDA-MOMENTO', `${head}, mas ${lowerFirst(timing.reason)}. Isso afeta o curto prazo, nao a avaliacao de 12 meses: aguardar para ${scope}`, HORIZON.timing,
        [`RSI voltar abaixo de ${cfg.rsiStretched} -> COMPRAR`, ...(watch ? [] : protectionConditions(protections))])
    }
    const note = timing.level === 'favoravel'
      ? ` Tendencia: ${lowerFirst(timing.reason)}.`
      : timing.level === 'desfavoravel'
        ? ` Complemento: ${lowerFirst(timing.reason)} (curto prazo; nao bloqueia).`
        : ''
    return rule('R14-COMPRA', `${head}.${note}`, HORIZON.analysts,
      [`Consenso perder o vies comprador ou potencial cair abaixo de +${cfg.attractiveUpsidePct}% -> deixa de ser compra`,
        ...(watch ? [] : protectionConditions(protections))])
  }

  // 10. Demais casos
  const buyCond = `Potencial de pelo menos +${cfg.attractiveUpsidePct}% com consenso de compra${cfg.requireBuy ? '' : ' ou manter'} -> COMPRAR`
  if (watch) {
    return rule('R16-SEM-OPORTUNIDADE', `Sem oportunidade fundamentada agora: atratividade ${att.label.toLowerCase()} (${att.reason})`, HORIZON.analysts,
      [buyCond])
  }
  return rule('R15-MANTER', `Sem gatilho de compra ou de saida: atratividade ${att.label.toLowerCase()} (${att.reason})`, HORIZON.analysts,
    [buyCond, ...protectionConditions(protections)])
}

// --- Nota de atratividade (0-100) ------------------------------------------------
// Complementa a decisao; nunca a substitui. Mesma funcao para todas as telas (sai de
// evaluate). Nao e probabilidade de lucro: mede atratividade pelos criterios abaixo.
//
// Componentes (cada um 0-100), sem contar o mesmo fator duas vezes:
//  C 35% consenso      media da distribuicao (-2 venda forte .. +2 compra forte) por faixas:
//                      venda forte 0, venda 0-35, manter 35-65, compra 65-100, compra forte 100
//  U 30% potencial     alvo medio / cotacao, com TETO em +30% (potencial maior nao soma) e
//                      coerencia: consenso manter vale no maximo como +15% (70); venda, 30;
//                      acima de +50% com consenso pouco coeso (conviccao < 65), no maximo 70
//  R 15% confiabilidade conviccao do consenso: no de analistas, concordancia, dispersao dos alvos
//  T 10% tendencia     cotacao x media de 50 pregoes; RSI esticado limita
//  V 10% volatilidade  desvio dos retornos diarios (60 pregoes), anualizado
// T e V faltando: pesos redistribuidos entre os presentes (informado). C, U e R sao
// obrigatorios: sem analistas atuais e suficientes -> Sem nota (nunca zero inventado).
// Tetos pelas regras do motor: VENDER <= 29; REDUZIR ou risco alto <= 49;
// protecao pendente/nao validada ou concentracao nao confirmada <= 69.
export const SCORE_VERSION = '1'

export const SCORE_WEIGHTS = { consensus: 35, upside: 30, reliability: 15, trend: 10, volatility: 10 }

export const SCORE_BANDS = [
  { min: 90, label: 'Excelente', tone: 'top' },
  { min: 80, label: 'Muito atrativo', tone: 'high' },
  { min: 70, label: 'Atrativo', tone: 'good' },
  { min: 50, label: 'Moderado', tone: 'mid' },
  { min: 30, label: 'Pouco atrativo', tone: 'low' },
  { min: 0, label: 'Desfavoravel', tone: 'bad' },
]

export function scoreBand(value) {
  if (!Number.isFinite(value)) return { label: 'Sem nota', tone: 'none' }
  return SCORE_BANDS.find((b) => value >= b.min)
}

// Interpolacao linear por faixas [[x, y], ...] (fora das pontas: valor da ponta).
function piecewise(x, pts) {
  if (x <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i += 1) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1]
      const [x1, y1] = pts[i]
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)
    }
  }
  return pts[pts.length - 1][1]
}

const CONSENSUS_CURVE = [[-1.5, 0], [-0.5, 35], [0.5, 65], [1.5, 100]]
const UPSIDE_CURVE = [[-20, 0], [0, 30], [15, 70], [30, 100]]
const TREND_CURVE = [[-10, 0], [0, 50], [10, 100]]
const VOL_CURVE = [[20, 100], [40, 50], [70, 0]]
// A nota mede o ATIVO (comparavel entre ativos): protecoes, trailing, concentracao e
// demais dados da posicao pesam so na sugestao do app. Teto apenas por risco do proprio ativo.
const ASSET_RISK_CAP = 49

function noScore(reason, unavailable = []) {
  return { version: SCORE_VERSION, value: null, label: 'Sem nota', tone: 'none', reason, components: [], favorable: [], contrary: [], unavailable, cap: null, sources: [] }
}

function scoreAttractiveness(input, price, { attractiveness, timing }, cfg) {
  const a = input.analyst || {}
  const h = input.history || {}
  const unavailable = []
  if (input.quote?.analysisValid !== true) return noScore('Sem cotacao valida para analise.')
  if (!a.available) return noScore(a.coverage === 'none' ? 'Sem cobertura de analistas na fonte (comum em FIIs): nota nao e gerada.' : 'Sem dados de analistas (consulta falhou).')
  if (a.stale) return noScore(`Consulta aos analistas desatualizada (ultima consulta valida${a.fetchedAt ? ` em ${a.fetchedAt}` : ''}): a nota so e mostrada com dados atuais.`)
  if (!attractiveness.coverageOk) return noScore(`${attractiveness.reason}.`)
  const reg = input.registry
  if (reg && (reg.status === 'encerrado' || reg.status === 'sem-registro-atual')) return noScore(reg.status === 'encerrado' ? 'Negociacao encerrada: ativo sem nota.' : 'Codigo sem registro atual na CVM: ativo sem nota.')

  const cons = attractiveness.consensus
  const upside = attractiveness.upsidePct
  const comps = []
  const favorable = []
  const contrary = []
  const add = (key, label, score, detail) => comps.push({ key, label, weight: SCORE_WEIGHTS[key], score: Math.round(score), available: true, detail })

  // C - consenso (so a distribuicao/media das recomendacoes)
  const c = piecewise(cons.score, CONSENSUS_CURVE)
  add('consensus', 'Consenso dos analistas', c, `${cons.label.toLowerCase()} (media ${cons.score.toFixed(2).replace('.', ',')} numa escala de -2 a +2)`)
  if (c >= 70) favorable.push(`Consenso de ${cons.label.toLowerCase()}`)
  else if (c < 50) contrary.push(`Consenso de ${cons.label.toLowerCase()}`)

  // U - potencial (teto em +30%: potencial maior nao aumenta a nota)
  let u = piecewise(upside, UPSIDE_CURVE)
  const notes = []
  if (upside > 30) notes.push('acima de +30% conta como +30%')
  const sellSide = cons.label === 'VENDA' || cons.label === 'VENDA FORTE'
  if (sellSide && u > 30) { u = 30; notes.push('limitado: consenso de venda') }
  else if (cons.label === 'MANTER' && u > 70) { u = 70; notes.push('limitado a +15%: consenso manter') }
  if (upside > 50 && cons.conviction < 65 && u > 70) { u = 70; notes.push('limitado a +15%: potencial atipico com consenso pouco coeso') }
  add('upside', 'Potencial ate o alvo medio', u, `${pct(upside)} ate ${brl(attractiveness.targetMean)}${notes.length ? ` (${notes.join('; ')})` : ''}`)
  if (upside >= 15) favorable.push(`Potencial de ${pct(upside)} ate o alvo medio`)
  else if (upside < 5) contrary.push(upside < 0 ? `Alvo medio abaixo da cotacao (${pct(upside)})` : `Pouco potencial (${pct(upside)})`)
  if (upside > 50) contrary.push(`Potencial atipico (${pct(upside)}): o alvo pode estar defasado; nao aumenta a nota alem de +30%`)

  // R - confiabilidade do consenso (conviccao de lib/consensus.js)
  const k = cons.components || {}
  add('reliability', 'Confiabilidade do consenso', cons.conviction, `${k.analystsCount ?? '-'} analistas · ${Math.round((k.agreement ?? 0) * 100)}% no mesmo sentido${k.hasTargets ? ` · alvos de ${brl(k.targetLow)} a ${brl(k.targetHigh)}` : ' · sem faixa de alvos'}`)
  if (cons.conviction >= 65) favorable.push('Consenso amplo e coeso')
  else if (cons.conviction < 40) contrary.push(`Consenso pouco confiavel (${k.analystsCount ?? 0} analistas, opinioes ou alvos divergentes)`)

  // T - tendencia
  const sma50 = pos(h.sma50)
  if (h.usable && Number.isFinite(sma50) && Number.isFinite(price)) {
    const d = (price / sma50 - 1) * 100
    let t = piecewise(d, TREND_CURVE)
    const rsi = num(h.rsi)
    let detail = `${pct(d)} em relacao a media de 50 pregoes (${brl(sma50)})`
    if (Number.isFinite(rsi) && rsi >= 70) { t = Math.min(t, 40); detail += ` · RSI ${Math.round(rsi)} (esticado)` }
    if (timing.level === 'desfavoravel' && d >= 0) { t = Math.min(t, 20); detail += ` · ${lowerFirst(timing.reason)}` }
    add('trend', 'Tendencia recente', t, detail)
    if (t >= 70) favorable.push('Tendencia de alta (acima da media de 50 pregoes)')
    else if (t < 40) contrary.push(Number.isFinite(rsi) && rsi >= 70 ? 'Alta recente forte demais (RSI esticado)' : 'Tendencia de queda (abaixo da media de 50 pregoes)')
  } else {
    unavailable.push(`Tendencia: ${h.usable ? 'media de 50 pregoes indisponivel' : `historico insuficiente${h.reason ? ` (${h.reason})` : ''}`}`)
  }

  // V - volatilidade
  const vol = num(h.volatilityPct)
  if (h.usable && Number.isFinite(vol)) {
    const v = piecewise(vol, VOL_CURVE)
    add('volatility', 'Risco e volatilidade', v, `volatilidade de ${pct(vol, false)} ao ano (ultimos 60 pregoes)`)
    if (vol <= 25) favorable.push(`Volatilidade baixa (${pct(vol, false)} ao ano)`)
    else if (vol >= 45) contrary.push(`Volatilidade elevada (${pct(vol, false)} ao ano)`)
  } else {
    unavailable.push('Volatilidade: historico insuficiente')
  }

  const wSum = comps.reduce((acc, x) => acc + x.weight, 0)
  const raw = comps.reduce((acc, x) => acc + x.weight * x.score, 0) / wSum
  for (const x of comps) x.effectiveWeight = Math.round((x.weight / wSum) * 1000) / 10

  // Teto: so risco inerente ao ativo (analistas apontam queda relevante).
  const cap = cons.label === 'VENDA FORTE' || upside <= cfg.strongNegativeUpsidePct
    ? { max: ASSET_RISK_CAP, why: `analistas apontam queda relevante do ativo (consenso ${cons.label.toLowerCase()}, alvo medio ${pct(upside)})` }
    : null
  const missingKeys = ['trend', 'volatility'].filter((k) => !comps.some((x) => x.key === k))
  if (missingKeys.length) unavailable.unshift(`Avaliacao parcial: ${comps.length} de 5 criterios; o peso de ${missingKeys.map((k) => (k === 'trend' ? 'tendencia' : 'volatilidade')).join(' e ')} foi redistribuido entre os disponiveis. Nao equivale a uma nota completa.`)
  let value = Math.round(raw)
  const capped = cap && value > cap.max
  if (capped) value = cap.max
  const band = scoreBand(value)

  return {
    version: SCORE_VERSION,
    value,
    raw: Math.round(raw),
    label: band.label,
    tone: band.tone,
    reason: '',
    partial: comps.length < 5,
    criteria: comps.length,
    components: comps,
    favorable,
    contrary: capped ? [`Nota limitada a ${cap.max}: ${cap.why}`, ...contrary] : contrary,
    unavailable,
    cap: capped ? cap : null,
    sources: [
      `Analistas: ${a.source || 'fonte nao informada'}${a.fetchedAt ? `, consultado em ${a.fetchedAt}` : ''} (data da consulta, nao da publicacao)`,
      ...(h.usable ? [`Precos: historico diario ate ${h.lastSessionKey || '-'} (${h.sessions ?? '-'} pregoes)`] : []),
    ],
  }
}

// --- API ---------------------------------------------------------------------

// input: {
//   ticker, context: 'position' | 'watch',
//   quote: { price, status, label, analysisValid, triggerValid, quoteTime, source, sourceDelayMin, calendarEstimated },
//   history: { usable, status, reason, sma50, rsi, dayChangePct, latestVolume, avgVolume, sessions, lastSessionKey },
//   analyst: { available, analystsCount, targetMean, targetMin, targetMax, distribution, recommendationRaw, fetchedAt, source },
//   position: { quantity, avgPrice, pnlPct, buyMorePrice, stopLossPct, trailingPct, sellTarget } | null,
//   trailing: { reliable, status, high, storedHigh, suggestedHigh, reason } | null,
//   concentration: { weightPct, kind, buyAllowed, rebalance, applies, reason } | null,
//   limits: { maxWeightToBuy, rebalanceWeight },
// }
export function evaluate(rawInput, config = ENGINE_CONFIG, paramsId = null) {
  const input = { ...rawInput, context: rawInput?.context === 'watch' ? 'watch' : 'position' }
  const price = num(input.quote?.price)
  const attractiveness = assessAttractiveness(input, price, config)
  const timing = assessTiming(input, price, config)
  const fit = assessFit(input)
  const protections = assessProtections(input, price)
  const risk = assessRisk(input, { protections, attractiveness, timing, fit }, config)
  const data = assessData(input, attractiveness, timing)
  const { favorable, contrary } = buildFactors(input, price, { attractiveness, timing, fit, protections }, config)
  const r = decide(input, price, { attractiveness, timing, fit, protections, data }, config)

  return {
    engineVersion: ENGINE_VERSION,
    paramsId: paramsId || resolveEngineConfig().paramsId,
    ticker: String(input.ticker || ''),
    context: input.context,
    ruleId: r.id,
    decision: r.decision,
    headline: r.headline,
    horizon: r.horizon,
    conditions: [...new Set(r.conditions)],
    favorable,
    contrary,
    // Avaliacao geral do ativo x avaliacao da posicao do usuario.
    asset: { attractiveness: { ...attractiveness, horizon: DIMENSION_HORIZON.attractiveness }, timing: { ...timing, horizon: DIMENSION_HORIZON.timing } },
    horizons: DIMENSION_HORIZON,
    position: input.context === 'watch' ? null : { fit, protections, risk },
    risk,
    data,
    protections: {
      triggered: protections.filter((p) => p.state === 'acionada').map((p) => p.key),
      pending: protections.filter((p) => p.state === 'pendente').map((p) => p.key),
      unverified: protections.filter((p) => p.state === 'nao-validada').map((p) => p.key),
      items: protections,
    },
    upsidePct: attractiveness.upsidePct ?? NaN,
    score: scoreAttractiveness(input, price, { attractiveness, timing }, config),
  }
}

// Ordem de relevancia para listas (o que pede atencao primeiro).
export function relevance(result) {
  const byRule = {
    'R02-PROTECAO-ACIONADA': 0, 'R03-PROTECAO-PENDENTE': 1, 'R04-TRAILING-NAO-VALIDADO': 2,
    'R05-ANALISTAS-SAIDA': 3, 'R06-ANALISTAS-NEGATIVO': 4, 'R07-CONCENTRACAO-EXCESSO': 5, 'R08-REALIZACAO': 6,
    'R14-COMPRA': 7, 'R10-COMPRA-BLOQ-PROTECAO': 8, 'R12-COMPRA-BLOQ-NAO-CONFIRMADA': 9, 'R19-ANALISTAS-DESATUALIZADOS': 9.5, 'R13-COMPRA-AGUARDA-MOMENTO': 10,
    'R11-COMPRA-BLOQ-CONCENTRACAO': 11, 'R01-SEM-PRECO': 12, 'R09-SEM-ANALISTAS': 13, 'R17-EVITAR-ENTRADA': 14,
    'R15-MANTER': 15, 'R16-SEM-OPORTUNIDADE': 16,
  }
  return byRule[result?.ruleId] ?? 99
}
