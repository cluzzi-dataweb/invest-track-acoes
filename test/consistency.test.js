import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluate } from '../lib/engine.js'
import { mergePayloads } from '../lib/cloudSync.js'
import { isTrailingReliable } from '../lib/trailing.js'

// Consistencia entre telas e entre dispositivos (F1).

const appSrc = readFileSync(new URL('../app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

const quote = { price: 64, status: 'delayed', label: 'Atraso ~15 min', analysisValid: true, triggerValid: true, sourceDelayMin: 15 }
const history = { usable: true, status: 'ok', sma50: 60, rsi: 55, dayChangePct: 0.2, latestVolume: 1000, avgVolume: 1000, sessions: 120, lastSessionKey: '07/12/2026' }
const analyst = { available: true, analystsCount: 10, targetMean: 80, targetMin: 70, targetMax: 90, distribution: { strongBuy: 4, buy: 4, hold: 2, sell: 0, strongSell: 0 } }

// Mesmo adaptador do app (engineTrailingInput): so confia na maxima com meta valida.
function trailingInput(highs, meta, ticker) {
  const reliable = isTrailingReliable(meta[ticker], highs[ticker])
  return { reliable, status: meta[ticker]?.status || 'pending', high: reliable ? highs[ticker] : NaN, storedHigh: highs[ticker] }
}

function decideOn(payload) {
  return evaluate({
    ticker: 'VALE3', context: 'position', quote, history, analyst,
    position: { quantity: 100, avgPrice: 70, pnlPct: -8.6, trailingPct: 8 },
    trailing: trailingInput(payload.trailingHighs, payload.trailingMeta || {}, 'VALE3'),
    concentration: { weightPct: 10, kind: 'exact', buyAllowed: true, rebalance: false, applies: true },
    limits: { maxWeightToBuy: 25, rebalanceWeight: 35 },
  })
}

test('DISPOSITIVOS: maxima em revisao em um aparelho gera a mesma decisao no outro apos a sincronizacao', () => {
  // Aparelho A validou: maxima 70 suspeita (= preco medio, ativacao presumida).
  const deviceA = {
    portfolio: [], trailingHighs: { VALE3: 70 },
    trailingMeta: { VALE3: { status: 'suspect', value: 70, reason: 'maxima igual ao preco medio', origin: 'historico', activation: 'presumida' } },
    trailingAudit: [{ id: 'VALE3|2026-12-08T10:00:00.000Z|suspect', ticker: 'VALE3', status: 'suspect' }],
  }
  // Aparelho B tem a mesma maxima, sem validacao local ainda.
  const deviceB = { portfolio: [], trailingHighs: { VALE3: 70 }, trailingMeta: {}, trailingAudit: [] }

  const cloudAfterA = mergePayloads(deviceA, {})
  const onB = mergePayloads(deviceB, cloudAfterA)
  assert.deepEqual(onB.trailingMeta, deviceA.trailingMeta)
  assert.equal(onB.trailingAudit.length, 1)

  const a = decideOn(deviceA)
  const b = decideOn(onB)
  assert.equal(a.decision, b.decision)
  assert.equal(a.ruleId, b.ruleId)
  // VALE3: trailing nao validado que poderia disparar bloqueia o aumento de posicao.
  assert.equal(a.decision, 'AGUARDAR')
  assert.equal(a.ruleId, 'R04-TRAILING-NAO-VALIDADO')
})

test('DISPOSITIVOS: payload antigo sem meta nao transforma maxima em confiavel', () => {
  const old = { portfolio: [], trailingHighs: { VALE3: 70 } }
  const merged = mergePayloads({ portfolio: [] }, old)
  const r = decideOn(merged)
  assert.notEqual(r.decision, 'COMPRAR')
  assert.equal(r.protections.unverified.length > 0 || r.protections.pending.length > 0, true)
})

test('TELAS: o app nao monta decisao fora do motor', () => {
  // Nenhuma atribuicao direta de decisao a partir de regras locais.
  assert.doesNotMatch(appSrc, /(finalSignal|decision)\s*=\s*"(COMPRAR|VENDER|REDUZIR|MANTER|AGUARDAR)"/)
  // Funcoes de decisao paralelas removidas.
  for (const name of ['getFinalSignal', 'classifyAsset', 'buildAgentDecision', 'buildOpportunityRadar', 'buildTop10AgentInsights', 'getAnalystOpportunitySignal']) {
    assert.doesNotMatch(appSrc, new RegExp(`function ${name}\\(`), name)
  }
  // Todas as telas leem o mesmo indice de decisoes.
  for (const fn of ['renderAttention', 'radarItems', 'renderAlertGroups', 'renderTop10Panel', 'renderWatchlistPanel', 'renderAssetAnalysis']) {
    const body = appSrc.slice(appSrc.indexOf(`function ${fn}(`), appSrc.indexOf('\n}\n', appSrc.indexOf(`function ${fn}(`)))
    assert.match(body, /decisionIndexFor\(/, fn)
  }
  // Oportunidade de compra em alerta: so quando a regra de compra do motor decide.
  assert.match(appSrc, /row\.decision\.ruleId === "R14-COMPRA"/)
})

test('RADAR: sem XP, niveis, missoes, score ou confianca em %', () => {
  const start = appSrc.indexOf('function renderRadar(')
  assert.ok(start > 0, 'radar de oportunidades presente')
  const body = appSrc.slice(start, appSrc.indexOf('\n}\n', start))
  // A nota de atratividade vem do motor (result.score) e so e exibida/ordenada aqui.
  const shown = body.replace(/scoreSortHeader|sortByScore|decisionWithScore/g, '')
  assert.doesNotMatch(shown, /\bXP\b|nivel|level up|missao|missoes|confianca|confidence|score/i)
  assert.doesNotMatch(appSrc, /agent-radar-score|mood-excited/)
})
