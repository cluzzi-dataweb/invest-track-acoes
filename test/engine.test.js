import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate, DECISION, RULES, ENGINE_VERSION, relevance, resolveEngineConfig } from '../lib/engine.js'

// Dados controlados. Cotacao valida para gatilho, historico em dia, 10 analistas compradores.
const quote = (over = {}) => ({ price: 40, status: 'delayed', label: 'Atraso ~15 min', analysisValid: true, triggerValid: true, quoteTime: '11:24', source: 'Yahoo', sourceDelayMin: 15, ...over })
const history = (over = {}) => ({ usable: true, status: 'ok', sma50: 38, rsi: 55, dayChangePct: 0.5, latestVolume: 1000, avgVolume: 1000, sessions: 120, lastSessionKey: '2026-12-07', ...over })
const buyers = (over = {}) => ({ available: true, analystsCount: 10, targetMean: 50, targetMin: 42, targetMax: 60, distribution: { strongBuy: 4, buy: 4, hold: 2, sell: 0, strongSell: 0 }, ...over })
const sellers = (over = {}) => ({ available: true, analystsCount: 9, targetMean: 38.8, targetMin: 34, targetMax: 43, distribution: { strongBuy: 0, buy: 1, hold: 3, sell: 4, strongSell: 1 }, ...over })
const conc = (over = {}) => ({ weightPct: 10, kind: 'exact', buyAllowed: true, rebalance: false, applies: true, reason: '', ...over })
const limits = { maxWeightToBuy: 25, rebalanceWeight: 35 }

function position(over = {}) {
  return {
    ticker: 'TEST3', context: 'position', quote: quote(), history: history(), analyst: buyers(),
    position: { quantity: 100, avgPrice: 35, pnlPct: 14.3, buyMorePrice: 33 },
    trailing: null, concentration: conc(), limits, ...over,
  }
}

const decide = (input) => evaluate(input)

test('saida padrao: versao, regra, decisao e campos obrigatorios', () => {
  const r = decide(position())
  assert.equal(r.engineVersion, ENGINE_VERSION)
  assert.ok(RULES[r.ruleId])
  assert.equal(r.decision, RULES[r.ruleId].decision)
  for (const k of ['headline', 'horizon', 'conditions', 'favorable', 'contrary', 'asset', 'position', 'risk', 'data', 'protections']) assert.ok(k in r, k)
  assert.ok(Array.isArray(r.data.used) && Array.isArray(r.data.missing))
})

test('ativo atrativo com momento favoravel e carteira comportando = COMPRAR (R14)', () => {
  const r = decide(position())
  assert.equal(r.ruleId, 'R14-COMPRA')
  assert.equal(r.decision, DECISION.BUY)
  assert.match(r.headline, /consenso compra/)
})

// --- ITUB4: antes "ATENCAO" na coluna de status e COMPRAR no sinal final ----
// 1.3.0: a media de 50 pregoes e complemento, nao bloqueio (decisao do usuario).
test('ITUB4: atrativo e abaixo da media de 50 = COMPRAR, com a media como complemento visivel', () => {
  const r = decide(position({ quote: quote({ price: 39.15 }), history: history({ sma50: 41.2 }) }))
  assert.equal(r.decision, DECISION.BUY)
  assert.equal(r.ruleId, 'R14-COMPRA')
  assert.match(r.headline, /Complemento: abaixo da media de 50 pregoes/)
  assert.match(r.headline, /nao bloqueia/)
  assert.equal(r.asset.attractiveness.level, 'alta')
  assert.equal(r.asset.timing.level, 'desfavoravel')
  assert.ok(r.contrary.some((c) => /media de 50/.test(c)), 'continua como fator contra')
})

test('analistas desatualizados (consulta falhou) nunca sustentam compra (R19)', () => {
  const r = decide(position({ analyst: { ...buyers(), stale: true, fetchedAt: '01/12 10:00' } }))
  assert.equal(r.ruleId, 'R19-ANALISTAS-DESATUALIZADOS')
  assert.equal(r.decision, DECISION.WAIT)
  assert.match(r.headline, /consultado em 01\/12 10:00/)
  assert.ok(r.data.missing.includes('consulta atual aos analistas'))
})

