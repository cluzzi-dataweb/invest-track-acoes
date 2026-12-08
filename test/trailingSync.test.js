import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergePayloads, mergeBeforePush, mergeTrailingState } from '../lib/cloudSync.js'
import { isTrailingReliable } from '../lib/trailing.js'

// F1.1: conflitos de sincronizacao do trailing entre dispositivos.
const S1 = '2026-11-01T10:00:00.000Z' // ativacao original
const S2 = '2026-12-08T15:00:00.000Z' // reativacao
const asset = (over = {}) => ({ id: 'a1', ticker: 'WEGE3', quantity: 100, avgPrice: 38, trailingStop: 10, trailingSince: S1, updatedAt: '2026-11-01T10:00:00.000Z', ...over })
const meta = (status, value, updatedAt, over = {}) => ({ status, value, since: S1, updatedAt, checkedAt: updatedAt, ...over })
const side = (high, m, audit = []) => ({ trailingHighs: high === undefined ? {} : { WEGE3: high }, trailingMeta: m ? { WEGE3: m } : {}, trailingAudit: audit })
const reliable = (r) => isTrailingReliable(r.trailingMeta.WEGE3, r.trailingHighs.WEGE3)

test('dois dispositivos atualizando a mesma protecao: fica a maior maxima (nunca regride)', () => {
  const a = side(85, meta('verified', 85, '2026-12-08T12:00:00.000Z'))
  const b = side(83, meta('verified', 83, '2026-12-08T14:00:00.000Z')) // mais recente, mas menor
  const r = mergeTrailingState([asset()], a, b)
  assert.equal(r.trailingHighs.WEGE3, 85)
  assert.equal(r.trailingMeta.WEGE3.value, 85)
  assert.ok(reliable(r))
})

test('dispositivo desatualizado sincronizando depois nao apaga a correcao manual mais recente', () => {
  const cloud = { portfolio: [asset()], ...side(52.99, meta('manual', 52.99, '2026-12-08T13:00:00.000Z', { origin: 'usuario' })) }
  // Aparelho parado desde antes: maxima 38 suspeita; revalidou depois (checkedAt novo) sem mudar nada.
  const stale = { portfolio: [asset()], ...side(38, meta('suspect', 38, '2026-12-01T10:00:00.000Z', { checkedAt: '2026-12-08T16:00:00.000Z' })) }
  const pushed = mergeBeforePush(stale, cloud, '2026-12-01T10:00:00.000Z')
  assert.equal(pushed.trailingHighs.WEGE3, 52.99)
  assert.equal(pushed.trailingMeta.WEGE3.status, 'manual')
})

test('maxima alterada enquanto outro dispositivo estava offline: ao voltar, prevalece a confiavel', () => {
  const online = side(90, meta('verified', 90, '2026-12-08T15:00:00.000Z'))
  const offline = side(80, meta('verified', 80, '2026-12-05T15:00:00.000Z'))
  const r = mergeBeforePush({ portfolio: [asset()], ...offline }, { portfolio: [asset()], ...online }, '2026-12-05T15:00:00.000Z')
  assert.equal(r.trailingHighs.WEGE3, 90)
})

test('desativar e reativar o trailing: maxima da ativacao anterior nunca volta', () => {
  const reactivated = asset({ trailingSince: S2, updatedAt: S2 })
  const cloud = { portfolio: [asset()], ...side(100, meta('verified', 100, '2026-12-01T10:00:00.000Z')) }
  const local = { portfolio: [reactivated], ...side(undefined, null) }
  const r = mergeBeforePush(local, cloud, '2026-12-01T10:00:00.000Z')
  assert.equal(r.portfolio[0].trailingSince, S2)
  assert.equal(r.trailingHighs.WEGE3, undefined)
  assert.equal(r.trailingMeta.WEGE3, undefined)
  // Registro legado (sem identidade) anterior a reativacao tambem nao volta.
  const legacy = mergeTrailingState([reactivated], local, side(100, { status: 'verified', value: 100, checkedAt: '2026-12-01T10:00:00.000Z' }))
  assert.equal(legacy.trailingHighs.WEGE3, undefined)
})

