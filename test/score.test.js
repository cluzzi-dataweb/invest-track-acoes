// Nota de atratividade (0-100): uma funcao (no motor), sem inventar dado. Mede o ATIVO:
// protecoes/concentracao da posicao pesam so na sugestao; teto so por risco do proprio ativo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluate, DECISION, SCORE_WEIGHTS, scoreBand } from '../lib/engine.js'
import { calculateVolatility } from '../lib/marketData.js'

const quote = (over = {}) => ({ price: 40, status: 'delayed', label: 'Atraso ~15 min', analysisValid: true, triggerValid: true, ...over })
const history = (over = {}) => ({ usable: true, status: 'ok', sma50: 38, rsi: 55, volatilityPct: 22, dayChangePct: 0.5, latestVolume: 1000, avgVolume: 1000, sessions: 120, lastSessionKey: '08/12/2026', ...over })
const buyers = (over = {}) => ({ available: true, analystsCount: 12, targetMean: 50, targetMin: 44, targetMax: 56, distribution: { strongBuy: 6, buy: 5, hold: 1, sell: 0, strongSell: 0 }, fetchedAt: '09/12/2026 10:00', source: 'Yahoo Finance (consenso)', ...over })
const watch = (over = {}) => ({ ticker: 'TEST3', context: 'watch', quote: quote(), history: history(), analyst: buyers(), ...over })
const position = (over = {}) => ({
  ticker: 'TEST3', context: 'position', quote: quote(), history: history(), analyst: buyers(),
  position: { quantity: 100, avgPrice: 35, pnlPct: 14.3 }, trailing: null,
  concentration: { weightPct: 10, kind: 'exact', buyAllowed: true, rebalance: false, applies: true }, limits: { maxWeightToBuy: 25, rebalanceWeight: 35 }, ...over,
})
const score = (input) => evaluate(input).score

test('pesos somam 100 e faixas seguem a classificacao combinada', () => {
  assert.equal(Object.values(SCORE_WEIGHTS).reduce((a, b) => a + b, 0), 100)
  assert.deepEqual([95, 85, 75, 60, 40, 10].map((v) => scoreBand(v).label), ['Excelente', 'Muito atrativo', 'Atrativo', 'Moderado', 'Pouco atrativo', 'Desfavoravel'])
  assert.equal(scoreBand(NaN).label, 'Sem nota')
})

test('oportunidade forte e coesa: nota alta, cinco criterios, fontes e data da consulta', () => {
  const s = score(watch())
  assert.ok(s.value >= 80, `nota ${s.value}`)
  assert.equal(s.components.length, 5)
  assert.equal(s.partial, false)
  assert.ok(s.sources.some((x) => /consultado em 09\/12\/2026 10:00/.test(x) && /nao da publicacao/.test(x)))
  assert.ok(s.favorable.length >= 3)
})

test('potencial muito alto SOZINHO nao produz nota alta (teto de +30% e consenso fraco)', () => {
  const s = score(watch({ analyst: buyers({ targetMean: 80, targetMin: 30, targetMax: 120, analystsCount: 4, distribution: { buy: 1, hold: 3 } }) }))
  const u = s.components.find((c) => c.key === 'upside')
  assert.ok(u.score <= 70, 'potencial incoerente com consenso manter nao conta inteiro')
  assert.ok(s.value < 70, `nota ${s.value}`)
  assert.ok(s.contrary.some((c) => /Potencial atipico/.test(c)))
  // +100% e +30% dao a mesma contribuicao de potencial
  const s30 = score(watch({ analyst: buyers({ targetMean: 52 }) }))
  const s100 = score(watch({ analyst: buyers({ targetMean: 80 }) }))
  assert.equal(s30.components.find((c) => c.key === 'upside').score, s100.components.find((c) => c.key === 'upside').score)
})

test('consenso desfavoravel com queda relevante: nota baixa e teto de risco do proprio ativo', () => {
  const sellers = buyers({ analystsCount: 9, targetMean: 36, targetMin: 32, targetMax: 41, distribution: { buy: 1, hold: 3, sell: 4, strongSell: 1 } })
  const w = score(watch({ analyst: sellers }))
  assert.ok(w.value < 50, `nota ${w.value}`)
  assert.ok(w.components.find((c) => c.key === 'upside').score <= 30)
  const p = evaluate(position({ analyst: sellers }))
  assert.ok([DECISION.REDUCE, DECISION.SELL].includes(p.decision))
  assert.ok(p.score.value <= 49)
  assert.equal(p.score.value, w.value, 'mesma nota na carteira e fora dela')
})

test('baixa cobertura (abaixo do minimo de analistas) = Sem nota, nunca zero', () => {
  const s = score(watch({ analyst: buyers({ analystsCount: 2, distribution: { buy: 2 } }) }))
  assert.equal(s.value, null)
  assert.equal(s.label, 'Sem nota')
  assert.match(s.reason, /Cobertura insuficiente/)
})

test('cobertura minima mas pouco confiavel pesa menos que consenso amplo', () => {
  const few = score(watch({ analyst: buyers({ analystsCount: 3, targetMin: 35, targetMax: 70, distribution: { buy: 2, hold: 1 } }) }))
  const many = score(watch())
  assert.ok(few.value < many.value)
  assert.ok(few.components.find((c) => c.key === 'reliability').score < many.components.find((c) => c.key === 'reliability').score)
})

