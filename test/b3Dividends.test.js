// Proventos pela pagina oficial da B3: tipo, valor, data com e pagamento por classe do ticker.
// Formato copiado de respostas reais (dez/2026); valores sao os publicados pela B3.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseB3CashDividends, b3IssuerCode, createB3DividendSource } from '../server/b3Dividends.js'

const NOW = Date.parse('2026-12-30T15:00:00Z')
const row = (isinCode, label, rate, lastDatePrior, paymentDate) => ({ assetIssued: isinCode, isinCode, label, rate, lastDatePrior, paymentDate, approvedOn: '02/12/2026', relatedTo: 'Anual/2026', remarks: '' })

const PETR = [{ cashDividends: [
  row('BRPETRACNOR9', 'DIVIDENDO', '0,36193960000', '21/12/2026', '22/03/2027'),
  row('BRPETRACNPR6', 'DIVIDENDO', '0,36193960000', '21/12/2026', '22/03/2027'),
  row('BRPETRACNPR6', 'JRS CAP PROPRIO', '0,59366387000', '21/12/2026', '22/02/2027'),
  row('BRPETRACNPR6', 'JRS CAP PROPRIO', '0,20000000000', '01/06/2019', '20/08/2019'), // mais de 5 anos: fora
] }]

test('emissor = 4 letras do ticker; formato fora do padrao nao consulta', () => {
  assert.equal(b3IssuerCode('PETR4'), 'PETR')
  assert.equal(b3IssuerCode('taee11.sa'), 'TAEE')
  assert.equal(b3IssuerCode('BOVA'), null)
  assert.equal(b3IssuerCode('X/../1'), null)
})

test('classe pelo ISIN: PN so recebe os da PN; JCP com o nome curto; datas em ISO; antigos fora', () => {
  const pn = parseB3CashDividends(PETR, 'PETR4', NOW)
  assert.deepEqual(pn.map((i) => [i.type, i.rate, i.dataCom, i.paymentDate]), [
    ['DIVIDENDO', 0.3619396, '2026-12-21', '2027-03-22'],
    ['JCP', 0.59366387, '2026-12-21', '2027-02-22'],
  ])
  assert.equal(parseB3CashDividends(PETR, 'PETR3', NOW).length, 1)
})

test('mesmo provento repetido em dois ISINs da classe (caso real BBAS3) conta uma vez', () => {
  const bbas = [{ cashDividends: [
    row('BRBBASA04OR8', 'JRS CAP PROPRIO', '0,10245643978', '01/09/2026', '11/09/2026'),
    row('BRBBASA05OR5', 'JRS CAP PROPRIO', '0,10245643978', '01/09/2026', '11/09/2026'),
    row('BRBBASA04OR8', 'RENDIMENTO', '0,00281361809', '01/09/2026', '11/09/2026'),
  ] }]
  assert.deepEqual(parseB3CashDividends(bbas, 'BBAS3', NOW).map((i) => i.type), ['JCP', 'RENDIMENTO'])
})

test('unit e FII: so a unit/cota; direito de subscricao do FII fica de fora', () => {
  const taee = [{ cashDividends: [
    row('BRTAEEACNOR9', 'DIVIDENDO', '0,35203605232', '16/11/2026', '27/01/2027'),
    row('BRTAEECDAM10', 'DIVIDENDO', '1,05610815696', '16/11/2026', '27/01/2027'),
  ] }]
  assert.deepEqual(parseB3CashDividends(taee, 'TAEE11', NOW).map((i) => i.rate), [1.05610815696])
  const hglg = [{ cashDividends: [
    row('BRHGLGCTF004', 'RENDIMENTO', '1,17000000000', '30/11/2026', '14/12/2026'),
    row('BRHGLGR26M17', 'RENDIMENTO', '1,17000000000', '30/11/2026', '14/12/2026'),
  ] }]
  assert.deepEqual(parseB3CashDividends(hglg, 'HGLG11', NOW).map((i) => [i.type, i.paymentDate]), [['RENDIMENTO', '2026-12-14']])
})

test('fonte: 1 consulta por emissor (cache), falha nao apaga o ultimo resultado bom', async () => {
  let calls = 0
  let fail = false
  let t = NOW
  const src = createB3DividendSource({
    now: () => t,
    fetchImpl: async (url) => {
      calls += 1
      if (fail) throw new Error('rede')
      const param = JSON.parse(Buffer.from(url.split('/').pop(), 'base64').toString())
      assert.deepEqual(param, { issuingCompany: 'PETR', language: 'pt-br' })
      return { ok: true, status: 200, text: async () => JSON.stringify(PETR) }
    },
  })
  const a = await src.getDividends('PETR4')
  await src.getDividends('PETR3')
  assert.equal(calls, 1, 'PETR3 e PETR4 usam a mesma consulta')
  assert.equal(a.available, true)
  assert.equal(a.items.length, 2)
  t += 13 * 3600000
  fail = true
  const b = await src.getDividends('PETR4')
  assert.equal(calls, 2)
  assert.equal(b.available, true)
  assert.equal(b.stale, true)
  const none = createB3DividendSource({ now: () => NOW, fetchImpl: async () => { throw new Error('rede') } })
  // resposta embrulhada numa string JSON (acontece na B3 real)
  const wrapped = createB3DividendSource({ now: () => NOW, fetchImpl: async () => ({ ok: true, status: 200, text: async () => JSON.stringify(JSON.stringify(PETR)) }) })
  assert.equal((await wrapped.getDividends('PETR4')).items.length, 2)
  const c = await none.getDividends('ITUB4')
  assert.equal(c.available, false)
  assert.equal(c.failed, true)
})

test('rota nos dois backends; app usa B3 pela data de pagamento e o Yahoo so como reserva', () => {
  for (const f of ['../server/index.js', '../api/index.js']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8')
    assert.match(src, /\/api\/market\/dividends\//)
    assert.match(src, /exDividendDate: data\.exDividendDate \?\? null/, 'FII sem cobertura ainda leva a data ex')
  }
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  assert.match(app, /function monthDividendsFor[\s\S]*?e\.paymentDate\.startsWith\(month\)[\s\S]*?source: "yahoo"/)
  assert.match(app, /JCP_WITHHOLDING = 0\.15/)
  assert.match(app, /held\(nextDayKey\(e\.dataCom\)\)/, 'direito = posse ate o fim da data com')
})

test('recebido desde a entrada: so pagos, data com a partir do cadastro, JCP liquido, amortizacao fora', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
  const fn = app.slice(app.indexOf('function receivedDividendsFor('), app.indexOf('function fmtIsoFull('))
  assert.match(fn, /e\.paymentDate && e\.paymentDate <= today && e\.dataCom >= from/)
  assert.match(fn, /e\.type === "JCP" \? gross \* \(1 - JCP_WITHHOLDING\)/)
  assert.match(fn, /filter\(\(e\) => e\.type !== "AMORTIZACAO"\)/)
  assert.match(fn, /const partial = since < windowStart/, 'B3 so tem 12 meses: entrada anterior vira parcial')
  assert.match(app, /\$\{rows\.length \? renderReceivedDividends\(rows\) : ""\}/)
})
