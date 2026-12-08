import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  toFiniteNumber, classifyQuote, cleanHistory, calculateSMA, calculateRSI,
  volumeStats, dayChangePct, historyIsFresh, historyStatus, QUOTE_STATUS,
} from '../lib/marketData.js'
import { isTradingDay } from '../lib/b3Calendar.js'


// --- toFiniteNumber: null/undefined/'' nao podem virar 0 -------------------
test('toFiniteNumber trata null, undefined e string vazia como ausentes', () => {
  assert.ok(Number.isNaN(toFiniteNumber(null)))
  assert.ok(Number.isNaN(toFiniteNumber(undefined)))
  assert.ok(Number.isNaN(toFiniteNumber('')))
  assert.ok(Number.isNaN(toFiniteNumber('   ')))
  assert.ok(Number.isNaN(toFiniteNumber('abc')))
  assert.equal(toFiniteNumber(null, 7), 7)
  assert.equal(toFiniteNumber('0'), 0)
  assert.equal(toFiniteNumber(0), 0)
  assert.equal(toFiniteNumber('12.5'), 12.5)
})

// --- classifyQuote (sessao da B3) ------------------------------------------
// Horario de Brasilia, UTC-3. 08/12/2026 e terca-feira; pregao 10h-18h (inverno americano).
const brt = (iso) => Date.parse(`${iso}-03:00`)
const OPEN = brt('2026-12-08T15:00:00')
const AFTER = brt('2026-12-08T19:30:00')
const SATURDAY = brt('2026-12-12T11:00:00')
const PRE = brt('2026-12-08T09:00:00')

test('Yahoo nunca e "ao vivo": cotacao do pregao com ~15 min de atraso = atrasada, valida para gatilho', () => {
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-08T14:44:00') }, OPEN)
  assert.equal(q.status, QUOTE_STATUS.DELAYED)
  assert.equal(q.analysisValid, true)
  assert.equal(q.triggerValid, true)
  assert.equal(q.actionable, true)
  assert.equal(q.price, 10)
  assert.notEqual(classifyQuote({ price: 10, source: 'backend', quoteTime: OPEN - 60000 }, OPEN).status, QUOTE_STATUS.LIVE)
})

test('pregao aberto, ultimo negocio de hoje ha 2h: sem negocio recente, nao dispara gatilho', () => {
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-08T13:00:00') }, OPEN)
  assert.equal(q.status, QUOTE_STATUS.NO_RECENT_TRADE)
  assert.equal(q.analysisValid, true)
  assert.equal(q.triggerValid, false)
})

test('pregao aberto com cotacao de ontem: fechamento anterior NAO e preco atual para gatilho', () => {
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-07T17:58:00') }, OPEN)
  assert.equal(q.status, QUOTE_STATUS.PREVIOUS_CLOSE)
  assert.equal(q.analysisValid, true)
  assert.equal(q.triggerValid, false)
})

test('fechamento anterior marcado pela fonte (previousClose) nunca vale para gatilho', () => {
  for (const now of [OPEN, AFTER, SATURDAY]) {
    const q = classifyQuote({ price: 10, source: 'backend', priceKind: 'previous-close', quoteTime: null }, now)
    assert.equal(q.status, QUOTE_STATUS.PREVIOUS_CLOSE)
    assert.equal(q.triggerValid, false)
  }
})

test('apos o fechamento, cotacao do pregao de hoje = ultimo fechamento, valida para gatilho', () => {
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-08T17:57:00') }, AFTER)
  assert.equal(q.status, QUOTE_STATUS.LAST_CLOSE)
  assert.equal(q.triggerValid, true)
})

test('antes da abertura, fechamento de ontem e o preco vigente', () => {
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-07T17:59:00') }, PRE)
  assert.equal(q.status, QUOTE_STATUS.LAST_CLOSE)
  assert.equal(q.triggerValid, true)
})

test('fim de semana: fechamento de sexta e vigente; de quinta esta um pregao atrasado', () => {
  const fri = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-11T17:58:00') }, SATURDAY)
  assert.equal(fri.status, QUOTE_STATUS.LAST_CLOSE)
  assert.equal(fri.triggerValid, true)
  const thu = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-10T17:58:00') }, SATURDAY)
  assert.equal(thu.status, QUOTE_STATUS.PREVIOUS_CLOSE)
  assert.equal(thu.triggerValid, false)
  assert.equal(thu.analysisValid, true)
})

test('feriado prolongado nao torna o fechamento desatualizado (Natal 2026)', () => {
  // 23/12 (qua) e o ultimo pregao antes de 24 e 25/12; segunda 28/12 antes da abertura.
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-23T17:58:00') }, brt('2026-12-28T09:00:00'))
  assert.equal(q.status, QUOTE_STATUS.LAST_CLOSE)
  assert.equal(q.triggerValid, true)
})