test('sem cobertura x falha: motivo diferente, nenhum vira recomendacao', () => {
  const none = decide(position({ analyst: { available: false, coverage: 'none' } }))
  const failed = decide(position({ analyst: { available: false, coverage: 'failed' } }))
  assert.equal(none.ruleId, 'R09-SEM-ANALISTAS')
  assert.equal(failed.ruleId, 'R09-SEM-ANALISTAS')
  assert.match(none.headline, /Sem cobertura de analistas/)
  assert.match(failed.headline, /Consulta aos analistas falhou/)
})

test('exigir consenso de compra: desligado, MANTER com potencial suficiente conta; VENDA nunca', () => {
  const holdAnalyst = buyers({ distribution: { hold: 8, buy: 2 } })
  const strict = resolveEngineConfig({})
  const loose = resolveEngineConfig({ requireBuy: false })
  assert.notEqual(evaluate(position({ analyst: holdAnalyst }), strict.config).decision, DECISION.BUY)
  assert.equal(evaluate(position({ analyst: holdAnalyst }), loose.config).decision, DECISION.BUY)
  assert.match(loose.paramsId, /-h$/)
  assert.notEqual(evaluate(position({ analyst: sellers() }), loose.config).decision, DECISION.BUY)
})

// --- TAEE11: antes "Baixa assimetria e sinal de saida mais forte" sem a regra --
test('TAEE11: consenso venda e alvo abaixo do preco = REDUZIR com os numeros da propria regra', () => {
  const r = decide(position({ quote: quote({ price: 38.67 }), analyst: sellers({ targetMean: 37.54 }) }))
  assert.equal(r.ruleId, 'R06-ANALISTAS-NEGATIVO')
  assert.equal(r.decision, DECISION.REDUCE)
  assert.match(r.headline, /consenso venda de 9 analistas/)
  assert.match(r.headline, /R\$ 37,54/)
  assert.ok(r.contrary.some((f) => /Analistas/.test(f)))
})

// --- WEGE3: antes "Consenso dos analistas diverge da decisao tatica" ----------
test('WEGE3: lucro alto e pouco potencial = REDUZIR por realizacao, com motivo explicito', () => {
  const r = decide(position({ quote: quote({ price: 49.29 }), analyst: buyers({ targetMean: 50.5 }), position: { quantity: 150, avgPrice: 38, pnlPct: 29.7, buyMorePrice: 33 }, history: history({ sma50: 47 }) }))
  assert.equal(r.ruleId, 'R08-REALIZACAO')
  assert.equal(r.decision, DECISION.REDUCE)
  assert.match(r.headline, /Pouco potencial restante/)
  assert.match(r.headline, /lucro de \+30%/)
  assert.doesNotMatch(r.headline, /diverge/)
})

// --- VALE3: trailing nao validado x compra -----------------------------------
test('VALE3: trailing nao validado que pode estar acionado = AGUARDAR (nunca COMPRAR)', () => {
  const r = decide(position({
    quote: quote({ price: 58.71 }), analyst: buyers({ targetMean: 84.4 }), history: history({ sma50: 60 }),
    position: { quantity: 120, avgPrice: 70, pnlPct: -16, buyMorePrice: 62, trailingPct: 8 },
    trailing: { reliable: false, status: 'suspect', storedHigh: 70, suggestedHigh: 82.74, reason: 'maxima igual ao preco medio' },
  }))
  assert.equal(r.ruleId, 'R04-TRAILING-NAO-VALIDADO')
  assert.equal(r.decision, DECISION.WAIT)
  assert.deepEqual(r.protections.unverified, ['trailing'])
  assert.equal(r.risk.level, 'alto')
})

