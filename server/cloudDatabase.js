const SUPABASE_URL = String(process.env.SUPABASE_URL ?? '').trim().replace(/\/$/, '')
const SUPABASE_SERVICE_ROLE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()
const SUPABASE_USERS_TABLE = String(process.env.SUPABASE_USERS_TABLE ?? 'invest_track_users').trim()
const SUPABASE_CLOUD_TABLE = String(process.env.SUPABASE_CLOUD_TABLE ?? 'invest_track_cloud_data').trim()

export function isCloudDatabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY)
}

// Configuracao para a gravacao versionada (server/cloudVersioning.js).
export function getCloudWriteConfig() {
  return { url: SUPABASE_URL, serviceKey: SUPABASE_SERVICE_ROLE_KEY, table: SUPABASE_CLOUD_TABLE }
}

function buildHeaders(preferRepresentation = false, preferMerge = false) {
  const headers = {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
  }

  const preferences = []

  if (preferRepresentation) {
    preferences.push('return=representation')
  }

  if (preferMerge) {
    preferences.push('resolution=merge-duplicates')
  }

  if (preferences.length > 0) {
    headers.Prefer = preferences.join(',')
  }

  return headers
}

function getRestUrl(tableName, query = '') {
  return `${SUPABASE_URL}/rest/v1/${tableName}${query}`
}

async function requestSupabase(url, options) {
  const response = await fetch(url, options)

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Falha no Supabase: ${response.status} ${text}`)
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

// Cheap reachability probe used by /api/health. Never throws.
export async function pingCloudDatabase(timeoutMs = 5000) {
  if (!isCloudDatabaseConfigured()) {
    return { ok: false, error: 'nao configurado' }
  }

  try {
    await requestSupabase(getRestUrl(SUPABASE_USERS_TABLE, '?select=id&limit=1'), {
      method: 'GET',
      headers: buildHeaders(),
      signal: AbortSignal.timeout(timeoutMs),
    })
    return { ok: true, error: null }
  } catch (error) {
    return { ok: false, error: String(error?.message ?? 'falha').slice(0, 160) }
  }
}

export async function getCloudUserByEmail(email) {
  if (!isCloudDatabaseConfigured()) {
    return null
  }

  const query = `?email=eq.${encodeURIComponent(email)}&select=id,email,password_hash,password_salt,created_at&limit=1`
  const rows = await requestSupabase(getRestUrl(SUPABASE_USERS_TABLE, query), {
    method: 'GET',
    headers: buildHeaders(),
  })

  const user = Array.isArray(rows) ? rows[0] : null

  if (!user) {
    return null
  }

  return {
    id: user.id,
    email: user.email,
    passwordHash: user.password_hash,
    passwordSalt: user.password_salt,
    createdAt: user.created_at,
  }
}

export async function createCloudUser(user) {
  if (!isCloudDatabaseConfigured()) {
    throw new Error('Banco em nuvem nao configurado.')
  }

  const rows = await requestSupabase(getRestUrl(SUPABASE_USERS_TABLE), {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify({
      id: user.id,
      email: user.email,
      password_hash: user.passwordHash,
      password_salt: user.passwordSalt,
      created_at: user.createdAt,
    }),
  })

  const created = Array.isArray(rows) ? rows[0] : rows

  return {
    id: created.id,
    email: created.email,
    passwordHash: created.password_hash,
    passwordSalt: created.password_salt,
    createdAt: created.created_at,
  }
}

export async function getCloudDataByUserId(userId) {
  if (!isCloudDatabaseConfigured()) {
    return null
  }

  const query = `?user_id=eq.${encodeURIComponent(userId)}&select=data,updated_at&limit=1`
  const rows = await requestSupabase(getRestUrl(SUPABASE_CLOUD_TABLE, query), {
    method: 'GET',
    headers: buildHeaders(),
  })

  const item = Array.isArray(rows) ? rows[0] : null

  if (!item) {
    return null
  }

  return {
    data: item.data,
    updatedAt: item.updated_at ?? null,
  }
}

export async function writeCloudDataByUserId(userId, data) {
  if (!isCloudDatabaseConfigured()) {
    throw new Error('Banco em nuvem nao configurado.')
  }

  const rows = await requestSupabase(getRestUrl(SUPABASE_CLOUD_TABLE, '?on_conflict=user_id'), {
    method: 'POST',
    headers: buildHeaders(true, true),
    body: JSON.stringify({
      user_id: userId,
      data,
      updated_at: new Date().toISOString(),
    }),
  })

  const item = Array.isArray(rows) ? rows[0] : rows

  return {
    data: item.data,
    updatedAt: item.updated_at ?? null,
  }
}

// Linhas cujo user_id comeca com o prefixo (ex.: "legacy:" = dados do app de cada conta).
// Somente leitura, paginado. Usado pela avaliacao diaria no servidor.
export async function listCloudRowsByPrefix(prefix, { pageSize = 200, maxRows = 5000 } = {}) {
  if (!isCloudDatabaseConfigured()) {
    throw new Error('Banco em nuvem nao configurado.')
  }
  const out = []
  for (let offset = 0; offset < maxRows; offset += pageSize) {
    const query = `?user_id=like.${encodeURIComponent(`${prefix}*`)}&select=user_id,data,updated_at&order=user_id.asc&limit=${pageSize}&offset=${offset}`
    const rows = await requestSupabase(getRestUrl(SUPABASE_CLOUD_TABLE, query), { method: 'GET', headers: buildHeaders() })
    const list = Array.isArray(rows) ? rows : []
    for (const r of list) out.push({ key: r.user_id, data: r.data, updatedAt: r.updated_at ?? null })
    if (list.length < pageSize) break
  }
  return out
}

// Id e e-mail das contas (sem hash de senha): usado so para tirar contas de teste da rotina diaria.
export async function listCloudUserEmails({ pageSize = 500, maxRows = 20000 } = {}) {
  if (!isCloudDatabaseConfigured()) {
    throw new Error('Banco em nuvem nao configurado.')
  }
  const out = new Map()
  for (let offset = 0; offset < maxRows; offset += pageSize) {
    const query = `?select=id,email&order=id.asc&limit=${pageSize}&offset=${offset}`
    const rows = await requestSupabase(getRestUrl(SUPABASE_USERS_TABLE, query), { method: 'GET', headers: buildHeaders() })
    const list = Array.isArray(rows) ? rows : []
    for (const r of list) out.set(String(r.id), r.email || null)
    if (list.length < pageSize) break
  }
  return out
}
