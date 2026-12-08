import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  isTradingDay, sessionFor, sessionInfo, lastCompletedSession, previousTradingDay,
  tradingDaysBetween, brtDateKey, SESSION_STATE, calendarInfo,
} from '../lib/b3Calendar.js'

// Horario de Brasilia (UTC-3, sem horario de verao desde 2019).
const brt = (iso) => Date.parse(`${iso}-03:00`)

test('feriados de 2026 conforme calendario da B3', () => {
  for (const day of ['2026-01-01', '2026-02-16', '2026-02-17', '2026-04-03', '2026-04-21', '2026-05-01',
    '2026-06-04', '2026-09-07', '2026-10-12', '2026-11-02', '2026-11-20', '2026-12-24', '2026-12-25', '2026-12-31']) {
    assert.equal(isTradingDay(day), false, day)
  }
})

test('dias uteis normais e feriados municipais de SP tem pregao', () => {
  for (const day of ['2026-01-02', '2026-01-26', '2026-07-09', '2026-12-08', '2026-12-30']) {
    assert.equal(isTradingDay(day), true, day)
  }
  assert.equal(isTradingDay('2026-01-25'), false) // domingo
})

test('Pascoa movel: 2027 tem Carnaval 8-9/fev e Sexta Santa 26/mar', () => {
  assert.equal(isTradingDay('2027-02-08'), false)
  assert.equal(isTradingDay('2027-02-09'), false)
  assert.equal(isTradingDay('2027-03-26'), false)
  assert.equal(isTradingDay('2027-05-27'), false) // Corpus Christi
})

test('Quarta-feira de Cinzas abre as 13h', () => {
  const s = sessionFor('2026-02-18')
  assert.equal(s.openMs, brt('2026-02-18T13:00:00'))
})

test('fechamento: 18h no inverno americano, 17h no horario de verao dos EUA', () => {
  assert.equal(sessionFor('2026-12-08').closeMs, brt('2026-12-08T18:00:00'))
  assert.equal(sessionFor('2026-11-03').closeMs, brt('2026-11-03T18:00:00')) // primeiro pregao apos o fim do DST
  assert.equal(sessionFor('2026-10-30').closeMs, brt('2026-10-30T17:00:00'))
  assert.equal(sessionFor('2026-03-09').closeMs, brt('2026-03-09T17:00:00')) // primeiro pregao apos o inicio do DST
  assert.equal(sessionFor('2026-03-06').closeMs, brt('2026-03-06T18:00:00'))
})

test('estado do pregao ao longo do dia', () => {
  assert.equal(sessionInfo(brt('2026-12-08T09:30:00')).state, SESSION_STATE.PRE_OPEN)
  assert.equal(sessionInfo(brt('2026-12-08T10:00:00')).state, SESSION_STATE.OPEN)
  assert.equal(sessionInfo(brt('2026-12-08T17:59:00')).state, SESSION_STATE.OPEN)
  assert.equal(sessionInfo(brt('2026-12-08T18:00:00')).state, SESSION_STATE.AFTER_CLOSE)
  assert.equal(sessionInfo(brt('2026-12-12T12:00:00')).state, SESSION_STATE.NO_SESSION) // sabado
  assert.equal(sessionInfo(brt('2026-12-25T12:00:00')).state, SESSION_STATE.NO_SESSION)
})

test('ultimo pregao concluido', () => {
  assert.equal(lastCompletedSession(brt('2026-12-08T19:00:00')).dateKey, '2026-12-08')
  assert.equal(lastCompletedSession(brt('2026-12-08T11:00:00')).dateKey, '2026-12-07')
  assert.equal(lastCompletedSession(brt('2026-12-08T09:00:00')).dateKey, '2026-12-07')
  assert.equal(lastCompletedSession(brt('2026-12-13T12:00:00')).dateKey, '2026-12-11') // domingo -> sexta
  assert.equal(lastCompletedSession(brt('2027-01-01T12:00:00')).dateKey, '2026-12-30')
})

test('pregao anterior e contagem de pregoes', () => {
  assert.equal(previousTradingDay('2026-12-28'), '2026-12-23')
  assert.equal(previousTradingDay('2027-01-04'), '2026-12-30')
  assert.equal(tradingDaysBetween('2026-12-23', '2026-12-28'), 1)
  assert.equal(tradingDaysBetween('2026-12-01', '2026-12-08'), 5)
  assert.equal(tradingDaysBetween('2026-12-08', '2026-12-08'), 0)
})

test('brtDateKey converte UTC para a data de Brasilia', () => {
  assert.equal(brtDateKey(Date.parse('2026-12-09T02:00:00Z')), '2026-12-08')
  assert.equal(brtDateKey(Date.parse('2026-12-09T03:00:00Z')), '2026-12-09')
})

test('calendario versionado: 2026 confirmado pela fonte oficial; 2027 estimado e sinalizado', () => {
  assert.equal(calendarInfo(2026).confirmed, true)
  assert.match(calendarInfo(2026).source, /B3/)
  assert.equal(calendarInfo(2027).confirmed, false)
  assert.equal(sessionFor('2026-12-08').estimated, false)
  assert.equal(sessionFor('2027-03-01').estimated, true)
})