test('volatilidade elevada reduz a nota e aparece como fator contra', () => {
  const calm = score(watch())
  const wild = score(watch({ history: history({ volatilityPct: 65 }) }))
  assert.ok(wild.value < calm.value)
  assert.ok(wild.contrary.some((c) => /Volatilidade elevada/.test(c)))
})

test('dados insuficientes: sem cotacao, FII sem cobertura, falha e analistas desatualizados = Sem nota', () => {
  assert.equal(score(watch({ quote: quote({ analysisValid: false, price: NaN }) })).value, null)
  const fii = score(watch({ ticker: 'HGLG11', analyst: { available: false, coverage: 'none' } }))
  assert.equal(fii.value, null)
  assert.match(fii.reason, /FIIs/)
  assert.equal(score(watch({ analyst: { available: false, coverage: 'failed' } })).value, null)
  const stale = score(watch({ analyst: buyers({ stale: true }) }))
  assert.equal(stale.value, null)
  assert.match(stale.reason, /desatualizada/)
})

test('historico indisponivel: tendencia e volatilidade ficam de fora (pesos redistribuidos), sem zero', () => {
  const s = score(watch({ history: { usable: false, reason: '12 pregoes no historico' } }))
  assert.ok(Number.isFinite(s.value))
  assert.equal(s.partial, true)
  assert.equal(s.components.length, 3)
  assert.equal(s.unavailable.length, 3, 'aviso de nota parcial + tendencia + volatilidade')
  assert.equal(Math.round(s.components.reduce((a, c) => a + c.effectiveWeight, 0)), 100)
})

test('RSI esticado limita a tendencia (risco do proprio ativo)', () => {
  const hot = score(watch({ history: history({ rsi: 78, sma50: 33 }) }))
  assert.ok(hot.components.find((c) => c.key === 'trend').score <= 40)
})

test('nota independe da posicao pessoal: trailing pendente, stop e concentracao mudam a sugestao, nao a nota', () => {
  const base = score(watch())
  const pending = evaluate(position({ position: { quantity: 100, avgPrice: 35, trailingPct: 10 }, trailing: { reliable: false, storedHigh: 60, suggestedHigh: 60, reason: 'em revisao' } }))
  assert.ok(['R04-TRAILING-NAO-VALIDADO', 'R10-COMPRA-BLOQ-PROTECAO'].includes(pending.ruleId))
  const stopHit = evaluate(position({ position: { quantity: 100, avgPrice: 50, stopLossPct: 10 } }))
  assert.equal(stopHit.decision, DECISION.SELL)
  const heavy = evaluate(position({ concentration: { weightPct: 40, kind: 'exact', buyAllowed: false, rebalance: true, applies: true } }))
  assert.equal(heavy.decision, DECISION.REDUCE)
  for (const r of [pending, stopHit, heavy]) {
    assert.equal(r.score.value, base.value, r.ruleId)
    assert.equal(r.score.cap, null)
    assert.ok(!r.score.contrary.some((c) => /trailing|stop|carteira|concentracao/i.test(c)), r.ruleId)
  }
})

test('nota parcial: marcada no chip, explicada na dica, ordenada depois da completa no empate', () => {
  const s = score(watch({ history: history({ volatilityPct: null }) }))
  assert.equal(s.partial, true)
  assert.equal(s.criteria, 4)
  assert.match(s.unavailable[0], /Avaliacao parcial: 4 de 5 criterios.*volatilidade.*Nao equivale a uma nota completa/)
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  assert.match(src, /function scoreChip[\s\S]*?is-partial[\s\S]*?parcial/)
  assert.match(src, /function tipScoreHtml[\s\S]*?Parcial · \$\{s\.criteria\} de 5/)
  assert.match(src, /function sortByScore[\s\S]*?partial\(a\) - partial\(b\)/)
})

test('volatilidade anualizada a partir do historico diario (sem fonte nova)', () => {
  const pts = Array.from({ length: 61 }, (_, i) => ({ date: new Date(Date.UTC(2026, 6, 1) + i * 86400000).toISOString(), close: 10 * (i % 2 ? 1.01 : 1) }))
  const v = calculateVolatility(pts, 60)
  assert.ok(v > 10 && v < 20, String(v))
  assert.equal(calculateVolatility(pts.slice(0, 10), 60), null)
})

test('uma unica funcao: telas leem result.score, nenhum calculo de nota no app', () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /SCORE_WEIGHTS|piecewise\(|0\.35\s*\*/)
  assert.match(src, /function scoreChip\(/)
})

test('dicas: um componente, conteudo do motor/analistas do proprio ativo, sem title nativo duplicado', () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  const tips = src.slice(src.indexOf('// --- Dicas (tooltips)'), src.indexOf('function consensusBadge('))
  assert.match(tips, /function tipDecisionHtml\(r\)[\s\S]*r\.headline[\s\S]*r\.favorable[\s\S]*r\.contrary/)
  assert.match(tips, /function tipScoreHtml\(r\)[\s\S]*s\.components[\s\S]*s\.unavailable/)
  assert.match(tips, /function tipConsensusHtml\(a\)[\s\S]*distribution[\s\S]*analystFetchedText/)
  const badge = src.slice(src.indexOf('function decisionBadge('), src.indexOf('function decisionWithScore('))
  assert.doesNotMatch(badge, /title=/)
  assert.match(badge, /tipAttr\("decision"/)
  assert.match(badge, /tipAttr\("score"/)
  assert.doesNotMatch(src, /class="cell-decision" data-label="Sugestao do app" title=/)
})
