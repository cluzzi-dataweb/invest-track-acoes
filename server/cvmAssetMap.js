// F2A: cadastro de ativos (ticker -> CNPJ/tipo/situacao) a partir dos arquivos abertos da CVM.
// Funcoes puras: recebem o conteudo ja baixado; quem baixa e grava e server/marketDataStore.js.
// Fontes:
// - Acoes/units/BDR: FCA "valor_mobiliario" (Codigo_Negociacao -> CNPJ_Companhia), ano atual e anterior.
// - Situacao da companhia: cadastro "cad_cia_aberta" (SIT, DT_CANCEL, MOTIVO_CANCEL).
// - FII: Informe Mensal "geral" (Codigo_ISIN "BR" + 4 letras + "CTF" -> CNPJ_Fundo_Classe).
// - Eventos que a CVM nao liga ao novo codigo (CNPJ diferente ou cadastro com erro): lista
//   curada com fonte (server/tickerEvents.js). Nunca altera posicao: so informa.
// Regras: latin1 e ";"; reapresentacoes -> maior Versao; codigo invalido e descartado;
// mais de um CNPJ para o mesmo codigo = "ambiguo" (sem CNPJ), nunca escolhido no chute.
// Datas: referenceDate = data de referencia do documento; publishedAt = entrega a CVM
// (quando o arquivo informa); a data de coleta fica com quem grava (fetched_at).
import { inflateRawSync } from 'node:zlib'

const TICKER_RE = /^[A-Z][A-Z0-9]{3}\d{1,2}$/
// FII sem informe mensal ha mais de 12 meses (em relacao ao informe mais recente do arquivo)
// = sem registro atual. Entre 3 e 12 meses so ganha uma nota (entrega atrasada nao e
// evidencia de encerramento: varios fundos negociados entregam com meses de atraso).
const FII_SILENCE_MONTHS = 12
const FII_LATE_MONTHS = 3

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

// Fim da negociacao informado no FCA so vale como encerramento se for coerente: ha fim de
// listagem, ou o fim da negociacao e recente (ate 12 meses antes da referencia do documento).
// Fim antigo com listagem aberta e o codigo ainda informado = dado inconsistente (ex.: RAIZ4
// com "fim" um mes apos o IPO): o codigo segue ativo, com nota.
export function closingFromFca(r) {
  const end = /^\d{4}-\d{2}-\d{2}$/.test(r.Data_Fim_Negociacao || '') ? r.Data_Fim_Negociacao : null
  const delisted = /^\d{4}-\d{2}-\d{2}$/.test(r.Data_Fim_Listagem || '') ? r.Data_Fim_Listagem : null
  if (delisted) return { closed: true, note: `Fim da listagem em ${delisted} (CVM FCA)` }
  if (!end) return { closed: false, note: null }
  const ref = Date.parse(r.Data_Referencia || '')
  if (!Number.isFinite(ref) || Date.parse(end) >= ref - 366 * 86400000) return { closed: true, note: `Fim da negociacao em ${end} (CVM FCA)` }
  return { closed: false, note: `FCA informa fim da negociacao em ${end} sem fim de listagem (dado inconsistente; ignorado)` }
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
    const closing = closingFromFca(r)
    const entry = {
      ticker, cnpj, kind, issuerName: r.Nome_Empresarial || null,
      status: closing.closed ? 'encerrado' : 'ativo',
      note: closing.note,
      successors: [],
      referenceDate: r.Data_Referencia || null, sourceVersion: best.v || null, publishedAt: null, source: 'cvm-fca',
    }
    const prev = byTicker.get(ticker)
    if (!prev) byTicker.set(ticker, entry)
    else if (prev.cnpj === cnpj) { if (prev.status === 'encerrado' && entry.status === 'ativo') byTicker.set(ticker, entry) } // linha ativa prevalece
    else if (prev.cnpj !== cnpj) byTicker.set(ticker, { ...prev, cnpj: null, issuerName: null, status: 'ambiguo', note: 'Mais de um CNPJ informa este codigo (CVM FCA)' })
  }
  return byTicker
}

function monthsBetween(a, b) {
  const [ya, ma] = String(a).split('-').map(Number)
  const [yb, mb] = String(b).split('-').map(Number)
  return (yb - ya) * 12 + (mb - ma)
}

