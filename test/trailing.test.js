import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateTrailingHigh, isTrailingReliable, TRAILING_STATUS } from '../lib/trailing.js'
import { isTradingDay } from '../lib/b3Calendar.js'

const NOW = Date.parse('2026-12-08T19:30:00-03:00') // terca, apos o fechamento

function keysUntil(endKey, n) {
  const out = []
  let d = new Date(`${endKey}T12:00:00Z`)
  while (out.length < n) {
    const k = d.toISOString().slice(0, 10)
    if (isTradingDay(k)) out.unshift(k)
    d = new Date(d.getTime() - 86400000)
  }
  return out
}
// 80 pregoes; fechamento oscila 40-44, maxima = fechamento + 0.5; pico real 46 em keys[50].
const KEYS = keysUntil('2026-12-08', 80)
const history = KEYS.map((k, i) => {
  const close = i === 50 ? 45.5 : 40 + (i % 5)
  return { date: `${k}T13:00:00.000Z`, close, high: close + 0.5, volume: 1000 }
})
const SINCE = `${KEYS[10]}T15:00:00.000Z`

test('maxima compativel com o historico desde a ativacao = verificada, sem alterar', () => {
  const r = validateTrailingHigh({ storedHigh: 45.8, avgPrice: 30, history, since: SINCE, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.VERIFIED)
  assert.equal(r.reliable, true)
  assert.equal(r.high, 45.8)
  assert.equal(r.changed, false)
})

test('maxima contaminada pelo preco medio (acima de tudo que o ativo negociou) e corrigida pelo historico', () => {
  const r = validateTrailingHigh({ storedHigh: 60, avgPrice: 60, history, since: SINCE, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.CORRECTED)
  assert.equal(r.reliable, true)
  assert.equal(r.changed, true)
  assert.equal(r.high, 46) // maior maxima desde a ativacao
  assert.match(r.reason, /preco medio/)
})

test('valor impossivel mesmo sem assinatura do preco medio, com historico completo = corrigido', () => {
  const r = validateTrailingHigh({ storedHigh: 52, avgPrice: 30, history, since: SINCE, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.CORRECTED)
  assert.equal(r.high, 46)
})

test('desdobramento 2:1 depois da ativacao: maxima antiga e ajustada pela proporcao', () => {
  const splits = [{ date: `${KEYS[30]}T13:00:00.000Z`, numerator: 2, denominator: 1 }]
  const r = validateTrailingHigh({ storedHigh: 91, avgPrice: 30, history, splits, since: SINCE, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.SPLIT_ADJUSTED)
  assert.equal(r.high, 45.5)
  assert.equal(r.changed, true)
})

test('ativacao anterior ao historico e maxima dentro da faixa observada = plausivel', () => {
  const r = validateTrailingHigh({ storedHigh: 44, avgPrice: 30, history, since: '2024-01-02T15:00:00Z', nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.PLAUSIBLE)
  assert.equal(r.reliable, true)
  assert.equal(r.changed, false)
})

test('ativacao anterior ao historico e maxima acima de tudo = revisao manual, sem gatilho', () => {
  const r = validateTrailingHigh({ storedHigh: 70, avgPrice: 30, history, since: '2024-01-02T15:00:00Z', nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.UNVERIFIED)
  assert.equal(r.reliable, false)
  assert.equal(r.changed, false)
  assert.equal(r.high, 70) // nada e sobrescrito sem evidencia
  assert.equal(r.suggestedHigh, 46)
})

test('sem data de ativacao e valor igual ao preco medio acima do historico = suspeita (revisao manual)', () => {
  const r = validateTrailingHigh({ storedHigh: 60, avgPrice: 60, history, since: null, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.SUSPECT)
  assert.equal(r.reliable, false)
  assert.match(r.reason, /preco medio/)
})

test('historico indisponivel ou com lacunas: pendente, sem gatilho e sem alterar', () => {
  for (const h of [[], history.filter((_, i) => i < 30 || i > 40)]) {
    const r = validateTrailingHigh({ storedHigh: 45, avgPrice: 30, history: h, since: SINCE, nowMs: NOW })
    assert.equal(r.status, TRAILING_STATUS.PENDING)
    assert.equal(r.reliable, false)
    assert.equal(r.changed, false)
  }
})

test('sem maxima guardada e historico cobrindo a ativacao: semeia com o historico', () => {
  const r = validateTrailingHigh({ storedHigh: null, avgPrice: 30, history, since: SINCE, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.SEEDED)
  assert.equal(r.high, 46)
  assert.equal(r.changed, true)
})

test('sem maxima guardada e sem cobertura: nada a validar (comeca pelo preco atual)', () => {
  const r = validateTrailingHigh({ storedHigh: null, avgPrice: 30, history: [], since: SINCE, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.NONE)
  assert.equal(r.reliable, true)
})

test('isTrailingReliable exige validacao para o MESMO valor guardado', () => {
  assert.equal(isTrailingReliable({ status: 'verified', value: 45 }, 45), true)
  assert.equal(isTrailingReliable({ status: 'verified', value: 45 }, 60), false)
  assert.equal(isTrailingReliable({ status: 'unverified', value: 60 }, 60), false)
  assert.equal(isTrailingReliable(undefined, 45), false)
  assert.equal(isTrailingReliable(undefined, undefined), true) // nada guardado
})

test('ativacao desconhecida e maxima igual ao preco medio, mesmo dentro da faixa = suspeita (nao dispara)', () => {
  const r = validateTrailingHigh({ storedHigh: 44, avgPrice: 44, history, since: null, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.SUSPECT)
  assert.equal(r.reliable, false)
  assert.equal(r.high, 44)
})

test('ativacao conhecida anterior ao historico e maxima igual ao preco medio dentro da faixa = plausivel', () => {
  const r = validateTrailingHigh({ storedHigh: 44, avgPrice: 44, history, since: '2024-01-02T15:00:00Z', nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.PLAUSIBLE)
})

test('data de ativacao presumida: valor impossivel NAO e corrigido sozinho, vira revisao com sugestao', () => {
  const r = validateTrailingHigh({ storedHigh: 60, avgPrice: 60, history, since: SINCE, sinceExact: false, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.UNVERIFIED)
  assert.equal(r.reliable, false)
  assert.equal(r.changed, false)
  assert.equal(r.high, 60)
  assert.equal(r.suggestedHigh, 46)
  assert.match(r.reason, /presumida/)
})

test('data de ativacao presumida: nada e semeado pelo historico', () => {
  const r = validateTrailingHigh({ storedHigh: null, avgPrice: 30, history, since: SINCE, sinceExact: false, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.NONE)
  assert.equal(r.changed, false)
})

test('data de ativacao presumida nao muda o que ja e compativel', () => {
  const r = validateTrailingHigh({ storedHigh: 45.8, avgPrice: 30, history, since: SINCE, sinceExact: false, nowMs: NOW })
  assert.equal(r.status, TRAILING_STATUS.VERIFIED)
})