test('mudar a porcentagem mantem a maxima (mesma ativacao); o limite e recalculado pela nova %', () => {
  const edited = asset({ trailingStop: 12, updatedAt: '2026-12-08T15:00:00.000Z' })
  const r = mergeBeforePush({ portfolio: [edited], ...side(60, meta('verified', 60, '2026-12-08T10:00:00.000Z')) },
    { portfolio: [asset()], ...side(60, meta('verified', 60, '2026-12-08T10:00:00.000Z')) }, '2026-12-08T10:00:00.000Z')
  assert.equal(r.portfolio[0].trailingStop, 12)
  assert.equal(r.trailingHighs.WEGE3, 60)
})

test('correcao manual de maxima antes invalida vence a validacao suspeita mais antiga', () => {
  const r = mergeTrailingState([asset()],
    side(38, meta('suspect', 38, '2026-12-08T10:00:00.000Z')),
    side(52.99, meta('manual', 52.99, '2026-12-08T09:00:00.000Z', { origin: 'usuario' })))
  // A manual e confiavel: confiavel sempre vence suspeita da mesma ativacao.
  assert.equal(r.trailingHighs.WEGE3, 52.99)
  assert.equal(r.trailingMeta.WEGE3.origin, 'usuario')
})

test('VALE3/WEGE3 sem evidencia continuam em revisao: o merge nunca confirma sozinho', () => {
  const vale = asset({ ticker: 'VALE3', trailingSince: undefined, trailingStop: 8 })
  const sides = [70, 70].map((h, i) => ({ trailingHighs: { VALE3: h }, trailingMeta: { VALE3: { status: i ? 'unverified' : 'suspect', value: h, updatedAt: `2026-12-0${i + 1}T10:00:00.000Z` } } }))
  const r = mergeTrailingState([vale], sides[0], sides[1])
  assert.equal(isTrailingReliable(r.trailingMeta.VALE3, r.trailingHighs.VALE3), false)
})

test('auditoria preservada: uniao por id, sem duplicar', () => {
  const r = mergeTrailingState([asset()], side(60, meta('verified', 60, 'x'), [{ id: 'l1', at: '2026-12-08' }, { id: 'c1', at: '2026-12-07' }]), side(60, meta('verified', 60, 'x'), [{ id: 'c1', at: '2026-12-07' }]))
  assert.deepEqual(r.trailingAudit.map((a) => a.id), ['l1', 'c1'])
})

test('envio: ativo adicionado em outro aparelho e mantido; ativo removido aqui nao ressuscita', () => {
  const lastSync = '2026-12-08T10:00:00.000Z'
  const cloud = { portfolio: [asset(), asset({ id: 'n', ticker: 'BBAS3', createdAt: '2026-12-08T11:00:00.000Z', updatedAt: undefined }), asset({ id: 'd', ticker: 'ITSA4', updatedAt: '2026-12-01T00:00:00.000Z' })] }
  const local = { portfolio: [asset()] } // ITSA4 removido aqui depois do ultimo envio
  const r = mergeBeforePush(local, cloud, lastSync)
  assert.deepEqual(r.portfolio.map((a) => a.ticker).sort(), ['BBAS3', 'WEGE3'])
  // Sem registro de ultima sincronizacao (ex.: pagina recarregada): nada da nuvem e descartado.
  assert.equal(mergeBeforePush(local, cloud, null).portfolio.length, 3)
})

test('login (mergePayloads) usa as mesmas regras de identidade da protecao', () => {
  const local = { portfolio: [asset({ trailingSince: S2, updatedAt: S2 })], ...side(undefined, null) }
  const cloud = { portfolio: [asset()], ...side(100, meta('verified', 100, '2026-12-01T10:00:00.000Z')) }
  const m = mergePayloads(local, cloud)
  assert.equal(m.trailingHighs.WEGE3, undefined)
})

// --- Etapa 1 (pre-publicacao) ---
import { mergeDeletions, applyDeletions } from '../lib/cloudSync.js'

test('correcao manual para BAIXO nao e anulada por maxima antiga maior', () => {
  const corrected = side(80, meta('manual', 80, '2026-12-08T12:00:00.000Z', { origin: 'usuario', correctedAt: '2026-12-08T12:00:00.000Z' }))
  const oldHigher = side(90, meta('verified', 90, '2026-12-08T10:00:00.000Z'))
  for (const [a, b] of [[corrected, oldHigher], [oldHigher, corrected]]) {
    const r = mergeTrailingState([asset()], a, b)
    assert.equal(r.trailingHighs.WEGE3, 80)
  }
})

