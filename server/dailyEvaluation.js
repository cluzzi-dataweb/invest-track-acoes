// Avaliacao diaria automatica (app fechado). Roda no servidor apos o fechamento da B3:
// le carteira e watchlist de cada conta (somente leitura), busca os dados de mercado UMA vez
// por ativo (compartilhados entre contas), decide com o mesmo modulo do app
// (lib/evaluation.js -> lib/engine.js) e grava no historico de decisoes, sem duplicar
// (ids deterministicos + ignore-duplicates no banco).
//
// Execucoes: a primeira grava so ativos com fechamento confirmado; a final (final=true)
// grava todos, inclusive DADOS INSUFICIENTES. Rodar de novo e seguro (idempotente).
// Orcamento de tempo: para entre contas e marca "parcial"; a proxima execucao continua.
// Pronto para a F2: dados extras por ativo entram em loadMarket sem mudar o fluxo.

import { sessionInfo, SESSION_STATE } from '../lib/b3Calendar.js'
import { recordDecisions, lastProtectionByTicker, priceBasisFor, PRICE_BASIS } from '../lib/decisionHistory.js'
import { positionRow, evaluatePositions, evaluateWatch, marketSnapshot, engineParamsFor, dateFormatter, normalizeTicker } from '../lib/evaluation.js'
import { consensusRows } from './marketDataStore.js'

export const DAILY_EVAL_STATUS_KEY = 'system:daily-eval'
// Medido em Postgres (tabela + indices), ver supabase/ROLLOUT-decision-history.md.
export const BYTES_PER_HISTORY_ROW = 1116
const MAX_ERRORS = 10
const HISTORY_PAGES = 5

function tickersOf(data) {
  const out = new Set()
  for (const a of Array.isArray(data?.portfolio) ? data.portfolio : []) if (a?.ticker) out.add(normalizeTicker(a.ticker))
  for (const w of Array.isArray(data?.watchlist) ? data.watchlist : []) if (w?.ticker) out.add(normalizeTicker(w.ticker))
  out.delete('')
  return out
}

async function recentHistory(store, userId) {
  let entries = []
  let before = null
  for (let page = 0; page < HISTORY_PAGES; page += 1) {
    const res = await store.list(userId, { limit: 1000, ...(before ? { before } : {}) })
    entries = entries.concat(res.entries || [])
    before = res.nextBefore
    if (!before) break
  }
  return entries
}

// Avaliacoes de uma conta, no mesmo formato que o app grava (recordDecisionHistory).
export function evaluateAccount(data, market, nowMs) {
  const fmt = dateFormatter('America/Sao_Paulo')
  const settings = data?.settings && typeof data.settings === 'object' ? data.settings : {}
  const params = engineParamsFor(settings)
  const portfolio = (Array.isArray(data?.portfolio) ? data.portfolio : []).filter((a) => a?.ticker)
  const rows = portfolio.map((asset) => {
    const m = market.get(normalizeTicker(asset.ticker)) || {}
    return positionRow({ asset, quote: m.quote, history: m.history, splits: m.splits, analyst: m.analyst }, nowMs)
  })
  return { rows, params, settings, fmt, portfolio }
}

export function buildEvaluations(data, market, nowMs, history) {
  const { rows, params, settings, fmt } = evaluateAccount(data, market, nowMs)
  const protections = lastProtectionByTicker(history)
  const evaluated = evaluatePositions(rows, {
    settings,
    trailingHighs: data?.trailingHighs || {},
    trailingMeta: data?.trailingMeta || {},
    previousProtection: (t) => (protections[t] ? { protections: protections[t].protections, at: fmt(protections[t].at) } : null),
    fmt,
    params,
  })
  const extraFor = (quoteState, quote, pnlPct) => ({
    price: quoteState?.price,
    quoteStatus: quoteState?.status,
    quoteTime: quote?.quoteTime && quoteState?.status !== 'previous-close' ? quote.quoteTime : null,
    pnlPct,
  })
  const out = evaluated.map((row) => ({ ticker: row.ticker, context: row.decision.context, result: row.decision, extra: extraFor(row.quoteState, row.quote, row.pnlPct) }))
  const seen = new Set(out.map((e) => e.ticker))
  for (const item of Array.isArray(data?.watchlist) ? data.watchlist : []) {
    const ticker = normalizeTicker(item?.ticker)
    if (!ticker || seen.has(ticker)) continue
    seen.add(ticker)
    const m = market.get(ticker) || {}
    const snap = marketSnapshot({ quote: m.quote, history: m.history, splits: m.splits }, nowMs)
    const result = evaluateWatch({ ticker, quoteState: snap.quoteState, quote: m.quote || null, market: snap, analyst: m.analyst || { available: false } }, { fmt, params })
    out.push({ ticker, context: result.context, result, extra: extraFor(snap.quoteState, m.quote, undefined) })
  }
  return { evaluations: out, paramsId: params.paramsId || null }
}

