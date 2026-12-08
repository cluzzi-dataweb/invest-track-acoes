import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import {
  parseCvmCsv, readZipEntries, buildEquityMap, buildFiiMap, mergeAssetMaps, normalizeCvmTicker,
} from '../server/cvmAssetMap.js'
import { classifyAssetType } from '../server/assetType.js'

const FCA = [
  'CNPJ_Companhia;Data_Referencia;Versao;Nome_Empresarial;Valor_Mobiliario;Codigo_Negociacao;Data_Fim_Negociacao',
  '60.872.504/0001-23;2026-01-01;1;ITAU UNIBANCO HOLDING S.A.;Ações Preferenciais;ITUB4;',
  '60.872.504/0001-23;2026-01-01;2;ITAU UNIBANCO HOLDING S.A.;Ações Preferenciais;ITUB4;',
  '60.872.504/0001-23;2026-01-01;2;ITAU UNIBANCO HOLDING S.A.;Ações Ordinárias;itub3;',
  '07.859.971/0001-30;2026-01-01;1;TAESA;Units;TAEE11;',
  '07.859.971/0001-30;2026-01-01;1;TAESA;Debêntures;TAEE17;',
  '11.111.111/0001-11;2026-01-01;1;X;Ações Ordinárias;NÃO HÁ;',
  '22.222.222/0001-22;2026-01-01;1;ANTIGA;Ações Ordinárias;OLDD3;2025-05-01',
].join('\n')

const FII = [
  'CNPJ_Fundo_Classe;Data_Referencia;Nome_Fundo_Classe;Codigo_ISIN',
  '97.521.225/0001-25;2026-10-01;MAXI RENDA;BRMXRFCTF013',
  '07.583.627/0001-61;2026-07-01;PENINSULA;BRXPMLCTF000',
  '28.757.546/0001-00;2026-10-01;XP MALLS;BRXPMLCTF000',
  '01.657.856/0001-05;2026-10-01;SCP;BRRTELCTF002',
  '43.862.625/0001-75;2026-10-01;BRC II;BRRTELCTF002',
  '33.333.333/0001-33;2026-10-01;RECIBO;BRHGLGR26M17',
].join('\n')

test('parseCvmCsv le latin1 e ";"', () => {
  const rows = parseCvmCsv(Buffer.from(FCA, 'latin1'))
  assert.equal(rows[0].Valor_Mobiliario, 'Ações Preferenciais')
  assert.equal(rows.length, 7)
})

test('normalizeCvmTicker descarta lixo e aceita B3SA3', () => {
  assert.equal(normalizeCvmTicker(' tgma3 '), 'TGMA3')
  assert.equal(normalizeCvmTicker('B3SA3'), 'B3SA3')
  for (const bad of ['NÃO HÁ', '00', 'LMED', 'N/A', '1545-8', '023175', '000000']) assert.equal(normalizeCvmTicker(bad), null)
})

test('buildEquityMap: maior versao, so acao/unit/bdr, encerrado marcado', () => {
  const m = buildEquityMap(parseCvmCsv(FCA))
  assert.deepEqual([...m.keys()].sort(), ['ITUB3', 'ITUB4', 'OLDD3', 'TAEE11'])
  assert.equal(m.get('ITUB4').cnpj, '60872504000123')
  assert.equal(m.get('TAEE11').kind, 'unit')
  assert.equal(m.get('OLDD3').status, 'encerrado')
})

test('buildFiiMap: mes mais recente decide; empate de CNPJ fica ambiguo; recibo ignorado', () => {
  const m = buildFiiMap(parseCvmCsv(FII))
  assert.equal(m.get('MXRF11').cnpj, '97521225000125')
  assert.equal(m.get('XPML11').cnpj, '28757546000100')
  assert.equal(m.get('RTEL11').status, 'ambiguo')
  assert.equal(m.get('RTEL11').cnpj, null)
  assert.equal(m.has('HGLG11'), false)
})

test('mergeAssetMaps: conflito entre fontes nao escolhe lado', () => {
  const e = new Map([['ABCD11', { ticker: 'ABCD11', cnpj: '1', kind: 'unit', status: 'ativo' }]])
  const f = new Map([['ABCD11', { ticker: 'ABCD11', cnpj: '2', kind: 'fii', status: 'ativo' }]])
  const m = mergeAssetMaps(e, f)
  assert.equal(m.get('ABCD11').status, 'ambiguo')
  assert.equal(m.get('ABCD11').cnpj, null)
})

function zipOf(files) {
  const locals = []; const central = []; let off = 0
  for (const [name, text] of Object.entries(files)) {
    const nameBuf = Buffer.from(name); const raw = Buffer.from(text, 'latin1'); const comp = deflateRawSync(raw)
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8)
    lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nameBuf.length, 26)
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(8, 10)
    ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(off, 42)
    locals.push(lh, nameBuf, comp); central.push(ch, nameBuf); off += 30 + nameBuf.length + comp.length
  }
  const cd = Buffer.concat(central); const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10)
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16)
  return Buffer.concat([...locals, cd, end])
}

test('readZipEntries extrai so os arquivos pedidos', () => {
  const zip = zipOf({ 'a_valor_mobiliario_2026.csv': FCA, 'b_outro.csv': 'x;y' })
  const out = readZipEntries(zip, (n) => n.includes('valor_mobiliario'))
  assert.deepEqual([...out.keys()], ['a_valor_mobiliario_2026.csv'])
  assert.equal(buildEquityMap(parseCvmCsv(out.get('a_valor_mobiliario_2026.csv'))).size, 4)
  assert.throws(() => readZipEntries(Buffer.from('nao e zip')), /zip invalido/)
})