// FII: prefixo do ISIN -> CNPJ. Mes de referencia mais recente de cada prefixo decide.
// Aceita linhas de mais de um ano (atual + anterior) juntas.
export function buildFiiMap(rows) {
  const byPrefix = new Map()
  let globalLatest = ''
  for (const r of rows) {
    const isin = String(r.Codigo_ISIN || '').trim().toUpperCase()
    const m = /^BR([A-Z]{4})CTF/.exec(isin)
    const cnpj = normalizeCnpj(r.CNPJ_Fundo_Classe)
    if (!m || !cnpj) continue
    const ref = r.Data_Referencia || ''
    if (ref > globalLatest) globalLatest = ref
    const cur = byPrefix.get(m[1])
    const fund = { name: r.Nome_Fundo_Classe || null, version: Number(r.Versao) || null, publishedAt: /^\d{4}-\d{2}-\d{2}$/.test(r.Data_Entrega || '') ? r.Data_Entrega : null }
    if (!cur || ref > cur.ref) byPrefix.set(m[1], { ref, funds: new Map([[cnpj, fund]]) })
    else if (ref === cur.ref && (!cur.funds.has(cnpj) || (fund.version || 0) > (cur.funds.get(cnpj).version || 0))) cur.funds.set(cnpj, fund) // reapresentacao: maior versao
  }
  const out = new Map()
  for (const [prefix, { ref, funds }] of byPrefix) {
    const ticker = `${prefix}11`
    const unique = funds.size === 1
    const [cnpj, fund] = unique ? [...funds][0] : [null, { name: null, publishedAt: null }]
    const gap = unique && globalLatest ? monthsBetween(ref, globalLatest) : 0
    const silent = gap > FII_SILENCE_MONTHS
    out.set(ticker, {
      ticker, cnpj, kind: 'fii', issuerName: fund.name,
      status: !unique ? 'ambiguo' : silent ? 'sem-registro-atual' : 'ativo',
      note: !unique ? `Prefixo de ISIN usado por ${funds.size} fundos no mesmo mes (CVM informe mensal)`
        : silent ? `Sem informe mensal desde ${ref.slice(0, 7)} (ultimo informe do arquivo: ${globalLatest.slice(0, 7)})`
          : gap > FII_LATE_MONTHS ? `Ultimo informe mensal na CVM: ${ref.slice(0, 7)} (entrega atrasada)` : null,
      successors: [],
      candidates: unique ? undefined : [...funds.keys()],
      referenceDate: ref || null, sourceVersion: fund.version || null, publishedAt: fund.publishedAt, source: 'cvm-fii-mensal',
    })
  }
  return out
}

// Situacao no cadastro da CVM por CNPJ (cad_cia_aberta.csv).
export function buildCompanyStatus(rows) {
  const out = new Map()
  for (const r of rows) {
    const cnpj = normalizeCnpj(r.CNPJ_CIA)
    if (!cnpj) continue
    const cur = out.get(cnpj)
    const cancelled = /CANCELADA/i.test(r.SIT || '')
    // Mais de uma linha por CNPJ (registros distintos): ativo prevalece sobre cancelado.
    if (!cur || (cur.cancelled && !cancelled)) {
      // Categoria B (Res. CVM 80): a companhia nao pode ter acoes negociadas em bolsa.
      const categoryB = /CATEGORIA B/i.test(r.CATEG_REG || '')
      out.set(cnpj, { cancelled, categoryB, categorySince: r.DT_INI_CATEG || null, cancelDate: r.DT_CANCEL || null, reason: r.MOTIVO_CANCEL || null, name: r.DENOM_SOCIAL || null })
    }
  }
  return out
}

const sameClass = (a, b) => a.replace(/^[A-Z0-9]{4}/, '') === b.replace(/^[A-Z0-9]{4}/, '')

