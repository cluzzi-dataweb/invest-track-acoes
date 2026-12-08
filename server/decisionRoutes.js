// Rotas do historico de decisoes, iguais no backend local (Express) e na Vercel.
// Independente de framework: recebe { method, userId, query, body } e devolve { status, body }.
//
// Seguranca:
// - userId vem SOMENTE do token verificado pelo backend (parametro userId); qualquer
//   user_id no corpo ou na query e ignorado.
// - Desligado por padrao (DECISION_HISTORY_ENABLED=1 + segredo de token proprio).
// - Erros do banco nao vazam detalhes: o cliente recebe 503 com retry e mantem os
//   registros pendentes no aparelho para reenviar (insercao idempotente).

import { DECISION_HISTORY_LIMITS } from './decisionHistoryStore.js'

export function createDecisionRoutes({ store, isEnabled, log = () => {} }) {
  return async function handleDecisions({ method, userId, query = {}, body }) {
    if (!userId) return { status: 401, body: { error: 'Nao autenticado.' } }
    if (!isEnabled() || !store.configured()) {
      return { status: 503, body: { error: 'Historico de decisoes na nuvem desativado.', enabled: false } }
    }
    try {
      if (method === 'GET') {
        const page = await store.list(userId, { since: query.since, before: query.before, limit: query.limit })
        return { status: 200, body: page }
      }
      if (method === 'POST') {
        const entries = body?.entries
        if (!Array.isArray(entries)) return { status: 400, body: { error: 'Envie { entries: [...] }.' } }
        if (entries.length > DECISION_HISTORY_LIMITS.maxEntriesPerRequest) {
          return { status: 413, body: { error: `Maximo de ${DECISION_HISTORY_LIMITS.maxEntriesPerRequest} registros por envio.`, max: DECISION_HISTORY_LIMITS.maxEntriesPerRequest } }
        }
        const result = await store.insert(userId, entries)
        const accepted = new Set(result.accepted)
        // Registros invalidos sao recusados de vez (nao adianta reenviar).
        const rejected = entries.map((e) => e?.id).filter((id) => id && !accepted.has(id))
        // inserted = linhas novas no banco; duplicates = ja existiam (aceitas por idempotencia).
        return { status: 201, body: { accepted: result.accepted, rejected, inserted: result.inserted ?? null, duplicates: result.duplicates ?? null } }
      }
      return { status: 405, body: { error: 'Metodo nao suportado nesta API.' } }
    } catch (error) {
      log('decision-history', error?.message || error)
      return { status: 503, body: { error: 'Historico na nuvem indisponivel agora; os registros continuam no aparelho e serao reenviados.', retry: true } }
    }
  }
}
