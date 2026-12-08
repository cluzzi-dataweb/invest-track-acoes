// Segredo de assinatura dos tokens de login. Compartilhado por server/auth.js (dev)
// e api/index.js (Vercel).
//
// Em producao (Vercel ou NODE_ENV=production) NAO existe segredo padrao: sem
// AUTH_TOKEN_SECRET proprio, a autenticacao e recusada (login 503, token invalido).
// O segredo padrao so vale no desenvolvimento local, onde nao ha dados reais.
// Um segredo conhecido (ou vazio) permitiria forjar o login de qualquer usuario.

export const DEV_TOKEN_SECRET = 'invest-track-dev-secret'
export const MIN_STRONG_SECRET_LENGTH = 16

export function isProductionRuntime(env = process.env) {
  return String(env.VERCEL ?? '') === '1' || String(env.NODE_ENV ?? '') === 'production'
}

function configuredSecret(env) {
  const secret = String(env.AUTH_TOKEN_SECRET ?? '').trim()
  return secret && secret !== DEV_TOKEN_SECRET ? secret : null
}

// Segredo a usar, ou null quando a autenticacao deve ser recusada.
export function resolveTokenSecret(env = process.env) {
  const own = configuredSecret(env)
  if (own) return own
  return isProductionRuntime(env) ? null : DEV_TOKEN_SECRET
}

export function isAuthAvailable(env = process.env) {
  return resolveTokenSecret(env) !== null
}

// Forte o bastante para recursos sensiveis (ex.: historico na nuvem).
export function isAuthSecretConfigured(env = process.env) {
  const own = configuredSecret(env)
  return Boolean(own && own.length >= MIN_STRONG_SECRET_LENGTH)
}

export const AUTH_UNAVAILABLE_MESSAGE = 'Login indisponivel: configuracao de seguranca do servidor incompleta. Seus dados estao preservados.'

// Qualidade do segredo SEM revela-lo (so o resultado booleano sai no /api/health).
// Comprimento sozinho nao basta: "aaaaaaaa..." ou "minha-senha-secreta-2024" sao longos e fracos.
// Criterios: >= 32 caracteres, entropia estimada >= 128 bits (Shannon por caractere x
// comprimento), variedade minima de caracteres e nenhum padrao conhecido de placeholder.
const WEAK_PATTERNS = /(secret|segredo|senha|password|passw|changeme|troque|example|exemplo|invest-?track|default|padrao|1234|qwerty|abcd)/i

export function assessTokenSecret(env = process.env) {
  const own = configuredSecret(env)
  if (!own) return { strong: false }
  const counts = new Map()
  for (const ch of own) counts.set(ch, (counts.get(ch) || 0) + 1)
  let shannon = 0
  for (const n of counts.values()) {
    const p = n / own.length
    shannon -= p * Math.log2(p)
  }
  const bits = shannon * own.length
  const strong = own.length >= 32 && bits >= 128 && counts.size >= 16 && !WEAK_PATTERNS.test(own)
  return { strong }
}
