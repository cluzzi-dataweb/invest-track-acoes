// Validacao da maxima do trailing stop contra o historico real. Puro.
//
// Problema: versoes antigas gravavam o PRECO MEDIO como cotacao quando a fonte
// falhava, e a maxima do trailing podia subir para esse valor. Uma maxima falsa
// dispara (ou impede) o trailing indevidamente.
//
// Regras:
// - So corrige automaticamente com evidencia: historico completo (sem lacunas,
//   em dia) cobrindo todo o periodo desde a ativacao, e valor impossivel nesse periodo.
// - Desdobramento/grupamento posterior a ativacao explica o valor -> ajusta pela proporcao.
// - Sem cobertura completa, nada e sobrescrito: plausivel se o valor cabe no que o
//   ativo negociou; senao, revisao manual (e o trailing nao dispara).

import { cleanHistory, historyStatus } from './marketData.js'
import { brtDateKey } from './b3Calendar.js'

export const TRAILING_STATUS = {
  NONE: 'none', // nada guardado e nada a semear
  SEEDED: 'seeded', // criada a partir do historico desde a ativacao
  VERIFIED: 'verified',
  PLAUSIBLE: 'plausible', // historico nao cobre a ativacao, mas o valor e compativel
  SPLIT_ADJUSTED: 'split-adjusted',
  CORRECTED: 'corrected',
  MANUAL: 'manual', // definida/confirmada pelo usuario
  SUSPECT: 'suspect', // assinatura de contaminacao sem evidencia para corrigir
  UNVERIFIED: 'unverified',
  PENDING: 'pending', // historico indisponivel/incompleto: validar depois
}

export const TRAILING_STATUS_LABEL = {
  none: 'Sem maxima',
  seeded: 'Criada pelo historico',
  verified: 'Verificada',
  plausible: 'Compativel com o historico',
  'split-adjusted': 'Ajustada por desdobramento',
  corrected: 'Corrigida pelo historico',
  manual: 'Confirmada por voce',
  suspect: 'Suspeita',
  unverified: 'Nao verificavel',
  pending: 'Aguardando historico',
}

const RELIABLE = new Set(['none', 'seeded', 'verified', 'plausible', 'split-adjusted', 'corrected', 'manual'])
const TOLERANCE = 0.005

const positive = (v) => {
  const n = typeof v === 'number' ? v : Number(v)
  return v !== null && v !== undefined && v !== '' && Number.isFinite(n) && n > 0 ? n : NaN
}

// A maxima guardada so e confiavel se foi validada com ESTE valor (ou elevada depois
// por cotacao valida para gatilho, que atualiza meta.value junto).
export function isTrailingReliable(meta, storedHigh) {
  const stored = positive(storedHigh)
  if (!Number.isFinite(stored)) return true
  if (!meta || !RELIABLE.has(meta.status)) return false
  return Math.abs(positive(meta.value) - stored) < 1e-9
}

function nearAvg(value, avgPrice) {
  const avg = positive(avgPrice)
  return Number.isFinite(avg) && Math.abs(value / avg - 1) <= TOLERANCE
}

// sinceExact: a data de ativacao foi registrada quando o trailing foi ligado. Com data
// PRESUMIDA (ex.: inclusao do ativo), nada e corrigido ou semeado automaticamente: o pico
// desde a inclusao pode ser anterior a ativacao e antecipar a saida. Vira revisao manual.
export function validateTrailingHigh({ storedHigh, avgPrice, history, splits = [], since, sinceExact = true, nowMs = Date.now() }) {
  const result = validateCore({ storedHigh, avgPrice, history, splits, since, nowMs })
  if (sinceExact || !result.changed) return result
  const stored = positive(storedHigh)
  if (!Number.isFinite(stored)) {
    return { ...result, status: TRAILING_STATUS.NONE, label: TRAILING_STATUS_LABEL.none, reliable: true, high: NaN, changed: false, reason: 'data de ativacao presumida: maxima comeca pela proxima cotacao valida' }
  }
  return {
    ...result,
    status: TRAILING_STATUS.UNVERIFIED,
    label: TRAILING_STATUS_LABEL.unverified,
    reliable: false,
    high: stored,
    changed: false,
    suggestedHigh: result.high,
    reason: `${result.reason}; data de ativacao presumida (inclusao do ativo): a correcao automatica poderia antecipar a saida`,
  }
}

