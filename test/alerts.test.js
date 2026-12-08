import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeAlert, normalizeAlerts, upsertAlert, reconcileAutoAlerts, resolveAlertsForTicker,
  sortAlerts, pruneAlerts, isActiveAlert, ALERT_STATUS, ALERT_TYPES,
} from '../lib/alerts.js'

const T0 = '2026-12-08T13:00:00.000Z'
const T1 = '2026-12-08T13:01:00.000Z'
const T2 = '2026-12-08T13:02:00.000Z'
let seq = 0
const idFn = () => `id${++seq}`

// --- migracao do formato antigo (1 alerta por ativo) ------------------------
test('alerta no formato antigo e migrado sem perder campos', () => {
  const legacy = { id: 'a1', ticker: 'petr4', type: 'stop loss acionado', message: 'PETR4: stop loss acionado', priority: 'alta', createdAt: T0, read: true, extra: 'x' }
  const a = normalizeAlert(legacy)
  assert.equal(a.id, 'a1')
  assert.equal(a.ticker, 'PETR4')
  assert.equal(a.type, 'stop loss acionado')
  assert.equal(a.message, 'PETR4: stop loss acionado')
  assert.equal(a.priority, 'alta')
  assert.equal(a.createdAt, T0)
  assert.equal(a.read, true)
  assert.equal(a.extra, 'x')
  assert.equal(a.key, 'PETR4|stop loss acionado')
  assert.equal(a.status, ALERT_STATUS.ACTIVE)
  assert.equal(a.origin, 'auto')
  assert.equal(a.lastSeenAt, T0)
  assert.equal(a.occurrences, 1)
})

test('alerta manual antigo continua manual', () => {
  const a = normalizeAlert({ id: 'm', ticker: 'VALE3', type: 'alerta manual', message: 'olhar suporte', priority: 'media', createdAt: T0 })
  assert.equal(a.origin, 'manual')
})

test('lembrete automatico antigo ("X: monitorar") vai para o historico, sem ser apagado', () => {
  const a = normalizeAlert({ id: 'p', ticker: 'PETR4', type: 'monitorar', message: 'PETR4: monitorar', priority: 'media', createdAt: T0 })
  assert.equal(a.status, ALERT_STATUS.RESOLVED)
  assert.equal(a.resolvedAt, T0)
  assert.match(a.resolvedReason, /lembrete automatico/)
})

test('alerta "monitorar" com mensagem propria do usuario continua ativo', () => {
  const a = normalizeAlert({ id: 'p', ticker: 'PETR4', type: 'monitorar', message: 'ver balanco dia 10', priority: 'media', createdAt: T0 })
  assert.equal(a.status, ALERT_STATUS.ACTIVE)
})

test('normalizeAlerts descarta lixo e nao duplica ids', () => {
  const list = normalizeAlerts([null, 'x', { ticker: '' }, { id: 'a', ticker: 'X', type: 't', createdAt: T0 }, { id: 'a', ticker: 'X', type: 't', createdAt: T0 }])
  assert.equal(list.length, 1)
})

test('migracao e idempotente', () => {
  const once = normalizeAlerts([{ id: 'a', ticker: 'X', type: 'perda de tendencia', createdAt: T0 }])
  const twice = normalizeAlerts(once)
  assert.deepEqual(twice, once)
})

// --- varios alertas por ativo -----------------------------------------------
test('stop loss e perda de tendencia do mesmo ativo convivem (antes um apagava o outro)', () => {
  let alerts = []
  alerts = upsertAlert(alerts, { ticker: 'PETR4', type: ALERT_TYPES.STOP_LOSS, message: 'stop', priority: 'alta' }, T0, idFn).alerts
  alerts = upsertAlert(alerts, { ticker: 'PETR4', type: ALERT_TYPES.TREND, message: 'tendencia', priority: 'media' }, T0, idFn).alerts
  assert.equal(alerts.length, 2)
  const stop = alerts.find((a) => a.type === ALERT_TYPES.STOP_LOSS)
  assert.equal(stop.priority, 'alta')
})

