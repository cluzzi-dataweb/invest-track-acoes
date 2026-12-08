// Copia de seguranca no servidor: antes da PRIMEIRA gravacao de cada conta em cada versao
// publicada (deploy), guarda o estado atual da nuvem dela numa linha propria da mesma
// tabela ("snapshot:<chave>:<deploy>"). Nao e exposta por nenhuma rota; serve para
// recuperar dados se uma versao nova gravar algo errado. Uma copia por conta por deploy.
// Falha ao copiar nunca bloqueia a gravacao (a copia no aparelho continua existindo).

export function snapshotKey(key, deployTag) {
  return `snapshot:${key}:${deployTag}`
}

export function createCloudSnapshotter({ read, write, deployTag, log = () => {} }) {
  const done = new Set()
  return async function snapshotBeforeWrite(key) {
    if (!deployTag || done.has(key)) return 'skip'
    try {
      const target = snapshotKey(key, deployTag)
      if (await read(target)) {
        done.add(key)
        return 'exists'
      }
      const current = await read(key)
      if (current && current.data && typeof current.data === 'object') {
        await write(target, { snapshotOf: key, deployTag, takenAt: new Date().toISOString(), sourceUpdatedAt: current.updatedAt ?? null, data: current.data })
        done.add(key)
        return 'saved'
      }
      done.add(key)
      return 'empty'
    } catch (error) {
      log(error)
      return 'error'
    }
  }
}
