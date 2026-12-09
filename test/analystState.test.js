// Estados da opiniao dos analistas: atual, desatualizado, sem cobertura e falha.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAnalystSource, MAX_STALE_MS } from '../server/analystSource.js'
import { analystFromApi, analystUnavailable, engineAnalystInput } from '../lib/evaluation.js'

const good = {
  financialData: { targetMeanPrice: 65, targetLowPrice: 60, targetHighPrice: 72, numberOfAnalystOpinions: 18, recommendationKey: 'buy' },
  recommendationTrend: { trend: [{ strongBuy: 6, buy: 8, hold: 4, sell: 0, strongSell: 0 }] },
}
const yahoo = (steps) => {
  let i = 0
  return { async quoteSummary() { const s = steps[Math.min(i++, steps.length - 1)]; if (s instanceof Error) throw s; return s } }
}

test('API: sem cobertura e falha chegam como estados diferentes; consulta ok guarda a data da consulta', () => {
  assert.equal(analystFromApi({ available: false, failed: false }, 'HGLG11').coverage, 'none')
  assert.equal(analystFromApi({ available: false, failed: true }, 'PETR4').coverage, 'failed')
  const ok = analystFromApi({ available: true, analystsCount: 18, targetMean: 65, fetchedAt: '2026-12-08T13:00:00Z' }, 'SUZB3')
  assert.equal(ok.coverage, 'ok')
  assert.equal(ok.fetchedAt, '2026-12-08T13:00:00Z')
  const stale = analystFromApi({ available: true, stale: true, analystsCount: 18, targetMean: 65 }, 'SUZB3')
  assert.equal(stale.coverage, 'stale')
  assert.equal(stale.stale, true)
})

test('entrada do motor leva data da consulta, desatualizado e cobertura', () => {
  const input = engineAnalystInput({ ...analystFromApi({ available: true, stale: true, analystsCount: 5, targetMean: 10, fetchedAt: 'x' }, 'A') }, (v) => `fmt(${v})`)
  assert.equal(input.fetchedAt, 'fmt(x)')
  assert.equal(input.stale, true)
  assert.equal(engineAnalystInput(analystUnavailable('B', 'none')).coverage, 'none')
  assert.equal(engineAnalystInput(analystUnavailable('B', 'whatever')).coverage, 'failed')
})

test('fonte: ativo sem dados de analistas e "sem cobertura", nao falha', async () => {
  const src = createAnalystSource({ yahooFinance: yahoo([{ financialData: {}, recommendationTrend: { trend: [] } }]), retries: 1, retryDelayMs: 0 })
  const r = await src.fetchAnalystConsensus('HGLG11')
  assert.equal(r.available, false)
  assert.equal(r.error, undefined)
})

test('fonte: ultimo valor bom so ate a idade maxima; depois e falha', async () => {
  const realNow = Date.now
  try {
    const src = createAnalystSource({ yahooFinance: yahoo([good, new Error('rede'), new Error('rede')]), retries: 1, retryDelayMs: 0 })
    const first = await src.fetchAnalystConsensus('SUZB3')
    assert.equal(first.available, true)
    const recent = await src.fetchAnalystConsensus('SUZB3')
    assert.equal(recent.stale, true)
    const t0 = Date.parse(first.fetchedAt)
    Date.now = () => t0 + MAX_STALE_MS + 1000
    const old = await src.fetchAnalystConsensus('SUZB3')
    assert.equal(old.available, false)
    assert.ok(old.error, 'vira falha de comunicacao, nunca dado velho como atual')
  } finally {
    Date.now = realNow
  }
})
