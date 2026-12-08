// Avaliacao diaria automatica (app fechado). Roda no servidor apos o fechamento da B3:
// le carteira e watchlist de cada conta (somente leitura), busca os dados de mercado UMA vez
// por ativo (compartilhados entre contas), decide com o mesmo modulo do app
// (lib/evaluation.js -> lib/engine.js) e grava no historico de decisoes, sem duplicar
// (ids deterministicos + ignore-duplicates no banco).
//
// Execucoes (Vercel Cron, dias uteis, BRT): 18:30 grava so ativos com fechamento confirmado;
// 20:30 (final) grava todos, inclusive DADOS INSUFICIENTES; 22:30 (final) so recupera o que
// faltou. Rodar de novo e seguro (idempotente).
// Progresso por pregao: conta concluida nao e refeita; contas pendentes vao primeiro e so
// os ativos delas sao baixados. Orcamento de tempo esgotado = "parcial"; a proxima continua.
// Contas de teste (dominios reservados) ficam de fora (server/accountFilter.js).

import { createHash } from 'node:crypto'
import { sessionInfo, SESSION_STATE, lastCompletedSession, tradingDaysBetween } from '../lib/b3Calendar.js'
import { recordDecisions, lastProtectionByTicker, priceBasisFor, PRICE_BASIS } from '../lib/decisionHistory.js'
import { positionRow, evaluatePositions, evaluateWatch, marketSnapshot, engineParamsFor, dateFormatter, normalizeTicker } from '../lib/evaluation.js'
import { consensusRows } from './marketDataStore.js'

// Retrato do consenso do pregao (F2A). Nunca sobrescreve (chave ticker+pregao, ignore-duplicates)
// e nunca usa dado coletado em outro dia. O que faltou na primeira coleta e buscado de novo,
// direto na fonte, nas execucoes finais (20:30 e 22:30) enquanto houver tempo.
// Folga reservada depois da recuperacao: gravar o consenso e o status antes do limite da Vercel.
export const CONSENSUS_RESERVE_MS = 6000
// Teto da recuperacao numa execucao (o resto fica para a proxima rodada).
export const CONSENSUS_RECOVERY_MAX_MS = 15000

async function recordConsensus({ consensus, market, accounts, progress, status, info, final, timeLeft, now, log }) {
  const recorded = new Set(progress.consensusDone || [])
  const noCoverage = new Set(progress.consensusNoCoverage || [])
  for (const [t, e] of market) if (e?.analystNoCoverage) noCoverage.add(t)
  let rows = consensusRows(market, info.dateKey).filter((r) => !recorded.has(r.ticker))
  const wanted = new Set()
  for (const acc of accounts) for (const t of tickersOf(acc.data)) wanted.add(t)
  let missing = [...wanted].filter((t) => !recorded.has(t) && !noCoverage.has(t) && !rows.some((r) => r.ticker === t))
  const recoveryMs = Math.min(timeLeft() - CONSENSUS_RESERVE_MS, CONSENSUS_RECOVERY_MAX_MS)
  if (final && missing.length && typeof consensus.loadAnalysts === 'function' && recoveryMs >= 2000) {
    try {
      // Prazo efetivo: o que nao responder a tempo fica pendente para a proxima rodada.
      const fresh = await consensus.loadAnalysts(missing, { timeoutMs: recoveryMs })
      for (const [t, e] of fresh) if (e?.analystNoCoverage) noCoverage.add(t)
      const more = consensusRows(fresh, info.dateKey)
      rows = rows.concat(more)
      status.consensusRetried = missing.length
    } catch (error) { log(error) }
    missing = [...wanted].filter((t) => !recorded.has(t) && !noCoverage.has(t) && !rows.some((r) => r.ticker === t))
  }
  try {
    const deadlineMs = now() + Math.max(2000, timeLeft() - 2000)
    const r = rows.length ? await consensus.insertConsensus(rows, { deadlineMs }) : { sent: 0, failed: [] }
    const failed = new Set(r?.failed || [])
    for (const row of rows) if (!failed.has(row.ticker)) recorded.add(row.ticker)
    status.consensusRecorded = r?.sent ?? rows.length
    status.consensusError = failed.size ? `recusados: ${[...failed].slice(0, 10).join(', ')}` : null
  } catch (error) {
    status.consensusError = String(error?.message || error).slice(0, 160)
    log(error)
  }
  status.consensusMissing = missing.length
  progress.consensusDone = [...recorded]
  progress.consensusNoCoverage = [...noCoverage]
}
import { isTestAccountEmail } from './accountFilter.js'

