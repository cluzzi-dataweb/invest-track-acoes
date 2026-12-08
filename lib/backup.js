// Pure, dependency-free backup helpers. Used by Node tests and the browser
// (window.Backup). No filesystem/DOM access here.

const APP_ID = 'invest-track'
const SUPPORTED_VERSIONS = [1]
const CURRENT_VERSION = 1

export function buildBackup(payload, exportedAtISO) {
  return {
    app: APP_ID,
    version: CURRENT_VERSION,
    exportedAt: exportedAtISO,
    data: payload && typeof payload === 'object' ? payload : {},
  }
}

export function parseBackup(text) {
  const raw = String(text ?? '').trim()
  if (!raw) {
    return { ok: false, error: 'Arquivo vazio.' }
  }

  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'Arquivo nao e um JSON valido.' }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Conteudo do backup invalido.' }
  }

  // Enveloped backup.
  if (parsed.app !== undefined || parsed.version !== undefined || parsed.data !== undefined) {
    if (parsed.app !== APP_ID) {
      return { ok: false, error: 'Este arquivo nao e um backup do invest-track.' }
    }
    if (!SUPPORTED_VERSIONS.includes(Number(parsed.version))) {
      return { ok: false, error: `Versao de backup nao suportada (${parsed.version}).` }
    }
    if (!parsed.data || typeof parsed.data !== 'object') {
      return { ok: false, error: 'Backup sem dados.' }
    }
    return { ok: true, data: parsed.data }
  }

  // Tolerance: a raw payload that at least looks like app data.
  if (Array.isArray(parsed.portfolio)) {
    return { ok: true, data: parsed }
  }

  return { ok: false, error: 'Arquivo nao reconhecido como backup.' }
}

export function isPayloadEmpty(payload) {
  const p = payload && typeof payload === 'object' ? payload : {}
  const len = (v) => (Array.isArray(v) ? v.length : 0)
  return (
    len(p.portfolio) === 0 &&
    len(p.salesHistory) === 0 &&
    len(p.watchlist) === 0 &&
    len(p.alerts) === 0
  )
}

// --- Dados locais por conta ------------------------------------------------
// O navegador guarda a carteira de UMA conta por vez ("dono": "u:<id>").
// Ao entrar outra conta, os dados do dono anterior saem da area de trabalho para uma
// copia so dele (nunca exportada nem enviada pela outra conta).
// "keep" = mesma conta; "adopt" = dados anonimos/de antes desta versao passam a ser da
// conta que entrou (comportamento anterior); "isolate" = dados de outra conta.
export function ownershipAction(owner, scope) {
  if (!scope) return 'keep'
  if (owner === scope) return 'keep'
  if (!owner) return 'adopt'
  return 'isolate'
}

// Copia automatica de antes da versao: restaura a da nuvem (estado da conta) quando
// tem dados; senao a deste aparelho. null = nada para restaurar.
export function pickUpgradeRestore(backup) {
  if (!backup || typeof backup !== 'object') return null
  if (backup.cloud && !isPayloadEmpty(backup.cloud)) return { source: 'nuvem', data: backup.cloud }
  if (backup.local && !isPayloadEmpty(backup.local)) return { source: 'aparelho', data: backup.local }
  return null
}

// Restauracao e uma acao explicita: os ativos restaurados ficam mais novos que exclusoes
// antigas (senao a sincronizacao os removeria de novo).
export function markRestored(payload, nowIso) {
  const p = payload && typeof payload === 'object' ? payload : {}
  const portfolio = Array.isArray(p.portfolio) ? p.portfolio.map((a) => (a && typeof a === 'object' ? { ...a, updatedAt: nowIso } : a)) : []
  const deletions = p.portfolioDeletions && typeof p.portfolioDeletions === 'object' ? { ...p.portfolioDeletions } : {}
  for (const a of portfolio) {
    const t = String(a?.ticker ?? '').toUpperCase()
    if (t) delete deletions[t]
  }
  return { ...p, portfolio, portfolioDeletions: deletions }
}
