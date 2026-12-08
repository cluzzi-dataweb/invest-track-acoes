// F2A: mapeamento ticker <-> CNPJ a partir dos arquivos abertos da CVM (dados.cvm.gov.br).
// Funcoes puras: recebem o conteudo ja baixado; quem baixa e grava e o batch.
// Fontes:
// - Acoes/units/BDR: FCA "valor_mobiliario" (Codigo_Negociacao -> CNPJ_Companhia).
// - FII: Informe Mensal "geral" (Codigo_ISIN "BR" + 4 letras + "CTF" -> CNPJ_Fundo_Classe).
// Regras: latin1 e ";"; reapresentacoes -> maior Versao; codigo invalido e descartado;
// FII com mais de um CNPJ no mes mais recente fica "ambiguo" (sem CNPJ), nunca escolhido no chute.
import { inflateRawSync } from 'node:zlib'

const TICKER_RE = /^[A-Z][A-Z0-9]{3}\d{1,2}$/

export function normalizeCvmTicker(value) {
  const t = String(value || '').trim().toUpperCase()
  return TICKER_RE.test(t) ? t : null
}

export function normalizeCnpj(value) {
  const digits = String(value || '').replace(/\D/g, '')
  return digits.length === 14 ? digits : null
}

// CSV da CVM: latin1, ";" e sem aspas nos campos usados aqui.
export function parseCvmCsv(input) {
  const text = Buffer.isBuffer(input) ? input.toString('latin1') : String(input || '')
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0)
  if (!lines.length) return []
  const header = lines[0].split(';').map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const cells = line.split(';')
    const row = {}
    header.forEach((h, i) => { row[h] = (cells[i] ?? '').trim() })
    return row
  })
}

// Leitor minimo de ZIP (diretorio central; metodos 0 e 8). Os zips da CVM nao usam ZIP64.
export function readZipEntries(buffer, wanted = () => true) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('zip invalido: fim do diretorio central nao encontrado')
  const count = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  const out = new Map()
  for (let n = 0; n < count; n += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('zip invalido: diretorio central corrompido')
    const method = buf.readUInt16LE(p + 10)
    const compSize = buf.readUInt32LE(p + 20)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const local = buf.readUInt32LE(p + 42)
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString('latin1')
    p += 46 + nameLen + extraLen + commentLen
    if (!wanted(name)) continue
    if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error(`zip invalido: cabecalho local de ${name}`)
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    const data = buf.subarray(start, start + compSize)
    if (method === 0) out.set(name, Buffer.from(data))
    else if (method === 8) out.set(name, inflateRawSync(data))
    else throw new Error(`zip: metodo ${method} nao suportado (${name})`)
  }
  return out
}

function kindFromValorMobiliario(value) {
  const v = String(value || '').toLowerCase()
  if (v.startsWith('units')) return 'unit'
  if (v.startsWith('ações') || v.startsWith('acoes')) return 'acao'
  if (v.startsWith('bdr')) return 'bdr'
  return null // debentures, notas, bonus etc. nao sao o ativo acompanhado
}

// Acoes: so a maior Versao de cada companhia; negociacao encerrada vira status "encerrado".
export function buildEquityMap(rows) {
  const latest = new Map()
  for (const r of rows) {
    const cnpj = normalizeCnpj(r.CNPJ_Companhia)
    if (!cnpj) continue
    const v = Number(r.Versao) || 0
    const ref = r.Data_Referencia || ''
    const cur = latest.get(cnpj)
    if (!cur || ref > cur.ref || (ref === cur.ref && v > cur.v)) latest.set(cnpj, { ref, v })
  }
  const byTicker = new Map()
  for (const r of rows) {
    const cnpj = normalizeCnpj(r.CNPJ_Companhia)
    const ticker = normalizeCvmTicker(r.Codigo_Negociacao)
    const kind = kindFromValorMobiliario(r.Valor_Mobiliario)
    if (!cnpj || !ticker || !kind) continue
    const best = latest.get(cnpj)
    if ((Number(r.Versao) || 0) !== best.v || (r.Data_Referencia || '') !== best.ref) continue
    const entry = {
      ticker, cnpj, kind, issuerName: r.Nome_Empresarial || null,
      status: r.Data_Fim_Negociacao ? 'encerrado' : 'ativo',
      referenceDate: r.Data_Referencia || null, source: 'cvm-fca',
    }
    const prev = byTicker.get(ticker)
    if (!prev) byTicker.set(ticker, entry)
    else if (prev.cnpj !== cnpj) byTicker.set(ticker, { ...prev, cnpj: null, issuerName: null, status: 'ambiguo' })
  }
  return byTicker
}

// FII: prefixo do ISIN -> CNPJ. Considera so o mes de referencia mais recente de cada prefixo.
export function buildFiiMap(rows) {
  const byPrefix = new Map()
  for (const r of rows) {
    const isin = String(r.Codigo_ISIN || '').trim().toUpperCase()
    const m = /^BR([A-Z]{4})CTF/.exec(isin)
    const cnpj = normalizeCnpj(r.CNPJ_Fundo_Classe)
    if (!m || !cnpj) continue
    const ref = r.Data_Referencia || ''
    const cur = byPrefix.get(m[1])
    if (!cur || ref > cur.ref) byPrefix.set(m[1], { ref, funds: new Map([[cnpj, r.Nome_Fundo_Classe || null]]) })
    else if (ref === cur.ref) cur.funds.set(cnpj, cur.funds.get(cnpj) || r.Nome_Fundo_Classe || null)
  }
  const out = new Map()
  for (const [prefix, { ref, funds }] of byPrefix) {
    const ticker = `${prefix}11`
    const unique = funds.size === 1
    const [cnpj, name] = unique ? [...funds][0] : [null, null]
    out.set(ticker, {
      ticker, cnpj, kind: 'fii', issuerName: name,
      status: unique ? 'ativo' : 'ambiguo', candidates: unique ? undefined : [...funds.keys()],
      referenceDate: ref || null, source: 'cvm-fii-mensal',
    })
  }
  return out
}

// Junta as duas fontes. Ticker presente nas duas com CNPJs diferentes fica ambiguo.
export function mergeAssetMaps(equity, fii) {
  const out = new Map(equity)
  for (const [ticker, f] of fii) {
    const e = out.get(ticker)
    if (!e) out.set(ticker, f)
    else if (e.cnpj !== f.cnpj) out.set(ticker, { ...e, cnpj: null, issuerName: null, status: 'ambiguo', kind: null, conflict: [e.kind, f.kind] })
  }
  return out
}