test('trailing nao validado que nao dispara em nenhum cenario ainda bloqueia aumento de posicao', () => {
  const r = decide(position({
    quote: quote({ price: 90 }), analyst: buyers({ targetMean: 120 }), history: history({ sma50: 80 }),
    position: { quantity: 10, avgPrice: 70, pnlPct: 28, trailingPct: 8 },
    trailing: { reliable: false, status: 'unverified', storedHigh: 95, suggestedHigh: 92, reason: 'ativacao anterior ao historico' },
  }))
  assert.equal(r.ruleId, 'R10-COMPRA-BLOQ-PROTECAO')
  assert.equal(r.decision, DECISION.WAIT)
})

test('outras protecoes validas continuam funcionando com o trailing em revisao', () => {
  const r = decide(position({
    quote: quote({ price: 40 }), position: { quantity: 100, avgPrice: 60, pnlPct: -33, stopLossPct: 15, trailingPct: 8 },
    trailing: { reliable: false, status: 'unverified', storedHigh: 41, suggestedHigh: 41, reason: 'x' },
  }))
  assert.equal(r.ruleId, 'R02-PROTECAO-ACIONADA')
  assert.equal(r.decision, DECISION.SELL)
})

// --- Stop com cotacao atrasada / fechamento anterior --------------------------
test('stop atingido com cotacao atrasada valida = VENDER, identificado com atraso e pedindo confirmacao', () => {
  const r = decide(position({ position: { quantity: 300, avgPrice: 60, pnlPct: -32.5, buyMorePrice: 55, stopLossPct: 15 }, quote: quote({ price: 40.47 }) }))
  assert.equal(r.ruleId, 'R02-PROTECAO-ACIONADA')
  assert.equal(r.decision, DECISION.SELL)
  assert.match(r.headline, /atrasada \(~15 min\)/)
  assert.match(r.headline, /confirme o preco na corretora/)
})

test('stop em cotacao de tempo real = "confirmado em tempo real"', () => {
  const r = decide(position({ position: { avgPrice: 60, pnlPct: -32, stopLossPct: 15 }, quote: quote({ price: 40, status: 'live' }) }))
  assert.match(r.headline, /confirmado em tempo real/)
})

test('fechamento anterior com pregao aberto e stop atingido = AGUARDAR (nunca MANTER/COMPRAR)', () => {
  const r = decide(position({
    position: { quantity: 300, avgPrice: 60, pnlPct: -32, buyMorePrice: 55, stopLossPct: 15 },
    quote: quote({ price: 40.68, status: 'previous-close', label: 'Fechamento anterior', triggerValid: false }),
  }))
  assert.equal(r.ruleId, 'R03-PROTECAO-PENDENTE')
  assert.equal(r.decision, DECISION.WAIT)
  assert.match(r.headline, /fechamento anterior/)
  assert.deepEqual(r.protections.pending, ['stop'])
})

test('uma protecao valida de saida nunca e anulada por sinal de compra', () => {
  const r = decide(position({ quote: quote({ price: 41 }), analyst: buyers({ targetMean: 80 }), position: { avgPrice: 50, pnlPct: -18, stopLossPct: 10 } }))
  assert.equal(r.decision, DECISION.SELL)
  assert.equal(r.asset.attractiveness.level, 'alta')
})

// --- Concentracao ------------------------------------------------------------
test('concentracao parcial acima do teto = AGUARDAR, nao confirmada', () => {
  const r = decide(position({ concentration: conc({ weightPct: 32, kind: 'upper-bound', buyAllowed: false, reason: 'peso nao confirmado: ate 32% com 5 de 6 ativos cotados (teto 25%)' }) }))
  assert.equal(r.ruleId, 'R12-COMPRA-BLOQ-NAO-CONFIRMADA')
  assert.equal(r.decision, DECISION.WAIT)
  assert.ok(r.data.missing.some((m) => /peso exato/.test(m)))
})