test('mesmo gatilho repetido nao duplica: atualiza lastSeenAt e ocorrencias', () => {
  let r = upsertAlert([], { ticker: 'PETR4', type: ALERT_TYPES.STOP_LOSS, message: 'stop', priority: 'alta' }, T0, idFn)
  assert.equal(r.created, true)
  const first = r.alerts[0]
  r = upsertAlert(r.alerts, { ticker: 'PETR4', type: ALERT_TYPES.STOP_LOSS, message: 'stop', priority: 'alta' }, T1, idFn)
  assert.equal(r.created, false)
  assert.equal(r.alerts.length, 1)
  assert.equal(r.alerts[0].id, first.id)
  assert.equal(r.alerts[0].createdAt, T0)
  assert.equal(r.alerts[0].lastSeenAt, T1)
  assert.equal(r.alerts[0].occurrences, 2)
})

test('repeticao nao marca como nao lido de novo nem rebaixa prioridade', () => {
  let r = upsertAlert([], { ticker: 'X', type: ALERT_TYPES.TARGET, message: 'alvo', priority: 'alta' }, T0, idFn)
  r.alerts[0].read = true
  r = upsertAlert(r.alerts, { ticker: 'X', type: ALERT_TYPES.TARGET, message: 'alvo', priority: 'media' }, T1, idFn)
  assert.equal(r.alerts[0].read, true)
  assert.equal(r.alerts[0].priority, 'alta')
  assert.equal(r.notify, false)
})

test('escalada de prioridade volta a notificar', () => {
  let r = upsertAlert([], { ticker: 'X', type: 'monitorar', message: 'm', priority: 'baixa' }, T0, idFn)
  r.alerts[0].read = true
  r = upsertAlert(r.alerts, { ticker: 'X', type: 'monitorar', message: 'm', priority: 'alta' }, T1, idFn)
  assert.equal(r.alerts[0].read, false)
  assert.equal(r.notify, true)
})

test('alerta resolvido que volta a disparar vira um novo alerta (historico preservado)', () => {
  let alerts = upsertAlert([], { ticker: 'X', type: ALERT_TYPES.STOP_LOSS, message: 's', priority: 'alta' }, T0, idFn).alerts
  alerts = reconcileAutoAlerts(alerts, { ticker: 'X', firedTypes: [], dataActionable: true }, T1)
  assert.equal(alerts[0].status, ALERT_STATUS.RESOLVED)
  const r = upsertAlert(alerts, { ticker: 'X', type: ALERT_TYPES.STOP_LOSS, message: 's', priority: 'alta' }, T2, idFn)
  assert.equal(r.created, true)
  assert.equal(r.alerts.length, 2)
  assert.equal(r.alerts.filter(isActiveAlert).length, 1)
})

// --- reconciliacao a cada ciclo ---------------------------------------------
test('com dados validos, gatilho automatico que parou de disparar e resolvido, nao apagado', () => {
  let alerts = upsertAlert([], { ticker: 'X', type: ALERT_TYPES.TREND, message: 't', priority: 'media' }, T0, idFn).alerts
  alerts = reconcileAutoAlerts(alerts, { ticker: 'X', firedTypes: [], dataActionable: true }, T1)
  assert.equal(alerts.length, 1)
  assert.equal(alerts[0].status, ALERT_STATUS.RESOLVED)
  assert.equal(alerts[0].resolvedAt, T1)
})

test('com dados desatualizados, alerta critico e preservado como "precisa atualizar"', () => {
  let alerts = upsertAlert([], { ticker: 'X', type: ALERT_TYPES.STOP_LOSS, message: 's', priority: 'alta' }, T0, idFn).alerts
  alerts = reconcileAutoAlerts(alerts, { ticker: 'X', firedTypes: [], dataActionable: false }, T1)
  assert.equal(alerts[0].status, ALERT_STATUS.NEEDS_UPDATE)
  assert.equal(isActiveAlert(alerts[0]), true)
  // e volta a ativo quando os dados normalizam e o gatilho continua
  alerts = reconcileAutoAlerts(alerts, { ticker: 'X', firedTypes: [ALERT_TYPES.STOP_LOSS], dataActionable: true }, T2)
  assert.equal(alerts[0].status, ALERT_STATUS.ACTIVE)
})

