// F2A: tipo do ativo por evidencia, nunca so pelo sufixo "11" (TAEE11/KLBN11 sao units,
// BOVA11 e ETF, MXRF11 e FII). Prioridade: registro CVM (oficial) > Yahoo quoteType (indicativo).
// Saida: { type, confidence, evidence[] }.
//   type: 'acao' | 'unit' | 'bdr' | 'fii' | 'etf' | 'desconhecido'
//   confidence: 'confirmado' (CVM) | 'indicativo' (so Yahoo/sufixo de BDR) | 'insuficiente'
const YAHOO_TYPES = { EQUITY: 'acao', ETF: 'etf' }

export function classifyAssetType({ ticker, cvm = null, quoteType = null } = {}) {
  const t = String(ticker || '').trim().toUpperCase()
  const evidence = []
  const cvmUsable = cvm && cvm.status !== 'ambiguo' && cvm.kind
  if (cvm && cvm.status === 'ambiguo') evidence.push(`CVM: ${t} ligado a mais de um CNPJ (${cvm.source}); revisar`)
  if (cvmUsable) evidence.push(`CVM (${cvm.source}, ref. ${cvm.referenceDate || 's/d'}): ${cvm.kind}`)
  const qt = String(quoteType || '').toUpperCase()
  const yahoo = YAHOO_TYPES[qt] || null
  if (qt) evidence.push(`Yahoo quoteType: ${qt}`)

  if (cvmUsable) {
    // Yahoo marca units e acoes como EQUITY: so conflita se disser ETF para algo que a CVM registra.
    if (yahoo === 'etf') {
      return { type: 'desconhecido', confidence: 'insuficiente', evidence: [...evidence, 'conflito entre CVM e Yahoo'] }
    }
    return { type: cvm.kind, confidence: 'confirmado', evidence }
  }
  // ETF nao tem registro nos arquivos usados (FCA/FII); Yahoo ETF fica indicativo.
  if (yahoo === 'etf') return { type: 'etf', confidence: 'indicativo', evidence }
  if (/^[A-Z0-9]{4}3[2-5]$/.test(t)) {
    return { type: 'bdr', confidence: 'indicativo', evidence: [...evidence, 'sufixo 32-35 (padrao B3 de BDR)'] }
  }
  // EQUITY sem CVM ou MUTUALFUND: o Yahoo usa os dois para FIIs e units; nao decide.
  return { type: 'desconhecido', confidence: 'insuficiente', evidence: evidence.length ? evidence : ['sem registro CVM nem tipo do Yahoo'] }
}