test('classifyAssetType: sufixo 11 nunca decide sozinho', () => {
  const unit = { kind: 'unit', status: 'ativo', source: 'cvm-fca', referenceDate: '2026-01-01' }
  const fii = { kind: 'fii', status: 'ativo', source: 'cvm-fii-mensal', referenceDate: '2026-10-01' }
  assert.deepEqual(
    [classifyAssetType({ ticker: 'TAEE11', cvm: unit, quoteType: 'EQUITY' }).type, classifyAssetType({ ticker: 'TAEE11', cvm: unit }).confidence],
    ['unit', 'confirmado'])
  assert.equal(classifyAssetType({ ticker: 'MXRF11', cvm: fii, quoteType: 'MUTUALFUND' }).type, 'fii')
  assert.deepEqual(Object.values(classifyAssetType({ ticker: 'BOVA11', quoteType: 'ETF' })).slice(0, 2), ['etf', 'indicativo'])
  assert.equal(classifyAssetType({ ticker: 'ABCD11' }).type, 'desconhecido')
  assert.equal(classifyAssetType({ ticker: 'ABCD11', quoteType: 'EQUITY' }).type, 'desconhecido')
  assert.equal(classifyAssetType({ ticker: 'ABCD11', quoteType: 'MUTUALFUND' }).type, 'desconhecido')
  assert.equal(classifyAssetType({ ticker: 'XPTO11', cvm: { ...fii, status: 'ambiguo', kind: 'fii' } }).type, 'desconhecido')
  assert.equal(classifyAssetType({ ticker: 'TAEE11', cvm: unit, quoteType: 'ETF' }).type, 'desconhecido')
  assert.deepEqual(Object.values(classifyAssetType({ ticker: 'AAPL34' })).slice(0, 2), ['bdr', 'indicativo'])
})

test('evidencia: fim de negociacao antigo sem fim de listagem e dado inconsistente; linha ativa prevalece', async () => {
  const { closingFromFca } = await import('../server/cvmAssetMap.js')
  assert.equal(closingFromFca({ Data_Referencia: '2026-01-01', Data_Fim_Negociacao: '2021-09-10' }).closed, false) // RAIZ4
  assert.equal(closingFromFca({ Data_Referencia: '2026-01-01', Data_Fim_Negociacao: '2025-09-22' }).closed, true) // BRFS3
  assert.equal(closingFromFca({ Data_Referencia: '2026-01-01', Data_Fim_Negociacao: '2021-01-01', Data_Fim_Listagem: '2026-01-02' }).closed, true)
  const rows = parseCvmCsv([
    'CNPJ_Companhia;Data_Referencia;Versao;Nome_Empresarial;Valor_Mobiliario;Codigo_Negociacao;Data_Fim_Negociacao;Data_Fim_Listagem',
    '01.000.000/0001-01;2026-01-01;1;X;Ações Ordinárias;MIXD3;2021-01-01;2021-01-01',
    '01.000.000/0001-01;2026-01-01;1;X;Ações Ordinárias;MIXD3;;',
  ].join('\n'))
  assert.equal(buildEquityMap(rows).get('MIXD3').status, 'ativo')
})

test('evidencia: Categoria B encerra; negociacao encerrada aponta codigo da mesma classe; FII atrasado so ganha nota', async () => {
  const { buildEquityRegistry, buildCompanyStatus } = await import('../server/cvmAssetMap.js')
  const H = 'CNPJ_Companhia;Data_Referencia;Versao;Nome_Empresarial;Valor_Mobiliario;Codigo_Negociacao;Data_Fim_Negociacao;Data_Fim_Listagem'
  const current = parseCvmCsv([H,
    '02.000.000/0001-02;2026-01-01;1;COPEL;Ações Preferenciais;CPLE6;2025-11-10;2025-11-10',
    '02.000.000/0001-02;2026-01-01;1;COPEL;Ações Ordinárias;CPLE3;;',
    '03.000.000/0001-03;2026-01-01;1;SOBRA;Ações Ordinárias;IGTA3;;',
  ].join('\n'))
  const previous = [parseCvmCsv([H, '04.000.000/0001-04;2025-01-01;1;EDP;Ações Ordinárias;ENBR3;;'].join('\n'))]
  const companies = buildCompanyStatus(parseCvmCsv('CNPJ_CIA;SIT;CATEG_REG;DT_INI_CATEG\n03.000.000/0001-03;ATIVO;Categoria B;2022-03-10\n04.000.000/0001-04;ATIVO;Categoria B;2023-08-21\n02.000.000/0001-02;ATIVO;Categoria A;'))
  const reg = buildEquityRegistry({ current, previous, companies })
  assert.deepEqual([reg.get('CPLE6').status, reg.get('CPLE6').successors], ['encerrado', ['CPLE3']])
  assert.equal(reg.get('CPLE3').status, 'ativo')
  assert.equal(reg.get('IGTA3').status, 'encerrado')
  assert.match(reg.get('ENBR3').note, /Categoria B da CVM desde 2023-08-21/)
  const fii = buildFiiMap(parseCvmCsv([
    'CNPJ_Fundo_Classe;Data_Referencia;Nome_Fundo_Classe;Codigo_ISIN',
    '05.000.000/0001-05;2026-10-01;REF;BRREFFCTF001',
    '06.000.000/0001-06;2026-05-01;ATRASADO;BRATRSCTF001',
    '07.000.000/0001-07;2025-08-01;PARADO;BRPARDCTF001',
  ].join('\n')))
  assert.deepEqual([fii.get('ATRS11').status, fii.get('ATRS11').note], ['ativo', 'Ultimo informe mensal na CVM: 2026-05 (entrega atrasada)'])
  assert.equal(fii.get('PARD11').status, 'sem-registro-atual')
})
