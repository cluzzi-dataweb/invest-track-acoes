// Gravacao versionada dos dados do usuario na nuvem (compare-and-swap).
// Compartilhado por server/index.js (dev) e api/index.js (Vercel).
//
// Problema: ler -> combinar -> gravar nao e atomico. Dois aparelhos que leem a mesma
// versao e gravam em seguida: o segundo apagaria o que o primeiro acabou de gravar.
// Solucao (sem migration): a coluna updated_at ja existente e a versao.
// - O cliente envia a versao que leu (baseUpdatedAt; null = nuvem vazia).
// - O servidor grava com UPDATE ... WHERE user_id = X AND updated_at = base: uma unica
//   instrucao no Postgres, atomica. Se outro gravou antes, nada e alterado -> 409, e o
//   cliente le de novo, combina e tenta outra vez.
// - Sem baseUpdatedAt (versao antiga do app aberta em outra aba): 428, nada e gravado.
//   A versao antiga nao envia trailingMeta/auditoria/exclusoes e apagaria esses dados.

export const CLOUD_WRITE_MESSAGES = {
  outdated: 'Versao antiga do app: recarregue a pagina para sincronizar. Seus dados locais estao preservados.',
  conflict: 'Outro aparelho gravou antes. Os dados serao combinados e enviados de novo.',
  invalid: 'Dados invalidos para sincronizacao.',
  unavailable: 'Nuvem indisponivel no momento. Seus dados locais estao preservados; nova tentativa automatica.',
}

// Proxima versao: sempre maior que a anterior (mesmo com relogio igual ou atrasado).
export function nextVersion(baseUpdatedAt, nowMs = Date.now()) {
  const base = Date.parse(baseUpdatedAt ?? '')
  return new Date(Number.isFinite(base) ? Math.max(nowMs, base + 1) : nowMs).toISOString()
}

export function createVersionedSupabaseWriter({ url, serviceKey, table, fetchImpl = (...a) => fetch(...a) }) {
  const base = String(url ?? '').replace(/\/$/, '')
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }
  const toResult = (rows) => {
    const item = Array.isArray(rows) ? rows[0] : rows
    return item ? { ok: true, data: item.data, updatedAt: item.updated_at ?? null } : { conflict: true }
  }
  return async function writeIfVersion(key, data, baseUpdatedAt) {
    if (baseUpdatedAt === null || baseUpdatedAt === undefined) {
      // Nuvem vazia na leitura: so cria se continuar vazia (chave primaria user_id).
      const res = await fetchImpl(`${base}/rest/v1/${table}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ user_id: key, data, updated_at: nextVersion(null) }),
      })
      if (res.status === 409) return { conflict: true }
      if (!res.ok) throw new Error(`Falha no Supabase: ${res.status}`)
      return toResult(await res.json())
    }
    const filter = `user_id=eq.${encodeURIComponent(key)}&updated_at=eq.${encodeURIComponent(baseUpdatedAt)}`
    const res = await fetchImpl(`${base}/rest/v1/${table}?${filter}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ data, updated_at: nextVersion(baseUpdatedAt) }),
    })
    if (!res.ok) throw new Error(`Falha no Supabase: ${res.status}`)
    return toResult(await res.json()) // nenhuma linha alterada = alguem gravou antes
  }
}

// Gravacao versionada em memoria/arquivo (dev sem Supabase). Serializada por chave.
export function createVersionedLocalWriter({ read, write }) {
  const queues = new Map()
  return function writeIfVersion(key, data, baseUpdatedAt) {
    const run = async () => {
      const current = await read(key)
      const currentVersion = current?.updatedAt ?? null
      if ((baseUpdatedAt ?? null) !== currentVersion) return { conflict: true }
      const updatedAt = nextVersion(currentVersion)
      await write(key, { data, updatedAt })
      return { ok: true, data, updatedAt }
    }
    const prev = queues.get(key) || Promise.resolve()
    const next = prev.then(run, run)
    queues.set(key, next.catch(() => {}))
    return next
  }
}

// Rota PUT compartilhada: { userId, body } -> { status, body }.
export function createVersionedCloudPut({ writeIfVersion, keyFor = (uid) => uid, log = () => {} }) {
  return async function handlePut({ userId, body }) {
    const uid = String(userId ?? '').trim()
    if (!uid) return { status: 401, body: { error: 'Nao autenticado.' } }
    if (!body || typeof body !== 'object' || !Object.prototype.hasOwnProperty.call(body, 'baseUpdatedAt')) {
      return { status: 428, body: { error: CLOUD_WRITE_MESSAGES.outdated, reload: true } }
    }
    const data = body.data
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { status: 400, body: { error: CLOUD_WRITE_MESSAGES.invalid } }
    }
    const baseUpdatedAt = body.baseUpdatedAt === null ? null : String(body.baseUpdatedAt)
    try {
      const result = await writeIfVersion(keyFor(uid), data, baseUpdatedAt)
      if (result?.conflict) return { status: 409, body: { error: CLOUD_WRITE_MESSAGES.conflict, conflict: true } }
      return { status: 201, body: { userId: uid, data: result.data, updatedAt: result.updatedAt } }
    } catch (error) {
      log(error)
      return { status: 503, body: { error: CLOUD_WRITE_MESSAGES.unavailable, retry: true } }
    }
  }
}
