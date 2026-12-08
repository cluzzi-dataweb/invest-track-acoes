import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recordDecisions, mergeHistories, changesSince, pruneHistory, entryId, lastProtectionByTicker } from '../lib/decisionHistory.js'

const result = (decision, ruleId, over = {}) => ({
  engineVersion: '1.0.0', ruleId, decision, headline: `${decision} por ${ruleId}`, context: 'position',
  asset: { attractiveness: { level: 'alta', upsidePct: 25.123, analystsCount: 10, consensus: { label: 'COMPRA' } }, timing: { level: 'favoravel', sma50: 38.2, rsi: 55.4 } },
  position: { fit: { level: 'adequada', weightPct: 12.34, kind: 'exact' } },
  risk: { level: 'baixo' }, protections: { triggered: [], pending: [], unverified: [] }, data: { missing: [] }, ...over,
})
const T1 = '2026-12-08T14:00:00.000Z'
const T2 = '2026-12-08T15:00:00.000Z'
const T3 = '2026-12-09T14:00:00.000Z'

test('primeira avaliacao de cada ativo e registrada com versao do motor e retrato dos dados', () => {
  const { history, added } = recordDecisions([], [{ ticker: 'itub4', result: result('COMPRAR', 'R14-COMPRA'), extra: { price: 39.151, quoteStatus: 'delayed', pnlPct: 40 } }], T1)
  assert.equal(added.length, 1)
  const e = history[0]
  assert.equal(e.ticker, 'ITUB4')
  assert.equal(e.engineVersion, '1.0.0')
  assert.equal(e.previousDecision, null)
  assert.equal(e.snapshot.price, 39.15)
  assert.equal(e.snapshot.upsidePct, 25.1)
  assert.equal(e.snapshot.consensus, 'COMPRA')
  assert.deepEqual(Object.keys(e.outcome), ['d7', 'd30', 'd90', 'd180'])
  assert.ok(Object.values(e.outcome).every((v) => v === null))
})

test('deduplicado: mesma decisao e mesma regra nao geram novo registro', () => {
  let h = recordDecisions([], [{ ticker: 'X', result: result('MANTER', 'R15-MANTER') }], T1).history
  const r = recordDecisions(h, [{ ticker: 'X', result: result('MANTER', 'R15-MANTER') }], T2)
  assert.equal(r.added.length, 0)
  assert.equal(r.history.length, 1)
})

test('mudanca de decisao registra anterior, nova e motivo', () => {
  let h = recordDecisions([], [{ ticker: 'X', result: result('COMPRAR', 'R14-COMPRA') }], T1).history
  const r = recordDecisions(h, [{ ticker: 'X', result: result('AGUARDAR', 'R13-COMPRA-AGUARDA-MOMENTO') }], T2)
  assert.equal(r.added.length, 1)
  assert.equal(r.added[0].previousDecision, 'COMPRAR')
  assert.equal(r.added[0].decision, 'AGUARDAR')
  assert.match(r.added[0].changeReason, /COMPRAR -> AGUARDAR/)
})

test('registros antigos nunca sao recalculados', () => {
  let h = recordDecisions([], [{ ticker: 'X', result: result('COMPRAR', 'R14-COMPRA'), extra: { price: 10 } }], T1).history
  const frozen = JSON.stringify(h[0])
  h = recordDecisions(h, [{ ticker: 'X', result: result('VENDER', 'R02-PROTECAO-ACIONADA'), extra: { price: 8 } }], T2).history
  assert.equal(JSON.stringify(h.find((e) => e.at === T1)), frozen)
})

test('uniao entre dispositivos e idempotente e nao duplica', () => {
  const a = recordDecisions([], [{ ticker: 'X', result: result('COMPRAR', 'R14-COMPRA') }], T1).history
  const b = recordDecisions(a, [{ ticker: 'Y', result: result('MANTER', 'R15-MANTER') }], T2).history
  const merged = mergeHistories(a, b)
  assert.equal(merged.length, 2)
  assert.deepEqual(mergeHistories(merged, merged), merged)
  assert.equal(entryId('x', 'q:' + T1, 'R14-COMPRA', 'COMPRAR'), `X|q:${T1}|R14-COMPRA|COMPRAR|c`)
})

test('mudancas desde a ultima visita: so trocas de decisao, uma por ativo, mais recente', () => {
  let h = recordDecisions([], [{ ticker: 'X', result: result('COMPRAR', 'R14-COMPRA') }, { ticker: 'Y', result: result('MANTER', 'R15-MANTER') }], T1).history
  h = recordDecisions(h, [{ ticker: 'X', result: result('AGUARDAR', 'R13-COMPRA-AGUARDA-MOMENTO') }], T2).history
  h = recordDecisions(h, [{ ticker: 'X', result: result('VENDER', 'R02-PROTECAO-ACIONADA') }], T3).history
  const changes = changesSince(h, T1)
  assert.equal(changes.length, 1)
  assert.equal(changes[0].decision, 'VENDER')
  assert.equal(changesSince(h, T3).length, 0)
})

