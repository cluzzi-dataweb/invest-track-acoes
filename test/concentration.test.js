import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assessConcentration, resolveLimits, formatWeight, WEIGHT_KIND, CONCENTRATION_CONFIG } from '../lib/concentration.js'

const L = CONCENTRATION_CONFIG

test('cobertura completa: peso exato, trava e reequilibrio aplicados', () => {
  const r = assessConcentration([{ id: 'a', value: 40 }, { id: 'b', value: 30 }, { id: 'c', value: 20 }, { id: 'd', value: 10 }], L)
  assert.equal(r.coverage.complete, true)
  const a = r.byId.get('a')
  assert.equal(a.kind, WEIGHT_KIND.EXACT)
  assert.equal(a.weightPct, 40)
  assert.equal(a.buyAllowed, false)
  assert.equal(a.rebalance, true)
  assert.equal(r.byId.get('d').buyAllowed, true)
})

test('REGRESSAO: cobertura parcial NAO desliga a protecao em silencio', () => {
  // c sem cotacao. a = 60/90 = 67% sobre os cotados: limite superior acima do teto.
  const r = assessConcentration([{ id: 'a', value: 60 }, { id: 'b', value: 30 }, { id: 'c', value: NaN }], L)
  assert.equal(r.coverage.complete, false)
  const a = r.byId.get('a')
  assert.equal(a.kind, WEIGHT_KIND.UPPER_BOUND)
  assert.equal(a.buyAllowed, false)
  assert.match(a.reason, /nao confirmado/)
  assert.match(a.reason, /2 de 3/)
})

test('cobertura parcial: limite superior abaixo do teto libera o aporte (peso real e ainda menor)', () => {
  const items = [{ id: 'x', value: NaN }, ...Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, value: 10 }))]
  const r = assessConcentration(items, L)
  const p = r.byId.get('p0')
  assert.equal(p.kind, WEIGHT_KIND.UPPER_BOUND)
  assert.ok(Math.abs(p.weightPct - 11.11) < 0.01)
  assert.equal(p.buyAllowed, true)
})

test('cobertura parcial nunca sugere reduzir por concentracao (peso nao e definitivo)', () => {
  const r = assessConcentration([{ id: 'a', value: 80 }, { id: 'b', value: 20 }, { id: 'c', value: NaN }], L)
  assert.equal(r.byId.get('a').rebalance, false)
})

test('ativo sem cotacao tem peso desconhecido', () => {
  const r = assessConcentration([{ id: 'a', value: 10 }, { id: 'b', value: 10 }, { id: 'c', value: NaN }], L)
  assert.equal(r.byId.get('c').kind, WEIGHT_KIND.UNKNOWN)
  assert.equal(r.byId.get('c').buyAllowed, false)
})

test('carteira com menos de 3 ativos: trava nao se aplica e isso e explicitado', () => {
  const r = assessConcentration([{ id: 'a', value: 70 }, { id: 'b', value: 30 }], L)
  assert.equal(r.applies, false)
  assert.equal(r.byId.get('a').buyAllowed, true)
  assert.match(r.byId.get('a').reason, /menos de 3/)
})

test('limites configuraveis e saneados', () => {
  assert.deepEqual(resolveLimits({}), { maxWeightToBuy: 25, rebalanceWeight: 35, minAssets: 3 })
  assert.deepEqual(resolveLimits({ maxWeightToBuy: '20', rebalanceWeight: 30 }), { maxWeightToBuy: 20, rebalanceWeight: 30, minAssets: 3 })
  assert.equal(resolveLimits({ maxWeightToBuy: 40, rebalanceWeight: 30 }).rebalanceWeight, 40)
  assert.equal(resolveLimits({ maxWeightToBuy: -5 }).maxWeightToBuy, 1)
  assert.equal(resolveLimits({ maxWeightToBuy: null }).maxWeightToBuy, 25)
})

test('formatWeight mostra "≤" quando o peso e limite superior', () => {
  assert.equal(formatWeight({ weightPct: 33.4, kind: WEIGHT_KIND.UPPER_BOUND }), '≤ 33%')
  assert.equal(formatWeight({ weightPct: 33.4, kind: WEIGHT_KIND.EXACT }), '33%')
  assert.equal(formatWeight({ weightPct: NaN, kind: WEIGHT_KIND.UNKNOWN }), '-')
})