test('cotacao dois ou mais pregoes atrasada = desatualizada, sem analise nem gatilho', () => {
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: brt('2026-12-03T17:58:00') }, AFTER)
  assert.equal(q.status, QUOTE_STATUS.STALE)
  assert.equal(q.analysisValid, false)
  assert.equal(q.triggerValid, false)
  assert.equal(q.actionable, false)
  assert.equal(q.price, 10)
})

test('sem horario confiavel: horario desconhecido, bloqueia gatilho; fetchedAt NAO conta como evidencia', () => {
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: null, fetchedAt: OPEN - 1000 }, OPEN)
  assert.equal(q.status, QUOTE_STATUS.UNKNOWN_TIME)
  assert.equal(q.triggerValid, false)
  assert.equal(q.analysisValid, true)
})

test('fechamento do historico durante o pregao (barra parcial, sem horario do negocio) nao dispara gatilho', () => {
  const q = classifyQuote({ price: 10, source: 'historical-fallback', quoteTime: brt('2026-12-08T10:00:00') }, OPEN)
  assert.equal(q.triggerValid, false)
  const after = classifyQuote({ price: 10, source: 'historical-fallback', quoteTime: brt('2026-12-08T10:00:00') }, AFTER)
  assert.equal(after.status, QUOTE_STATUS.LAST_CLOSE)
  assert.equal(after.triggerValid, true)
})

test('sem preco = indisponivel', () => {
  for (const price of [null, undefined, '']) {
    const q = classifyQuote({ price, source: 'backend' }, OPEN)
    assert.equal(q.status, QUOTE_STATUS.UNAVAILABLE)
    assert.equal(q.actionable, false)
    assert.equal(q.triggerValid, false)
    assert.ok(Number.isNaN(q.price))
  }
  assert.equal(classifyQuote(null, OPEN).status, QUOTE_STATUS.UNAVAILABLE)
  assert.equal(classifyQuote({ price: NaN, source: 'unavailable' }, OPEN).status, QUOTE_STATUS.UNAVAILABLE)
})

test('preco zero, negativo ou texto = invalido', () => {
  for (const price of [0, -3, 'abc', Infinity]) {
    const q = classifyQuote({ price, source: 'backend', quoteTime: OPEN - 60000 }, OPEN)
    assert.equal(q.status, QUOTE_STATUS.INVALID, `price ${price}`)
    assert.equal(q.actionable, false)
  }
})

test('preco medio da carteira NUNCA e aceito como cotacao', () => {
  const q = classifyQuote({ price: 32.5, source: 'portfolio-avg', quoteTime: OPEN }, OPEN)
  assert.equal(q.status, QUOTE_STATUS.INVALID)
  assert.equal(q.actionable, false)
  assert.ok(Number.isNaN(q.price))
})

test('horario no futuro (relogio errado) e invalido', () => {
  const q = classifyQuote({ price: 10, source: 'backend', quoteTime: OPEN + 48 * 3600000 }, OPEN)
  assert.equal(q.status, QUOTE_STATUS.INVALID)
  assert.equal(q.triggerValid, false)
})

// --- historico e indicadores ------------------------------------------------
const day = (i) => new Date(Date.UTC(2026, 6, 1 + i)).toISOString()
const series = (closes, volume = 1000) => closes.map((close, i) => ({ date: day(i), close, volume }))

test('cleanHistory remove pontos invalidos, ordena e deduplica por data', () => {
  const raw = [
    { date: day(2), close: 12, volume: 5 },
    { date: day(0), close: 10, volume: 5 },
    { date: day(1), close: null, volume: 5 },
    { date: day(1), close: 0, volume: 5 },
    { date: day(3), close: 'x', volume: 5 },
    { date: day(2), close: 12.5, volume: 7 },
    null,
  ]
  const clean = cleanHistory(raw)
  assert.deepEqual(clean.map((p) => p.close), [10, 12.5])
})

test('SMA exige periodo completo de dados validos', () => {
  assert.equal(calculateSMA(series([1, 2, 3]), 5), null)
  assert.equal(calculateSMA(series([1, 2, 3, 4, 5]), 5), 3)
  assert.equal(calculateSMA(series([10, 1, 2, 3, 4, 5]), 5), 3)
})

test('RSI (Wilder) bate com valor de referencia', () => {
  // Serie classica do livro de Wilder (via StockCharts): RSI(14) no 15o fechamento = 70.53
  const closes = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08, 45.89, 46.03, 45.61, 46.28, 46.28]
  const rsi = calculateRSI(series(closes), 14)
  assert.ok(Math.abs(rsi - 70.53) < 0.1, `rsi ${rsi}`)
})

test('RSI com dados insuficientes = null', () => {
  assert.equal(calculateRSI(series([1, 2, 3]), 14), null)
})

test('RSI de serie parada (sem altas nem baixas) = null, nao 100', () => {
  assert.equal(calculateRSI(series(Array(30).fill(10)), 14), null)
})

