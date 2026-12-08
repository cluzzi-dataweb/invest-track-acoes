// Politica de armazenamento da nuvem do app.
//
// Em producao (Vercel, VERCEL_ENV=production) so existe nuvem duravel (Supabase). Sem ela,
// contas e dados respondem 503: nunca "salvo" em memoria de uma instancia, que some na
// proxima e daria uma falsa confirmacao de sincronizacao. Preview e desenvolvimento podem
// usar memoria/arquivo para testes, e o health informa isso (cloudDurable: false).

export const CLOUD_UNAVAILABLE_MESSAGE =
  'Nuvem indisponivel no momento. Seus dados continuam neste aparelho; tente sincronizar mais tarde.'

export function requiresDurableCloud(env = process.env) {
  return String(env.VERCEL_ENV ?? '') === 'production'
}

// true quando a rota que grava/le dados de conta deve recusar (producao sem banco).
export function cloudBlocked(isDatabaseConfigured, env = process.env) {
  return requiresDurableCloud(env) && !isDatabaseConfigured
}

// Rotas antigas, sem uso pelo app atual: respondem 410 em qualquer metodo.
export const RETIRED_MESSAGE = 'Rota desativada. Use a versao atual do app (sincronizacao com login).'

export function isRetiredRoute(pathname) {
  const p = String(pathname ?? '')
  return p === '/api/cloud/data' || p === '/api/storage' || p.startsWith('/api/storage/')
}