// Junta o FCA atual + anos anteriores (mais recente primeiro) + cadastro. Codigo que sumiu
// do FCA so muda de situacao com evidencia: cadastro cancelado, ou a mesma companhia ja
// informa outros codigos no FCA atual (troca de codigo). Companhia que ainda nao entregou o
// FCA do ano continua como estava no ano anterior (referencia antiga). Codigo de anos mais
// antigos sem nenhuma dessas evidencias fica fora (nao se inventa situacao).
export function buildEquityRegistry({ current = [], previous = [], companies = new Map() }) {
  const cur = buildEquityMap(current)
  const years = (previous.length && Array.isArray(previous[0]) ? previous : [previous]).map(buildEquityMap)
  const out = new Map(cur)
  const tickersByCnpj = new Map()
  for (const e of cur.values()) if (e.cnpj && e.status === 'ativo') (tickersByCnpj.get(e.cnpj) || tickersByCnpj.set(e.cnpj, []).get(e.cnpj)).push(e.ticker)
  // Categoria B prevalece sobre codigo ainda informado no FCA (sobra autodeclarada).
  for (const [ticker, e] of cur) {
    const company = companies.get(e.cnpj)
    if (e.status === 'ativo' && e.kind !== 'bdr' && company?.categoryB) {
      out.set(ticker, { ...e, status: 'encerrado', note: `Companhia na Categoria B da CVM${company.categorySince ? ` desde ${company.categorySince}` : ''}: sem acoes negociadas em bolsa` })
    }
  }
  // Negociacao encerrada no FCA atual: outros codigos ativos da mesma companhia como possiveis atuais.
  for (const [ticker, e] of cur) {
    if (e.status !== 'encerrado' || !e.cnpj) continue
    const now = tickersByCnpj.get(e.cnpj) || []
    const same = now.filter((t) => sameClass(t, ticker))
    if (now.length) out.set(ticker, { ...e, successors: same.length ? same : now })
  }
  years.forEach((prev, age) => {
    for (const [ticker, e] of prev) {
      if (out.has(ticker) || e.status === 'ambiguo') continue
      const company = companies.get(e.cnpj)
      const now = tickersByCnpj.get(e.cnpj) || []
      if (company?.cancelled) {
        out.set(ticker, { ...e, status: 'encerrado', note: `Registro na CVM cancelado em ${company.cancelDate || 's/d'}${company.reason ? ` (${company.reason})` : ''}` })
      } else if (company?.categoryB && e.kind !== 'bdr') {
        out.set(ticker, { ...e, status: 'encerrado', note: `Companhia na Categoria B da CVM${company.categorySince ? ` desde ${company.categorySince}` : ''}: sem acoes negociadas em bolsa` })
      } else if (now.length) {
        const successors = now.filter((t) => sameClass(t, ticker))
        out.set(ticker, { ...e, status: 'sem-registro-atual', successors: successors.length ? successors : now, note: `Codigo ausente do FCA atual (ultimo FCA com ele: ${String(e.referenceDate || '').slice(0, 4)}); a mesma companhia (CNPJ) informa ${now.join(', ')}` })
      } else if (age === 0) {
        out.set(ticker, e) // FCA do ano ainda nao entregue: situacao anterior, com a data antiga
      }
    }
  })
  return out
}

// Junta acoes e FIIs. Mesmo codigo com CNPJs diferentes nas duas fontes fica ambiguo.
export function mergeAssetMaps(equity, fii) {
  const out = new Map(equity)
  for (const [ticker, f] of fii) {
    const e = out.get(ticker)
    if (!e) out.set(ticker, f)
    else if (e.cnpj !== f.cnpj) out.set(ticker, { ...e, cnpj: null, issuerName: null, status: 'ambiguo', kind: null, conflict: [e.kind, f.kind], note: 'Codigo aparece como acao e como FII com CNPJs diferentes' })
  }
  return out
}

// Eventos curados (com fonte): completam sucessor e situacao so onde a CVM nao liga os codigos.
// Nunca rebaixam um codigo que a CVM mostra ativo.
export function applyTickerEvents(map, events) {
  const out = new Map(map)
  for (const ev of events) {
    const e = out.get(ev.ticker)
    if (e && e.status === 'ativo') continue
    out.set(ev.ticker, {
      ticker: ev.ticker,
      cnpj: e?.cnpj ?? ev.cnpj ?? null,
      kind: e?.kind ?? ev.kind,
      issuerName: e?.issuerName ?? null,
      status: 'encerrado',
      successors: ev.successors,
      note: [e?.note, `${ev.note} Fonte: ${ev.sourceUrl}`].filter(Boolean).join(" | "),
      // Nunca mais antiga que a linha da CVM (o trigger ignora data que regride).
      referenceDate: e?.referenceDate && e.referenceDate > ev.date ? e.referenceDate : ev.date,
      sourceVersion: e?.sourceVersion ?? null,
      publishedAt: null,
      source: e ? e.source : 'curadoria',
    })
  }
  return out
}