test('limite de tamanho preserva o ultimo registro de cada ativo', () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `A${i}`, ticker: 'A', at: `2026-01-${String(i + 1).padStart(2, '0')}`, decision: 'MANTER', ruleId: 'R' }))
  many.push({ id: 'B0', ticker: 'B', at: '2025-01-01', decision: 'MANTER', ruleId: 'R' })
  const pruned = pruneHistory(many, 10)
  assert.equal(pruned.length, 10)
  assert.ok(pruned.some((e) => e.id === 'B0'))
  assert.ok(pruned.some((e) => e.id === 'A29'))
})

// --- F1.1: avaliacoes periodicas e deduplicacao por evento de mercado ------------
const ev = (ticker, decision, ruleId, extra = {}) => ({ ticker, context: 'position', result: result(decision, ruleId), extra })

test('periodico: um registro por pregao, inclusive MANTER, AGUARDAR e DADOS INSUFICIENTES', () => {
  const evs = [ev('A', 'MANTER', 'R15-MANTER', { quoteStatus: 'delayed' }), ev('B', 'AGUARDAR', 'R13-COMPRA-AGUARDA-MOMENTO', { quoteStatus: 'delayed' }), ev('C', 'DADOS INSUFICIENTES', 'R01-SEM-PRECO', { quoteStatus: 'unavailable' })]
  let { history, added } = recordDecisions([], evs, { nowIso: T1, sessionKey: '2026-12-08' })
  const periodic = added.filter((e) => e.kind === 'periodic')
  assert.deepEqual(periodic.map((e) => e.decision).sort(), ['AGUARDAR', 'DADOS INSUFICIENTES', 'MANTER'])
  assert.deepEqual(periodic.map((e) => e.priceBasis).sort(), ['intraday', 'intraday', 'unavailable'])
  // Nova avaliacao no mesmo pregao, mesma base: nada novo.
  const again = recordDecisions(history, evs, { nowIso: T2, sessionKey: '2026-12-08' })
  assert.equal(again.added.length, 0)
  // Fechamento do pregao: registra o periodico de fechamento (preferido) uma vez.
  const close = recordDecisions(history, [ev('A', 'MANTER', 'R15-MANTER', { quoteStatus: 'last-close' })], { nowIso: '2026-12-08T21:30:00.000Z', sessionKey: '2026-12-08' })
  assert.equal(close.added.length, 1)
  assert.equal(close.added[0].priceBasis, 'close')
  const closeAgain = recordDecisions(close.history, [ev('A', 'MANTER', 'R15-MANTER', { quoteStatus: 'last-close' })], { nowIso: '2026-12-08T22:30:00.000Z', sessionKey: '2026-12-08' })
  assert.equal(closeAgain.added.length, 0)
})

test('mudanca x periodico sao diferenciados; mudancas desde a visita ignoram periodicos', () => {
  const { history } = recordDecisions([], [ev('A', 'MANTER', 'R15-MANTER', { quoteStatus: 'delayed' })], { nowIso: T1, sessionKey: '2026-12-08' })
  assert.deepEqual(history.map((e) => e.kind).sort(), ['change', 'periodic'])
  assert.equal(changesSince(history, null).length, 0) // primeira decisao nao e mudanca
})

test('dois dispositivos avaliando o mesmo negocio geram os mesmos ids (dedup pelo evento, nao pelo relogio)', () => {
  const quoteTime = '2026-12-08T14:42:00.000Z'
  const a = recordDecisions([], [ev('A', 'COMPRAR', 'R14-COMPRA', { quoteStatus: 'delayed', quoteTime })], { nowIso: '2026-12-08T15:00:03.000Z', sessionKey: '2026-12-08' })
  const b = recordDecisions([], [ev('A', 'COMPRAR', 'R14-COMPRA', { quoteStatus: 'delayed', quoteTime })], { nowIso: '2026-12-08T15:00:41.000Z', sessionKey: '2026-12-08' })
  assert.deepEqual(a.added.map((e) => e.id).sort(), b.added.map((e) => e.id).sort())
  assert.equal(mergeHistories(a.history, b.history).length, 2)
})

test('registro guarda versao do motor e id dos parametros', () => {
  const r = { ...result('MANTER', 'R15-MANTER'), paramsId: '1.1.0:a20-m5' }
  const { added } = recordDecisions([], [{ ticker: 'A', result: r }], { nowIso: T1 })
  assert.equal(added[0].engineVersion, '1.0.0')
  assert.equal(added[0].paramsId, '1.1.0:a20-m5')
})

test('limite de armazenamento nunca descarta registros pendentes de sincronizacao', () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ id: `P${i}`, kind: 'periodic', ticker: 'A', at: `2026-01-${String(i + 1).padStart(2, '0')}` }))
  const pruned = pruneHistory(many, 5, new Set(['P0', 'P1']))
  assert.ok(pruned.some((e) => e.id === 'P0') && pruned.some((e) => e.id === 'P1'))
  assert.equal(pruned.length, 5)
})

test('ultima protecao identificada por ativo (base para R01 nao esconder protecao)', () => {
  const withStop = { ...result('VENDER', 'R02-PROTECAO-ACIONADA'), protections: { triggered: ['stop'], pending: [], unverified: [] } }
  const { history } = recordDecisions([], [{ ticker: 'A', result: withStop }], { nowIso: T1 })
  assert.deepEqual(lastProtectionByTicker(history).A.protections, ['stop'])
})