test('depois da correcao, subida automatica vale; maxima anterior a correcao continua fora', () => {
  // A corrigiu para 80 as 12h e depois o preco subiu a 82 (correctedAt levado adiante).
  const a = side(82, meta('verified', 82, '2026-12-08T14:00:00.000Z', { correctedAt: '2026-12-08T12:00:00.000Z' }))
  const b = side(90, meta('verified', 90, '2026-12-08T10:00:00.000Z'))
  assert.equal(mergeTrailingState([asset()], b, a).trailingHighs.WEGE3, 82)
  // Subida real depois da correcao, em outro aparelho, vence (maior e posterior).
  const c = side(84, meta('verified', 84, '2026-12-08T15:00:00.000Z', { correctedAt: '2026-12-08T12:00:00.000Z' }))
  assert.equal(mergeTrailingState([asset()], a, c).trailingHighs.WEGE3, 84)
})

test('maxima antes confiavel e depois invalidada nao ressuscita pela sincronizacao', () => {
  const stale = side(90, meta('verified', 90, '2026-12-08T10:00:00.000Z'))
  const invalidated = side(90, meta('suspect', 90, '2026-12-08T12:00:00.000Z'))
  for (const [x, y] of [[stale, invalidated], [invalidated, stale]]) {
    const r = mergeTrailingState([asset()], x, y)
    assert.equal(isTrailingReliable(r.trailingMeta.WEGE3, r.trailingHighs.WEGE3), false)
  }
  // Revalidada depois (mais nova que a invalidacao): volta a valer.
  const revalidated = side(90, meta('manual', 90, '2026-12-08T13:00:00.000Z', { correctedAt: '2026-12-08T13:00:00.000Z' }))
  assert.ok(reliable(mergeTrailingState([asset()], invalidated, revalidated)))
})

test('posicao excluida nao reaparece: aparelho desatualizado, recarga da pagina e login', () => {
  const deletedAt = '2026-12-08T12:00:00.000Z'
  const itsa = asset({ id: 'd', ticker: 'ITSA4', updatedAt: '2026-12-01T00:00:00.000Z' })
  // Aparelho B (desatualizado) ainda tem ITSA4; a nuvem tem a exclusao feita em A.
  const cloud = { portfolio: [asset()], portfolioDeletions: { ITSA4: deletedAt } }
  const stale = { portfolio: [asset(), itsa] }
  const pushed = mergeBeforePush(stale, cloud, null)
  assert.deepEqual(pushed.portfolio.map((x) => x.ticker), ['WEGE3'])
  assert.equal(pushed.portfolioDeletions.ITSA4, deletedAt)
  // Excluido aqui e pagina recarregada antes de sincronizar (lastSync desconhecido).
  const here = mergeBeforePush({ portfolio: [asset()], portfolioDeletions: { ITSA4: deletedAt } }, { portfolio: [asset(), itsa] }, null)
  assert.deepEqual(here.portfolio.map((x) => x.ticker), ['WEGE3'])
  // Login (mergePayloads) tambem respeita.
  assert.deepEqual(mergePayloads(stale, cloud).portfolio.map((x) => x.ticker), ['WEGE3'])
})

test('recadastrar ou editar depois da exclusao vence a exclusao (dado novo nao se perde)', () => {
  const del = { ITSA4: '2026-12-08T12:00:00.000Z' }
  const readded = asset({ id: 'n', ticker: 'ITSA4', createdAt: '2026-12-08T13:00:00.000Z', updatedAt: '2026-12-08T13:00:00.000Z' })
  assert.equal(applyDeletions([readded], del).length, 1)
  const r = mergeBeforePush({ portfolio: [readded] }, { portfolio: [], portfolioDeletions: del }, '2026-12-08T11:00:00.000Z')
  assert.deepEqual(r.portfolio.map((x) => x.ticker), ['ITSA4'])
})

test('exclusoes: uniao pela data mais recente, ignora lixo', () => {
  const m = mergeDeletions({ itsa4: '2026-12-01T00:00:00Z', X: 'nao-e-data' }, { ITSA4: '2026-12-05T00:00:00.000Z' })
  assert.deepEqual(m, { ITSA4: '2026-12-05T00:00:00.000Z' })
})
