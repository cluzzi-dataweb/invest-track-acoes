// Calendario e sessao de negociacao do mercado a vista da B3. Puro.
//
// Fontes (conferidas em 12/2026): calendario oficial da B3 de 2026 e oficios de
// horario. Regras:
// - Sem pregao: fins de semana, feriados nacionais, Carnaval (seg/ter),
//   Sexta-feira Santa, Corpus Christi, Consciencia Negra (20/11), 24/12 e 31/12.
// - Feriados municipais de Sao Paulo (25/01, 09/07) TEM pregao desde 2022.
// - Quarta-feira de Cinzas: abertura as 13h.
// - Fim da sessao (call de fechamento): 18h no inverno americano, 17h durante o
//   horario de verao dos EUA (a B3 ajusta a grade no primeiro pregao apos a troca).
// A B3 pode alterar a grade: datas extras entram em EXTRA_CLOSED_DAYS.

export const SESSION_STATE = {
  PRE_OPEN: 'pre-open',
  OPEN: 'open',
  AFTER_CLOSE: 'after-close',
  NO_SESSION: 'no-session',
}

export const EXTRA_CLOSED_DAYS = new Set([])

// Calendario versionado por ano. Ano CONFIRMADO: lista oficial publicada pela B3.
// Ano ausente: estimado pelas regras (feriados nacionais + datas moveis) e marcado
// como nao confirmado; o horario tambem e estimado (a B3 pode mudar a grade).
export const CALENDAR_YEARS = {
  2026: {
    confirmed: true,
    source: 'B3 — calendario de negociacao 2026 (comunicado oficial)',
    closed: ['2026-01-01', '2026-02-16', '2026-02-17', '2026-04-03', '2026-04-21', '2026-05-01', '2026-06-04',
      '2026-09-07', '2026-10-12', '2026-11-02', '2026-11-20', '2026-12-24', '2026-12-25', '2026-12-31'],
    lateOpen: { '2026-02-18': [13, 0] },
  },
}

export function calendarInfo(year) {
  const y = CALENDAR_YEARS[year]
  return y
    ? { year, confirmed: true, source: y.source }
    : { year, confirmed: false, source: 'estimado pelas regras de feriados; calendario oficial da B3 ainda nao registrado' }
}

const BRT_OFFSET_MS = 3 * 60 * 60 * 1000
const DAY_MS = 86400000

const FIXED_HOLIDAYS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-24', '12-25', '12-31']

function pad(n) {
  return String(n).padStart(2, '0')
}

function keyFromUtcDate(d) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

function dateFromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

function addDays(key, days) {
  return keyFromUtcDate(new Date(dateFromKey(key).getTime() + days * DAY_MS))
}

export function brtDateKey(ms) {
  return keyFromUtcDate(new Date(ms - BRT_OFFSET_MS))
}

// Domingo de Pascoa (algoritmo anonimo gregoriano).
function easterKey(year) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return `${year}-${pad(month)}-${pad(day)}`
}

const movableCache = new Map()
function movableDays(year) {
  if (!movableCache.has(year)) {
    const easter = easterKey(year)
    movableCache.set(year, {
      closed: new Set([addDays(easter, -48), addDays(easter, -47), addDays(easter, -2), addDays(easter, 60)]),
      ashWednesday: addDays(easter, -46),
    })
  }
  return movableCache.get(year)
}

function nthSundayKey(year, month, n) {
  const first = new Date(Date.UTC(year, month - 1, 1))
  const offset = (7 - first.getUTCDay()) % 7
  return keyFromUtcDate(new Date(first.getTime() + (offset + 7 * (n - 1)) * DAY_MS))
}

function isUsDst(key) {
  const year = Number(key.slice(0, 4))
  return key >= nthSundayKey(year, 3, 2) && key < nthSundayKey(year, 11, 1)
}

export function isTradingDay(key) {
  const weekday = dateFromKey(key).getUTCDay()
  if (weekday === 0 || weekday === 6) return false
  if (EXTRA_CLOSED_DAYS.has(key)) return false
  const official = CALENDAR_YEARS[Number(key.slice(0, 4))]
  if (official) return !official.closed.includes(key)
  if (FIXED_HOLIDAYS.includes(key.slice(5))) return false
  if (movableDays(Number(key.slice(0, 4))).closed.has(key)) return false
  if (EXTRA_CLOSED_DAYS.has(key)) return false
  return true
}

const brtTime = (key, hh, mm) => dateFromKey(key).getTime() + (hh * 60 + mm) * 60000 + BRT_OFFSET_MS

export function sessionFor(key) {
  if (!isTradingDay(key)) return null
  const year = Number(key.slice(0, 4))
  const official = CALENDAR_YEARS[year]
  const late = official ? official.lateOpen?.[key] : (movableDays(year).ashWednesday === key ? [13, 0] : null)
  return {
    dateKey: key,
    openMs: late ? brtTime(key, late[0], late[1]) : brtTime(key, 10, 0),
    closeMs: isUsDst(key) ? brtTime(key, 17, 0) : brtTime(key, 18, 0),
    estimated: !official,
  }
}

export function previousTradingDay(key) {
  let k = addDays(key, -1)
  for (let i = 0; i < 30 && !isTradingDay(k); i += 1) k = addDays(k, -1)
  return k
}

export function sessionInfo(nowMs) {
  const dateKey = brtDateKey(nowMs)
  const session = sessionFor(dateKey)
  if (!session) return { state: SESSION_STATE.NO_SESSION, dateKey, session: null }
  if (nowMs < session.openMs) return { state: SESSION_STATE.PRE_OPEN, dateKey, session }
  if (nowMs < session.closeMs) return { state: SESSION_STATE.OPEN, dateKey, session }
  return { state: SESSION_STATE.AFTER_CLOSE, dateKey, session }
}

export function lastCompletedSession(nowMs) {
  const info = sessionInfo(nowMs)
  if (info.state === SESSION_STATE.AFTER_CLOSE) return info.session
  return sessionFor(previousTradingDay(info.dateKey))
}

// Pregoes em (fromKey, toKey]. 0 quando iguais ou fora de ordem.
export function tradingDaysBetween(fromKey, toKey) {
  if (!fromKey || !toKey || fromKey >= toKey) return 0
  let count = 0
  let k = addDays(fromKey, 1)
  for (let i = 0; i < 4000 && k <= toKey; i += 1) {
    if (isTradingDay(k)) count += 1
    k = addDays(k, 1)
  }
  return count
}