test('ativo atrativo, mas inadequado a carteira (peso no teto) = MANTER sem aumentar', () => {
  const r = decide(position({ concentration: conc({ weightPct: 28, buyAllowed: false }) }))
  assert.equal(r.ruleId, 'R11-COMPRA-BLOQ-CONCENTRACAO')
  assert.equal(r.decision, DECISION.HOLD)
  assert.equal(r.asset.attractiveness.level, 'alta')
  assert.equal(r.position.fit.level, 'no-limite')
})

test('peso exato acima do limite de reducao = REDUZIR', () => {
  const r = decide(position({ analyst: buyers({ targetMean: 44 }), concentration: conc({ weightPct: 40, buyAllowed: false, rebalance: true }) }))
  assert.equal(r.ruleId, 'R07-CONCENTRACAO-EXCESSO')
})

// --- Ausencia de dados -------------------------------------------------------
test('sem dados de analistas = DADOS INSUFICIENTES, nunca MANTER ou avaliacao neutra', () => {
  const r = decide(position({ analyst: { available: false } }))
  assert.equal(r.ruleId, 'R09-SEM-ANALISTAS')
  assert.equal(r.decision, DECISION.NO_DATA)
  assert.equal(r.asset.attractiveness.level, 'indeterminada')
  assert.notEqual(r.risk.level, 'baixo')
  assert.ok(r.data.missing.includes('dados de analistas'))
})

test('cobertura abaixo de 3 analistas nao conta como atratividade', () => {
  const r = decide(position({ analyst: buyers({ analystsCount: 2, distribution: { buy: 2 } }) }))
  assert.equal(r.decision, DECISION.NO_DATA)
  assert.match(r.headline, /Cobertura insuficiente/)
})

test('sem cotacao valida = DADOS INSUFICIENTES (R01)', () => {
  const r = decide(position({ quote: { price: NaN, status: 'unavailable', label: 'Indisponivel', analysisValid: false, triggerValid: false } }))
  assert.equal(r.ruleId, 'R01-SEM-PRECO')
})

test('historico indisponivel: tendencia e complementar; a falta aparece nos dados (parcial)', () => {
  const r = decide(position({ history: { usable: false, reason: 'sem historico' } }))
  assert.equal(r.ruleId, 'R14-COMPRA')
  assert.equal(r.data.level, 'parcial')
  assert.ok(r.data.missing.some((m) => /historico de precos/.test(m)))
})

// --- Regressoes F0 -----------------------------------------------------------
test('preco na faixa de recompra, abaixo do preco medio e RSI baixo NAO geram compra', () => {
  const r = decide(position({
    quote: quote({ price: 30 }), analyst: buyers({ targetMean: 32, distribution: { hold: 8, buy: 2 } }),
    history: history({ sma50: 33, rsi: 22 }), position: { quantity: 100, avgPrice: 40, pnlPct: -25, buyMorePrice: 31 },
  }))
  assert.notEqual(r.decision, DECISION.BUY)
  assert.ok(r.favorable.some((f) => /faixa de recompra/.test(f) && /nao motivo de compra/.test(f)))
  assert.ok(r.contrary.some((f) => /RSI baixo nao e sinal de compra/.test(f)))
})

test('RSI esticado bloqueia entrada mesmo com atratividade alta', () => {
  const r = decide(position({ history: history({ rsi: 78 }) }))
  assert.equal(r.ruleId, 'R13-COMPRA-AGUARDA-MOMENTO')
})

// --- Fora da carteira (watchlist, radar, Top 10) ------------------------------
test('fora da carteira: nunca VENDER/REDUZIR/MANTER; analistas negativos = evitar entrada', () => {
  const r = decide({ ticker: 'X', context: 'watch', quote: quote(), history: history(), analyst: sellers() })
  assert.equal(r.ruleId, 'R17-EVITAR-ENTRADA')
  assert.equal(r.decision, DECISION.WAIT)
  assert.equal(r.position, null)
  const ok = decide({ ticker: 'Y', context: 'watch', quote: quote(), history: history(), analyst: buyers() })
  assert.equal(ok.decision, DECISION.BUY)
  const neutral = decide({ ticker: 'Z', context: 'watch', quote: quote(), history: history(), analyst: buyers({ targetMean: 42 }) })
  assert.equal(neutral.ruleId, 'R16-SEM-OPORTUNIDADE')
})