test('reconciliacao nao mexe em alertas manuais nem em outros ativos', () => {
  let alerts = upsertAlert([], { ticker: 'X', type: 'alerta manual', message: 'm', priority: 'media', origin: 'manual' }, T0, idFn).alerts
  alerts = upsertAlert(alerts, { ticker: 'Y', type: ALERT_TYPES.TREND, message: 't', priority: 'media' }, T0, idFn).alerts
  alerts = reconcileAutoAlerts(alerts, { ticker: 'X', firedTypes: [], dataActionable: true }, T1)
  assert.ok(alerts.every((a) => a.status === ALERT_STATUS.ACTIVE))
})

test('resolveAlertsForTicker resolve os automaticos de um ativo que saiu da carteira', () => {
  let alerts = upsertAlert([], { ticker: 'X', type: ALERT_TYPES.TREND, message: 't', priority: 'media' }, T0, idFn).alerts
  alerts = upsertAlert(alerts, { ticker: 'X', type: 'alerta manual', message: 'm', priority: 'media', origin: 'manual' }, T0, idFn).alerts
  alerts = resolveAlertsForTicker(alerts, 'X', T1, 'ativo saiu da carteira')
  const auto = alerts.find((a) => a.origin === 'auto')
  const manual = alerts.find((a) => a.origin === 'manual')
  assert.equal(auto.status, ALERT_STATUS.RESOLVED)
  assert.equal(auto.resolvedReason, 'ativo saiu da carteira')
  assert.equal(manual.status, ALERT_STATUS.ACTIVE)
})

// --- ordenacao e limite -----------------------------------------------------
test('ordem: ativos antes de resolvidos; prioridade alta primeiro; mais recente primeiro', () => {
  const list = normalizeAlerts([
    { id: '1', ticker: 'A', type: 'perda de tendencia', priority: 'media', createdAt: T2 },
    { id: '2', ticker: 'B', type: 'stop loss acionado', priority: 'alta', createdAt: T0 },
    { id: '3', ticker: 'C', type: 'perda de tendencia', priority: 'alta', createdAt: T0, status: 'resolved', resolvedAt: T2 },
    { id: '4', ticker: 'D', type: 'perda de tendencia', priority: 'media', createdAt: T0 },
  ])
  assert.deepEqual(sortAlerts(list).map((a) => a.id), ['2', '1', '4', '3'])
})

test('pruneAlerts nunca remove ativos; limita so o historico resolvido', () => {
  const active = Array.from({ length: 5 }, (_, i) => ({ id: `a${i}`, ticker: 'A', type: `t${i}`, createdAt: T0 }))
  const resolved = Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, ticker: 'R', type: `t${i}`, createdAt: T0, status: 'resolved', resolvedAt: new Date(Date.parse(T0) + i * 1000).toISOString() }))
  const pruned = pruneAlerts(normalizeAlerts([...active, ...resolved]), 3)
  assert.equal(pruned.filter(isActiveAlert).length, 5)
  assert.deepEqual(pruned.filter((a) => !isActiveAlert(a)).map((a) => a.id).sort(), ['r7', 'r8', 'r9'])
})

test('mesma prioridade: protecao (stop/trailing/alvo) vem antes de oportunidade, mesmo mais antiga', () => {
  const list = normalizeAlerts([
    { id: 'op', ticker: 'VALE3', type: 'oportunidade analistas', priority: 'alta', createdAt: T2 },
    { id: 'st', ticker: 'PETR4', type: 'stop loss acionado', priority: 'alta', createdAt: T0 },
  ])
  assert.deepEqual(sortAlerts(list).map((a) => a.id), ['st', 'op'])
})