export const DAILY_EVAL_STATUS_KEY = 'system:daily-eval'
// Medido em Postgres (tabela + indices), ver supabase/ROLLOUT-decision-history.md.
export const BYTES_PER_HISTORY_ROW = 1116
// Janela de historico lida por conta: o bastante para a ultima decisao de cada ativo
// (toda execucao final grava uma avaliacao periodica por ativo) sem crescer com os anos.
export const HISTORY_WINDOW_DAYS = 120
// Sessao "devida": a final (20:30) e a recuperacao (22:30) ja deveriam ter rodado.
const DUE_AFTER_CLOSE_MS = 5 * 3600000
const MAX_ERRORS = 10
const HISTORY_PAGES = 5

const accountKey = (userId) => createHash('sha256').update(String(userId)).digest('hex').slice(0, 12)

function tickersOf(data) {
  const out = new Set()
  for (const a of Array.isArray(data?.portfolio) ? data.portfolio : []) if (a?.ticker) out.add(normalizeTicker(a.ticker))
  for (const w of Array.isArray(data?.watchlist) ? data.watchlist : []) if (w?.ticker) out.add(normalizeTicker(w.ticker))
  out.delete('')
  return out
}

// Ultimos HISTORY_WINDOW_DAYS dias. Ativo sem "mudanca" na janela herda a decisao vigente
// da avaliacao periodica mais recente (marcador so em memoria, nunca gravado), para nao
// registrar uma mudanca que nao houve.
export async function recentHistory(store, userId, nowMs) {
  const since = new Date(nowMs - HISTORY_WINDOW_DAYS * 86400000).toISOString()
  let entries = []
  let before = null
  for (let page = 0; page < HISTORY_PAGES; page += 1) {
    const res = await store.list(userId, { since, limit: 1000, ...(before ? { before } : {}) })
    entries = entries.concat(res.entries || [])
    before = res.nextBefore
    if (!before) break
  }
  const hasChange = new Set(entries.filter((e) => (e.kind || 'change') === 'change').map((e) => e.ticker))
  const latestPeriodic = new Map()
  for (const e of entries) {
    if (e.kind !== 'periodic' || hasChange.has(e.ticker)) continue
    const cur = latestPeriodic.get(e.ticker)
    if (!cur || String(e.at) > String(cur.at)) latestPeriodic.set(e.ticker, e)
  }
  for (const e of latestPeriodic.values()) {
    entries.push({ ...e, id: `vigente:${e.id}`, kind: 'change', eventKey: null })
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
    registry: (t) => market.get(t)?.registry || null,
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
    const result = evaluateWatch({ ticker, quoteState: snap.quoteState, quote: m.quote || null, market: snap, analyst: m.analyst || { available: false } }, { fmt, params, registry: (t) => market.get(t)?.registry || null })
    out.push({ ticker, context: result.context, result, extra: extraFor(snap.quoteState, m.quote, undefined) })
  }
  return { evaluations: out, paramsId: params.paramsId || null }
}

// Situacao da rotina para monitoramento (health e app): ok | pendente | atrasado | sem-registros | desligado.
export function dailyEvalHealth(status, nowMs) {
  if (!status) return { state: 'desconhecido', missedSessions: null, dueSession: null }
  if (status.lastStatus === 'desligado') return { state: 'desligado', missedSessions: null, dueSession: null }
  const due = lastCompletedSession(nowMs - DUE_AFTER_CLOSE_MS)?.dateKey || null
  const done = status.lastFinalSession || null
  if (due && (!done || done < due)) {
    return { state: 'atrasado', missedSessions: done ? tradingDaysBetween(done, due) : null, dueSession: due }
  }
  if (done && status.lastFinalAccounts > 0 && status.lastFinalTickers > 0 && status.lastFinalSessionRecorded === 0) {
    return { state: 'sem-registros', missedSessions: 0, dueSession: due }
  }
  return { state: 'ok', missedSessions: 0, dueSession: due }
}