test('avaliacao geral do ativo e independente da posicao do usuario', () => {
  const asWatch = decide({ ticker: 'A', context: 'watch', quote: quote(), history: history(), analyst: buyers() })
  const asPosition = decide(position({ concentration: conc({ weightPct: 28, buyAllowed: false }) }))
  assert.deepEqual(asWatch.asset, asPosition.asset)
  assert.notEqual(asWatch.decision, asPosition.decision)
})

test('deterministico: mesma entrada, mesma saida (consistencia entre telas e dispositivos)', () => {
  assert.deepEqual(decide(position()), decide(position()))
})

test('nenhum texto apresenta probabilidade ou confianca percentual', () => {
  const r = decide(position())
  const text = JSON.stringify(r)
  assert.doesNotMatch(text, /probabil|confian|chance/i)
})

test('relevancia: protecao acionada vem antes de compra, que vem antes de manter', () => {
  const sell = decide(position({ position: { avgPrice: 60, stopLossPct: 10 } }))
  const buy = decide(position())
  const hold = decide(position({ analyst: buyers({ targetMean: 43 }) }))
  assert.ok(relevance(sell) < relevance(buy))
  assert.ok(relevance(buy) < relevance(hold))
})

test('toda regra documentada tem decisao valida', () => {
  for (const [id, rule] of Object.entries(RULES)) assert.ok(Object.values(DECISION).includes(rule.decision), id)
})

// --- F1.1: revisao das regras ---------------------------------------------------
test('R03: alvo de venda confirma A PARTIR do alvo (direcao oposta ao stop)', () => {
  const prev = { status: 'previous-close', label: 'Fechamento anterior', analysisValid: true, triggerValid: false }
  const alvo = decide(position({ quote: quote({ price: 52, ...prev }), position: { quantity: 100, avgPrice: 35, pnlPct: 48, sellTarget: 50 } }))
  assert.equal(alvo.ruleId, 'R03-PROTECAO-PENDENTE')
  assert.match(alvo.headline, /R\$ 52,00 >= alvo R\$ 50,00/)
  assert.ok(alvo.conditions.some((c) => /a partir de R\$ 50,00 -> VENDER/.test(c)))
  assert.ok(!alvo.conditions.some((c) => /abaixo de R\$ 50,00 -> VENDER/.test(c)))
  const stop = decide(position({ quote: quote({ price: 30, ...prev }), position: { quantity: 100, avgPrice: 35, pnlPct: -14, stopLossPct: 10 } }))
  assert.ok(stop.conditions.some((c) => /abaixo de R\$ 31,50 -> VENDER/.test(c)))
})

test('R01 nao esconde protecao: ultimo preco conhecido (desatualizado) abaixo do stop = AGUARDAR', () => {
  const r = decide(position({ quote: { price: 30, status: 'stale', label: 'Desatualizada', analysisValid: false, triggerValid: false }, position: { quantity: 100, avgPrice: 35, pnlPct: -14, stopLossPct: 10 } }))
  assert.equal(r.ruleId, 'R03-PROTECAO-PENDENTE')
  assert.equal(r.decision, DECISION.WAIT)
  assert.match(r.headline, /ultima cotacao conhecida/)
})

test('R01 nao esconde protecao: sem preco agora, protecao identificada na avaliacao anterior continua visivel', () => {
  const r = decide(position({ quote: { price: NaN, status: 'unavailable', label: 'Indisponivel', analysisValid: false, triggerValid: false }, previous: { protections: ['stop'], at: '08/12/2026 11:55' } }))
  assert.equal(r.ruleId, 'R03-PROTECAO-PENDENTE')
  assert.match(r.headline, /Stop loss identificado na avaliacao anterior \(08\/12\/2026 11:55\)/)
  const none = decide(position({ quote: { price: NaN, status: 'unavailable', label: 'Indisponivel', analysisValid: false, triggerValid: false } }))
  assert.equal(none.ruleId, 'R01-SEM-PRECO')
  assert.match(none.headline, /Nova tentativa automatica/)
})

