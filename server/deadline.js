const TIMED_OUT = Symbol('timeout')

// Executa fn(item) em paralelo (workers) ate o prazo. Depois do prazo nenhum item novo comeca e
// a chamada em andamento e abandonada (o resultado tardio e descartado). Devolve so o que
// terminou a tempo: item sem resultado fica de fora (quem chama trata como pendente).
export async function mapWithDeadline(items, fn, { timeoutMs, workers = 4, now = () => Date.now() } = {}) {
  const out = new Map()
  const deadline = now() + Math.max(0, Number(timeoutMs) || 0)
  const queue = [...items]
  let closed = false
  const worker = async () => {
    while (queue.length && !closed) {
      const left = deadline - now()
      if (left <= 0) break
      const item = queue.shift()
      let timer
      const late = new Promise((resolve) => { timer = setTimeout(() => resolve(TIMED_OUT), left) })
      try {
        const value = await Promise.race([Promise.resolve().then(() => fn(item)), late])
        if (value !== TIMED_OUT && !closed) out.set(item, value)
      } catch {
        // falha de um item nao interrompe os outros; fica pendente
      } finally {
        clearTimeout(timer)
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, workers) }, worker))
  closed = true
  return out
}