export function createDailyEvaluation({ listAccounts, loadMarket, store, readStatus, writeStatus, consensus = null, enabled = () => true, now = () => Date.now(), budgetMs = 45000, log = () => {} }) {
  return async function runDailyEvaluation({ final = false } = {}) {
    const startedMs = now()
    const nowIso = new Date(startedMs).toISOString()
    const previous = (await readStatus().catch(() => null)) || {}
    const status = {
      ...previous,
      lastRunAt: nowIso,
      lastRunFinal: final,
      lastStatus: 'ok',
      sessionKey: null,
      accounts: 0,
      tickers: 0,
      recorded: 0,
      changes: 0,
      deferred: 0,
      errors: [],
    }
    const save = async () => {
      try { await writeStatus(status) } catch (error) { log(error) }
      return status
    }

    if (!enabled()) {
      status.lastStatus = 'desligado'
      return save()
    }
    const info = sessionInfo(startedMs)
    if (info.state !== SESSION_STATE.AFTER_CLOSE) {
      // Sem pregao encerrado hoje (fim de semana, feriado, antes do fechamento): nada a gravar.
      status.lastStatus = info.state === SESSION_STATE.NO_SESSION ? 'sem-pregao' : 'antes-do-fechamento'
      status.sessionKey = info.dateKey
      return save()
    }
    status.sessionKey = info.dateKey

    try {
      const accounts = await listAccounts()
      const tickers = new Set()
      for (const acc of accounts) for (const t of tickersOf(acc.data)) tickers.add(t)
      status.accounts = accounts.length
      status.tickers = tickers.size
      const market = await loadMarket([...tickers])
      // F2A: retrato do consenso do pregao (mesmos dados ja baixados; so na execucao final).
      if (final && consensus) {
        try {
          status.consensusRecorded = await consensus.insertConsensus(consensusRows(market, info.dateKey, nowIso))
          status.consensusError = null
        } catch (error) {
          status.consensusError = String(error?.message || error).slice(0, 160)
          log(error)
        }
      }

      for (const acc of accounts) {
        if (now() - startedMs > budgetMs) {
          status.lastStatus = 'parcial'
          status.errors.push('tempo esgotado: proxima execucao continua')
          break
        }
        try {
          const history = await recentHistory(store, acc.userId)
          const { evaluations, paramsId } = buildEvaluations(acc.data, market, startedMs, history)
          // Execucao inicial: so fechamento confirmado; o resto fica para a final.
          const ready = final ? evaluations : evaluations.filter((e) => priceBasisFor(e.extra.quoteStatus) === PRICE_BASIS.CLOSE)
          status.deferred += evaluations.length - ready.length
          const { added } = recordDecisions(history, ready, { nowIso, sessionKey: info.dateKey, paramsId })
          for (let i = 0; i < added.length; i += 200) await store.insert(acc.userId, added.slice(i, i + 200))
          status.recorded += added.length
          status.changes += added.filter((e) => e.kind === 'change').length
        } catch (error) {
          status.lastStatus = 'parcial'
          if (status.errors.length < MAX_ERRORS) status.errors.push(`conta ${String(acc.userId).slice(0, 8)}: ${String(error?.message || error).slice(0, 160)}`)
          log(error)
        }
      }
    } catch (error) {
      status.lastStatus = 'erro'
      status.errors.push(String(error?.message || error).slice(0, 200))
      log(error)
    }

    if (status.lastStatus === 'ok') {
      status.lastSuccessAt = nowIso
      status.lastSuccessSession = info.dateKey
      status.lastSuccessFinal = final
    }
    // Crescimento do historico (todas as contas): contagem + estimativa em MB.
    if (typeof store.count === 'function') {
      try {
        const rows = await store.count()
        if (Number.isFinite(rows)) {
          status.historyRows = rows
          status.historyEstimatedMb = Math.round((rows * BYTES_PER_HISTORY_ROW) / 1e5) / 10
        }
      } catch (error) { log(error) }
    }
    status.durationMs = now() - startedMs
    return save()
  }
}