test('R05/R06 exigem sinais convergentes: sinal negativo isolado nao gera ordem de saida', () => {
  // Consenso compra, mas preco ja acima do alvo medio: pouco potencial, nao "analistas negativos".
  const priceAbove = decide(position({ analyst: buyers({ targetMean: 39 }), position: { quantity: 100, avgPrice: 38, pnlPct: 5 } }))
  assert.notEqual(priceAbove.decision, DECISION.REDUCE)
  assert.notEqual(priceAbove.decision, DECISION.SELL)
  assert.ok(priceAbove.contrary.some((f) => /Sinal isolado/.test(f)))
  // Consenso venda, mas alvo ainda acima do preco.
  const divergent = decide(position({ analyst: sellers({ targetMean: 44 }) }))
  assert.equal(divergent.decision, DECISION.HOLD)
  assert.ok(divergent.contrary.some((f) => /Sinal isolado/.test(f)))
  // Alvo muito abaixo (-20%) com consenso manter: risco alto visivel, sem VENDER.
  const deep = decide(position({ analyst: buyers({ targetMean: 32, distribution: { strongBuy: 0, buy: 2, hold: 8, sell: 0, strongSell: 0 } }) }))
  assert.notEqual(deep.decision, DECISION.SELL)
  assert.equal(deep.risk.level, 'alto')
  // Convergentes: consenso venda e alvo -20% = VENDER.
  const both = decide(position({ analyst: sellers({ targetMean: 32 }) }))
  assert.equal(both.ruleId, 'R05-ANALISTAS-SAIDA')
})

test('R08: lucro acumulado sozinho nunca dispara realizacao', () => {
  const r = decide(position({ position: { quantity: 100, avgPrice: 20, pnlPct: 100 } }))
  assert.notEqual(r.ruleId, 'R08-REALIZACAO')
  assert.notEqual(r.decision, DECISION.REDUCE)
})

test('R13: so RSI esticado segura a compra; horizontes separados', () => {
  const r = decide(position({ history: history({ rsi: 78 }) }))
  assert.match(r.headline, /nao a avaliacao de 12 meses/)
  assert.match(r.headline, /aguardar para aumentar a posicao/)
  assert.equal(r.asset.attractiveness.level, 'alta')
  assert.match(r.asset.attractiveness.horizon, /12 meses/)
  assert.match(r.asset.timing.horizon, /Curto prazo/)
})

test('parametros do usuario: limites seguros, id dos parametros e nunca anulam protecao', () => {
  const def = resolveEngineConfig({})
  assert.equal(def.isDefault, true)
  assert.equal(def.paramsId, `${ENGINE_VERSION}:a15-m3`)
  // Limites iguais aos do formulario original (minimo 1 analista, potencial >= 5%).
  const wild = resolveEngineConfig({ minAnalysts: 0, attractiveUpsidePct: 1 })
  assert.equal(wild.config.minAnalysts, 1)
  assert.equal(wild.config.attractiveUpsidePct, 5)
  const strict = resolveEngineConfig({ minAnalysts: 50, attractiveUpsidePct: 90 })
  assert.equal(strict.config.minAnalysts, 20)
  assert.equal(strict.config.attractiveUpsidePct, 50)
  const original = resolveEngineConfig({ minAnalysts: 5, attractiveUpsidePct: 25 })
  assert.equal(original.paramsId, `${ENGINE_VERSION}:a25-m5`)
  // Configuracao mais permissiva possivel continua perdendo para o stop acionado.
  const r = evaluate(position({ quote: quote({ price: 30 }), position: { quantity: 100, avgPrice: 35, pnlPct: -14, stopLossPct: 10 } }), wild.config, wild.paramsId)
  assert.equal(r.ruleId, 'R02-PROTECAO-ACIONADA')
  assert.equal(r.paramsId, wild.paramsId)
})