test('RSI so de altas = 100 (legitimo)', () => {
  const rsi = calculateRSI(series(Array.from({ length: 20 }, (_, i) => 10 + i)), 14)
  assert.equal(rsi, 100)
})

test('volumeStats ignora o pregao atual na media e exige volumes validos', () => {
  const pts = series(Array(25).fill(10), 1000)
  pts[pts.length - 1].volume = 3000
  const v = volumeStats(pts)
  assert.equal(v.latestVolume, 3000)
  assert.equal(v.avgVolume, 1000)
})

test('volumeStats sem volumes suficientes devolve NaN', () => {
  const pts = series(Array(25).fill(10), 0)
  const v = volumeStats(pts)
  assert.ok(Number.isNaN(v.avgVolume))
})

test('dayChangePct ausente = NaN (nao 0)', () => {
  assert.ok(Number.isNaN(dayChangePct(series([10]))))
  assert.ok(Math.abs(dayChangePct(series([10, 9])) - -10) < 1e-9)
})

// --- historyStatus: frescor contado em pregoes, lacunas, futuro, saltos ----
function sessionsSeries(keys, closeFn = (i) => 10 + (i % 5) * 0.1) {
  return keys.map((k, i) => ({ date: `${k}T13:00:00.000Z`, close: closeFn(i), volume: 1000 }))
}
function tradingKeysUntil(endKey, n) {
  const out = []
  let d = new Date(`${endKey}T12:00:00Z`)
  while (out.length < n) {
    const k = d.toISOString().slice(0, 10)
    if (isTradingDay(k)) out.unshift(k)
    d = new Date(d.getTime() - 86400000)
  }
  return out
}

test('historico em dia (ultimo pregao concluido presente) e utilizavel', () => {
  const h = historyStatus(sessionsSeries(tradingKeysUntil('2026-12-08', 60)), AFTER)
  assert.equal(h.status, 'ok')
  assert.equal(h.usable, true)
  assert.equal(h.sessionsBehind, 0)
})

test('durante o pregao a barra de hoje e parcial: fica fora dos indicadores', () => {
  const h = historyStatus(sessionsSeries(tradingKeysUntil('2026-12-08', 60)), OPEN)
  assert.equal(h.usable, true)
  assert.equal(h.partial?.date.slice(0, 10), '2026-12-08')
  assert.equal(h.completed.at(-1).date.slice(0, 10), '2026-12-07')
})

test('tolerancia em pregoes: segunda de manha apos feriado prolongado ainda esta em dia', () => {
  const h = historyStatus(sessionsSeries(tradingKeysUntil('2026-12-23', 60)), brt('2026-12-28T09:00:00'))
  assert.equal(h.sessionsBehind, 0)
  assert.equal(h.usable, true)
})

test('historico atrasado em 2+ pregoes nao e utilizavel', () => {
  const h = historyStatus(sessionsSeries(tradingKeysUntil('2026-12-03', 60)), AFTER)
  assert.equal(h.status, 'stale')
  assert.equal(h.usable, false)
  assert.equal(h.sessionsBehind, 3)
})

test('lacunas: pregoes faltando no meio da serie invalidam os indicadores', () => {
  const keys = tradingKeysUntil('2026-12-08', 60)
  const holed = keys.filter((_, i) => i < 20 || i > 27)
  const h = historyStatus(sessionsSeries(holed), AFTER)
  assert.equal(h.status, 'gaps')
  assert.equal(h.missingSessions, 8)
  assert.equal(h.usable, false)
})

test('barra no futuro torna a serie inconsistente', () => {
  const pts = sessionsSeries(tradingKeysUntil('2026-12-08', 60))
  pts.push({ date: '2026-12-15T13:00:00.000Z', close: 10, volume: 1 })
  const h = historyStatus(pts, AFTER)
  assert.equal(h.status, 'inconsistent')
  assert.equal(h.usable, false)
})

test('salto de preco tipico de desdobramento nao ajustado torna a serie inconsistente', () => {
  const pts = sessionsSeries(tradingKeysUntil('2026-12-08', 60), (i) => (i < 40 ? 40 : 10))
  const h = historyStatus(pts, AFTER)
  assert.equal(h.status, 'inconsistent')
  assert.match(h.reason, /salto/i)
})

test('historico curto demais e vazio', () => {
  assert.equal(historyStatus([], AFTER).status, 'empty')
  assert.equal(historyStatus(sessionsSeries(tradingKeysUntil('2026-12-08', 10)), AFTER).status, 'insufficient')
})

test('historyIsFresh segue o historyStatus', () => {
  assert.equal(historyIsFresh(sessionsSeries(tradingKeysUntil('2026-12-08', 60)), AFTER), true)
  assert.equal(historyIsFresh(sessionsSeries(tradingKeysUntil('2026-11-20', 60)), AFTER), false)
  assert.equal(historyIsFresh([], AFTER), false)
})