function validateCore({ storedHigh, avgPrice, history, splits = [], since, nowMs }) {
  const stored = positive(storedHigh)
  const out = (status, extra = {}) => ({
    status,
    label: TRAILING_STATUS_LABEL[status],
    reliable: RELIABLE.has(status),
    high: stored,
    changed: false,
    reason: '',
    suggestedHigh: NaN,
    ...extra,
  })

  const hs = historyStatus(history, nowMs)
  const bars = cleanHistory(history)
  const highOf = (p) => (Number.isFinite(positive(p.high)) ? Math.max(positive(p.high), p.close) : p.close)

  if (hs.status !== 'ok') {
    if (!Number.isFinite(stored)) return out(TRAILING_STATUS.NONE)
    return out(TRAILING_STATUS.PENDING, { reason: `historico insuficiente para validar (${hs.reason || hs.status})` })
  }

  const sinceMs = Date.parse(String(since ?? ''))
  const sinceKey = Number.isFinite(sinceMs) ? brtDateKey(sinceMs) : null
  const firstKey = brtDateKey(bars[0].time)
  const covered = sinceKey !== null && sinceKey >= firstKey
  const window = covered ? bars.filter((p) => brtDateKey(p.time) >= sinceKey) : bars
  if (!window.length) {
    if (!Number.isFinite(stored)) return out(TRAILING_STATUS.NONE)
    return out(TRAILING_STATUS.PENDING, { reason: 'sem pregao no historico desde a ativacao' })
  }

  const realMax = Math.max(...window.map(highOf))
  const realMin = Math.min(...window.map((p) => p.close))
  const fits = (v) => v <= realMax * (1 + TOLERANCE) && v >= realMin * (1 - TOLERANCE)
  const evidence = { realMax, realMin, covered, sinceKey, firstKey }

  if (!Number.isFinite(stored)) {
    // Semeia so com cobertura completa; senao comeca pelo preco atual (fluxo normal).
    if (!covered) return out(TRAILING_STATUS.NONE, { evidence })
    return out(TRAILING_STATUS.SEEDED, { high: realMax, changed: true, reason: 'maior maxima desde a ativacao', evidence })
  }

  if (!covered) {
    // Ativacao desconhecida + valor igual ao preco medio: o pico pode ser anterior a
    // ativacao e o valor, a contaminacao antiga. Nao da para distinguir: revisao manual.
    if (sinceKey === null && nearAvg(stored, avgPrice)) {
      return out(TRAILING_STATUS.SUSPECT, {
        suggestedHigh: realMax,
        reason: 'maxima igual ao seu preco medio e data de ativacao do trailing desconhecida',
        evidence,
      })
    }
    // Ativacao anterior ao historico: o pico real e no minimo a maior maxima da janela.
    if (stored <= realMax * (1 + TOLERANCE)) return out(TRAILING_STATUS.PLAUSIBLE, { evidence })
    if (nearAvg(stored, avgPrice)) {
      return out(TRAILING_STATUS.SUSPECT, {
        suggestedHigh: realMax,
        reason: 'maxima igual ao seu preco medio e acima de tudo que o ativo negociou no historico disponivel',
        evidence,
      })
    }
    return out(TRAILING_STATUS.UNVERIFIED, {
      suggestedHigh: realMax,
      reason: 'maxima acima de tudo que o ativo negociou no historico disponivel; a ativacao e anterior a ele',
      evidence,
    })
  }

  if (fits(stored)) return out(TRAILING_STATUS.VERIFIED, { evidence })

  // Desdobramentos/grupamentos depois da ativacao: a maxima antiga esta em precos nominais.
  const after = (Array.isArray(splits) ? splits : [])
    .filter((s) => positive(s?.numerator) && positive(s?.denominator) && Number.isFinite(Date.parse(s?.date)))
    .filter((s) => brtDateKey(Date.parse(s.date)) > sinceKey)
  let factor = 1
  for (let i = after.length - 1; i >= 0; i -= 1) {
    factor *= after[i].denominator / after[i].numerator
    const adjusted = Math.round(stored * factor * 1e6) / 1e6
    if (fits(adjusted)) {
      return out(TRAILING_STATUS.SPLIT_ADJUSTED, {
        high: adjusted,
        changed: true,
        reason: `ajustada por desdobramento/grupamento de ${after[i].date.slice(0, 10)}`,
        evidence,
      })
    }
  }

  const reason = nearAvg(stored, avgPrice)
    ? 'maxima igual ao seu preco medio (gravada por falha antiga de cotacao) e fora de tudo que o ativo negociou desde a ativacao'
    : 'maxima fora de tudo que o ativo negociou desde a ativacao'
  return out(TRAILING_STATUS.CORRECTED, { high: realMax, changed: true, reason, evidence })
}
