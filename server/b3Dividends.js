// Proventos em dinheiro pela pagina oficial da B3 (empresas listadas): tipo (dividendo, JCP,
// rendimento), valor por cota, data com e data de pagamento. Gratuito e sem chave.
// E o endpoint interno do proprio site da B3 (nao documentado): pode mudar sem aviso. Falha ou
// ausencia de registro = app segue com o Yahoo (data ex), avisando a diferenca.
// Compartilhado pelos dois backends (server/index.js e api/index.js).

const B3_URL = 'https://sistemaswebb3-listados.b3.com.br/listedCompaniesProxy/CompanyCall/GetListedSupplementCompany/'
const OK_TTL_MS = 12 * 60 * 60 * 1000
const FAIL_TTL_MS = 30 * 60 * 1000
// 5 anos: cobre o acumulado desde a entrada do ativo no app (a lista da B3 e pequena).
const KEEP_DAYS = 1830

const TYPE_LABEL = { 'JRS CAP PROPRIO': 'JCP', DIVIDENDO: 'DIVIDENDO', RENDIMENTO: 'RENDIMENTO', AMORTIZACAO: 'AMORTIZACAO' }

function cleanTicker(value) {
  return String(value || '').trim().toUpperCase().replace(/\.SA$/, '')
}

// Codigo do emissor na B3 = 4 letras do ticker (PETR4 -> PETR). So ticker no formato padrao.
export function b3IssuerCode(ticker) {
  const m = /^([A-Z]{4})(\d{1,2})$/.exec(cleanTicker(ticker))
  return m ? m[1] : null
}

// Classe do ticker -> ISIN da B3 (BR + emissor + especie + classe + digito):
// 3 ON (A?..OR), 4 PN (PR), 5 PNA (PA), 6 PNB (PB); 11 = unit (CD..) ou cota de FII (CT..).
// Direitos de subscricao (ex.: BRHGLGR26M17) e outras especies ficam de fora.
function isinMatcher(ticker) {
  const m = /^[A-Z]{4}(\d{1,2})$/.exec(cleanTicker(ticker))
  if (!m) return () => false
  const share = { 3: 'OR', 4: 'PR', 5: 'PA', 6: 'PB' }[m[1]]
  if (share) return (isin) => isin.length === 12 && isin[6] === 'A' && isin.slice(9, 11) === share
  if (m[1] === '11') return (isin) => isin.length === 12 && (isin.slice(6, 8) === 'CD' || isin.slice(6, 8) === 'CT')
  return () => false
}

function dayKey(value) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value || '').trim())
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null
}

function rate(value) {
  const n = Number(String(value ?? '').trim().replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : null
}

// Lista do ticker, sem duplicata: a B3 repete o mesmo provento sob ISINs diferentes da mesma
// classe (ex.: BBAS3). Mesmo tipo + valor + data com + pagamento = mesmo provento.
export function parseB3CashDividends(payload, ticker, nowMs = Date.now()) {
  const company = Array.isArray(payload) ? payload[0] : payload
  const list = Array.isArray(company?.cashDividends) ? company.cashDividends : []
  const matches = isinMatcher(ticker)
  const oldest = new Date(nowMs - KEEP_DAYS * 86400000).toISOString().slice(0, 10)
  const seen = new Set()
  const items = []
  for (const c of list) {
    const isin = String(c?.isinCode || c?.assetIssued || '').trim().toUpperCase()
    if (!matches(isin)) continue
    const raw = String(c?.label || '').trim().toUpperCase()
    const item = {
      type: TYPE_LABEL[raw] || raw || 'PROVENTO',
      rate: rate(c?.rate),
      dataCom: dayKey(c?.lastDatePrior),
      paymentDate: dayKey(c?.paymentDate),
      approvedOn: dayKey(c?.approvedOn),
      relatedTo: String(c?.relatedTo || '').trim(),
    }
    if (!item.rate || !item.dataCom) continue
    if ((item.paymentDate || item.dataCom) < oldest) continue
    const key = `${item.type}|${item.rate}|${item.dataCom}|${item.paymentDate || ''}`
    if (seen.has(key)) continue
    seen.add(key)
    items.push(item)
  }
  return items.sort((a, b) => (b.paymentDate || '9999').localeCompare(a.paymentDate || '9999') || b.dataCom.localeCompare(a.dataCom))
}

export function createB3DividendSource({ fetchImpl = (...a) => fetch(...a), now = () => Date.now(), timeoutMs = 8000 } = {}) {
  const cache = new Map() // emissor -> { at, ok, payload }

  async function loadIssuer(issuer) {
    const hit = cache.get(issuer)
    if (hit && now() - hit.at < (hit.ok ? OK_TTL_MS : FAIL_TTL_MS)) return hit
    try {
      const param = Buffer.from(JSON.stringify({ issuingCompany: issuer, language: 'pt-br' })).toString('base64')
      const res = await fetchImpl(B3_URL + param, { headers: { 'user-agent': 'Mozilla/5.0', accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) })
      if (!res.ok) throw new Error(`B3 ${res.status}`)
      // A B3 as vezes devolve o JSON embrulhado numa string (depende do cabecalho accept).
      let payload = JSON.parse(await res.text())
      if (typeof payload === 'string') payload = JSON.parse(payload)
      const entry = { at: now(), ok: true, payload }
      cache.set(issuer, entry)
      return entry
    } catch (error) {
      // Falha nunca apaga o ultimo resultado bom: devolve o anterior marcado como tal.
      if (hit?.ok) return { ...hit, stale: true }
      const entry = { at: now(), ok: false, error: String(error?.message || error) }
      cache.set(issuer, entry)
      return entry
    }
  }

  async function getDividends(tickerInput) {
    const ticker = cleanTicker(tickerInput)
    const issuer = b3IssuerCode(ticker)
    if (!issuer) return { ticker, source: 'B3', available: false, failed: false, items: [], fetchedAt: null }
    const entry = await loadIssuer(issuer)
    const fetchedAt = new Date(entry.at).toISOString()
    if (!entry.ok) return { ticker, source: 'B3', available: false, failed: true, items: [], fetchedAt }
    const items = parseB3CashDividends(entry.payload, ticker, now())
    return { ticker, source: 'B3', available: items.length > 0, failed: false, stale: entry.stale === true, items, fetchedAt }
  }

  return { getDividends }
}