export function createDailyEvaluation({
  listAccounts, loadMarket, store, readStatus, writeStatus, consensus = null,
  enabled = () => true, now = () => Date.now(), budgetMs = 45000, log = () => {},
  isExcluded = (acc) => !acc.email || isTestAccountEmail(acc.email),
}) {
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
      accountsSkipped: 0,
      accountsProcessed: 0,
      accountsRemaining: 0,
      tickers: 0,
      recorded: 0,
      duplicates: 0,
      changes: 0,
      deferred: 0,
      errors: [],
      consensusRecorded: undefined,
      consensusError: undefined,
      consensusMissing: undefined,
      consensusRetried: undefined,
    }
    const save = async () => {
      status.durationMs = now() - startedMs
      status.budgetUsedPct = Math.round((status.durationMs / budgetMs) * 100)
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
    const progress = previous.progress?.sessionKey === info.dateKey
      ? { ...previous.progress, initialDone: [...(previous.progress.initialDone || [])], finalDone: [...(previous.progress.finalDone || [])] }
      : { sessionKey: info.dateKey, initialDone: [], finalDone: [], recorded: 0 }
    const done = new Set(final ? progress.finalDone : [...progress.initialDone, ...progress.finalDone])
    let accounts = []
    let market = new Map()

    try {
      const all = await listAccounts()
      accounts = all.filter((a) => !isExcluded(a))
      status.accountsSkipped = all.length - accounts.length
      status.accounts = accounts.length
      // Pendentes primeiro (as ja concluidas neste pregao nao sao refeitas).
      const pending = accounts.filter((a) => !done.has(accountKey(a.userId)))
      status.accountsRemaining = pending.length
      const tickers = new Set()
      for (const acc of pending) for (const t of tickersOf(acc.data)) tickers.add(t)
      status.tickers = tickers.size
      market = pending.length ? await loadMarket([...tickers]) : new Map()

      for (const acc of pending) {
        if (now() - startedMs > budgetMs) {
          status.lastStatus = 'parcial'
          status.errors.push('tempo esgotado: proxima execucao continua')
          break
        }
        try {
          const history = await recentHistory(store, acc.userId, startedMs)
          const { evaluations, paramsId } = buildEvaluations(acc.data, market, startedMs, history)
          // Execucao inicial: so fechamento confirmado; o resto fica para a final.
          const ready = final ? evaluations : evaluations.filter((e) => priceBasisFor(e.extra.quoteStatus) === PRICE_BASIS.CLOSE)
          const deferred = evaluations.length - ready.length
          status.deferred += deferred
          const { added } = recordDecisions(history, ready, { nowIso, sessionKey: info.dateKey, paramsId })
          for (let i = 0; i < added.length; i += 200) {
            const r = await store.insert(acc.userId, added.slice(i, i + 200))
            const ins = Number.isFinite(r?.inserted) ? r.inserted : added.slice(i, i + 200).length
            status.recorded += ins
            status.duplicates += Number.isFinite(r?.duplicates) ? r.duplicates : 0
          }
          status.changes += added.filter((e) => e.kind === 'change').length
          const key = accountKey(acc.userId)
          if (final) progress.finalDone.push(key)
          else {
            progress.initialDone.push(key)
            if (deferred === 0) progress.finalDone.push(key) // nada ficou para a final
          }
          status.accountsProcessed += 1
          status.accountsRemaining -= 1
        } catch (error) {
          status.lastStatus = 'parcial'
          if (status.errors.length < MAX_ERRORS) status.errors.push(`conta ${accountKey(acc.userId).slice(0, 8)}: ${String(error?.message || error).slice(0, 160)}`)
          log(error)
        }
      }
    } catch (error) {
      status.lastStatus = 'erro'
      status.errors.push(String(error?.message || error).slice(0, 200))
      log(error)
    }

    progress.recorded = (progress.recorded || 0) + status.recorded
    progress.tickers = Math.max(progress.tickers || 0, status.tickers)
    status.progress = progress
    status.sessionRecorded = progress.recorded
    // Consenso depois das decisoes (prioridade): usa o que ja foi baixado; recupera faltas.
    // O progresso das contas e salvo ANTES, para um corte por tempo nunca perder o que foi feito.
    if (consensus && status.lastStatus !== 'erro') {
      await save()
      await recordConsensus({ consensus, market, accounts, progress, status, info, final, timeLeft: () => budgetMs - (now() - startedMs), now, log })
    }
    if (status.lastStatus === 'ok') {
      status.lastSuccessAt = nowIso
      status.lastSuccessSession = info.dateKey
      status.lastSuccessFinal = final
      if (final) {
        status.lastFinalSession = info.dateKey
        status.lastFinalAccounts = status.accounts
        status.lastFinalTickers = progress.tickers
        status.lastFinalSessionRecorded = progress.recorded
      }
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
    status.health = dailyEvalHealth(status, startedMs)
    return save()
  }
}
