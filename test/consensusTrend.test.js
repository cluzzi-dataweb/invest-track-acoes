// Tendencia do consenso e proxima data ex: dados que ja vinham na consulta de analistas
// (recommendationTrend 0m..-3m e calendarEvents no mesmo quoteSummary). Sem requisicao nova.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { consensusTrend } from '../lib/consensus.js'
import { createAnalystSource } from '../server/analystSource.js'
import { analystFromApi } from '../lib/evaluation.js'

const t = (period, strongBuy, buy, hold, sell = 0, strongSell = 0) => ({ period, strongBuy, buy, hold, sell, strongSell })

test('consenso melhorando: menos "manter" e mais compra em 3 meses (caso real WEGE3)', () => {
  const r = consensusTrend([t('0m', 4, 11, 1), t('-1m', 4, 11, 1), t('-2m', 4, 10, 2), t('-3m', 4, 6, 6)])
  assert.equal(r.direction, 'up')
  assert.equal(r.months, 3)
  assert.ok(r.delta > 0.3)
})

test('consenso piorando e estavel', () => {
  assert.equal(consensusTrend([t('0m', 1, 3, 8, 2), t('-3m', 4, 8, 2)]).direction, 'down')
  assert.equal(consensusTrend([t('0m', 3, 8, 2), t('-1m', 3, 8, 2), t('-3m', 4, 8, 1)]).direction, 'flat', 'PETR4: variacao pequena')
})

test('sem historico suficiente = sem tendencia (nunca inventa)', () => {
  assert.equal(consensusTrend([t('0m', 3, 8, 2)]), null)
  assert.equal(consensusTrend([t('-1m', 3, 8, 2), t('-3m', 3, 8, 2)]), null, 'sem o mes atual')
  assert.equal(consensusTrend(undefined), null)
})

test('fonte: historico mensal e data ex no mesmo quoteSummary; chegam ao app', async () => {
  let modules = null
  const src = createAnalystSource({
    retries: 1, retryDelayMs: 0,
    yahooFinance: { async quoteSummary(_s, opts) { modules = opts.modules; return {
      financialData: { targetMeanPrice: 50, numberOfAnalystOpinions: 13, recommendationKey: 'buy' },
      recommendationTrend: { trend: [t('0m', 2, 8, 3), t('-1m', 2, 7, 4), t('-2m', 0, 0, 0), t('-3m', 2, 9, 2)] },
      calendarEvents: { exDividendDate: new Date('2027-01-04T00:00:00Z') },
    } } },
  })
  const r = await src.fetchAnalystConsensus('ITUB4')
  assert.deepEqual(modules, ['financialData', 'recommendationTrend', 'calendarEvents'])
  assert.deepEqual(r.trendHistory.map((x) => x.period), ['0m', '-1m', '-3m'], 'mes sem votos fica de fora')
  assert.equal(r.exDividendDate, '2027-01-04T00:00:00.000Z')
  const a = analystFromApi({ ...r, available: true }, 'ITUB4')
  assert.equal(a.trendHistory.length, 3)
  assert.equal(a.exDividendDate, '2027-01-04T00:00:00.000Z')
  // FII sem cobertura ainda leva a data ex
  assert.equal(analystFromApi({ available: false, exDividendDate: '2027-01-04T00:00:00.000Z' }, 'HGLG11').exDividendDate, '2027-01-04T00:00:00.000Z')
})

test('app: tendencia so como contexto (dica e seta), proxima data ex so se futura; motor intocado', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  assert.match(app, /function tipTrendHtml[\s\S]*?consensusTrend/)
  assert.match(app, /function nextExDateHtml[\s\S]*?if \(key <= window\.B3Calendar\.brtDateKey\(Date\.now\(\)\)\) return ""/)
  // calendarEvents traz so o dia (meia-noite UTC): converter para Brasilia recuava um dia (04/01 virava 03/01)
  assert.match(app, /function nextExDateHtml[\s\S]*?analyst\.exDividendDate\.slice\(0, 10\)/)
  const engine = readFileSync(new URL('../lib/engine.js', import.meta.url), 'utf8')
  assert.doesNotMatch(engine, /trendHistory|exDividendDate|consensusTrend/)
})
