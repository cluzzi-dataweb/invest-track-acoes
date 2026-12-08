// Contas de teste: e-mails em dominios reservados (RFC 2606/6761) nunca pertencem a usuarios
// reais. Ficam FORA da avaliacao diaria e de qualquer estatistica de desempenho; os registros
// ja gravados delas sao preservados (o historico e imutavel), so nao entram nas contas.
// Use isTestAccountEmail ao calcular estatisticas sobre invest_track_decision_history.
const RESERVED_TLDS = ['invalid', 'test', 'example', 'localhost']
const RESERVED_DOMAINS = ['example.com', 'example.net', 'example.org']

export function isTestAccountEmail(email) {
  const domain = String(email || '').trim().toLowerCase().split('@')[1] || ''
  if (!domain) return false
  if (RESERVED_TLDS.some((tld) => domain === tld || domain.endsWith(`.${tld}`))) return true
  return RESERVED_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))
}
