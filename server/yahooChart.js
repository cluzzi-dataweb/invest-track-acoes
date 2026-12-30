// Interpretacao pura das respostas do endpoint de grafico do Yahoo
// (/v8/finance/chart). Compartilhado por server/index.js (dev) e api/index.js (Vercel).

// null/ausente continua ausente: Number(null) === 0 falsearia volume e maxima.
function num(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function positive(value) {
  const n = num(value)
  return n !== null && n > 0 ? n : null
}

function toIso(unix) {
  const n = num(unix)
  return n !== null && n > 0 ? new Date(n * 1000).toISOString() : null
}

// Historico diario: { points: [{date, close, high, volume}], splits: [{date, numerator, denominator}],
// dividends: [{date, amount}] }. Proventos: data EX e valor bruto por acao/cota informados pelo Yahoo
// (sem data de pagamento e sem separar dividendo, JCP ou rendimento de FII).
// Os precos do Yahoo ja vem ajustados por desdobramento; a lista de eventos serve
// para ajustar valores guardados pelo usuario (ex.: maxima do trailing stop).
export function parseChartHistory(result) {
  if (!result || typeof result !== 'object') return { points: [], splits: [], dividends: [] }
  const timestamps = Array.isArray(result.timestamp) ? result.timestamp : []
  const quote = result?.indicators?.quote?.[0] ?? {}
  const closes = Array.isArray(quote.close) ? quote.close : []
  const highs = Array.isArray(quote.high) ? quote.high : []
  const volumes = Array.isArray(quote.volume) ? quote.volume : []

  const points = timestamps
    .map((unix, index) => ({
      date: toIso(unix),
      close: positive(closes[index]),
      high: positive(highs[index]),
      volume: num(volumes[index]),
    }))
    .filter((point) => point.date !== null && point.close !== null)

  const rawSplits = result?.events?.splits && typeof result.events.splits === 'object'
    ? Object.values(result.events.splits)
    : []
  const splits = rawSplits
    .map((e) => ({ date: toIso(e?.date), numerator: positive(e?.numerator), denominator: positive(e?.denominator) }))
    .filter((e) => e.date !== null && e.numerator !== null && e.denominator !== null)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))

  const rawDividends = result?.events?.dividends && typeof result.events.dividends === 'object'
    ? Object.values(result.events.dividends)
    : []
  const dividends = rawDividends
    .map((e) => ({ date: toIso(e?.date), amount: positive(e?.amount) }))
    .filter((e) => e.date !== null && e.amount !== null)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))

  return { points, splits, dividends }
}

// Cotacao a partir do grafico intradiario, sempre com o horario do proprio dado:
// 1) preco de mercado + regularMarketTime; 2) ultimo candle valido + seu horario;
// 3) fechamento anterior, MARCADO como tal (priceKind 'previous-close', sem horario).
// Nunca devolve o fechamento anterior disfarcado de preco atual.
export function parseChartQuote(ticker, result) {
  if (!result || typeof result !== 'object') return null
  const meta = result.meta ?? {}
  const timestamps = Array.isArray(result.timestamp) ? result.timestamp : []
  const closes = Array.isArray(result?.indicators?.quote?.[0]?.close) ? result.indicators.quote[0].close : []

  let price = positive(meta.regularMarketPrice)
  let time = price !== null ? toIso(meta.regularMarketTime) : null
  let priceKind = 'last-trade'

  if (price === null) {
    for (let i = closes.length - 1; i >= 0; i -= 1) {
      const close = positive(closes[i])
      if (close !== null) {
        price = close
        time = toIso(timestamps[i])
        break
      }
    }
  }

  if (price === null) {
    price = positive(meta.previousClose ?? meta.chartPreviousClose)
    time = null
    priceKind = 'previous-close'
  }

  if (price === null) return null

  return {
    ticker,
    name: String(meta.longName ?? meta.shortName ?? ticker),
    currency: String(meta.currency ?? 'BRL'),
    regularMarketPrice: price,
    regularMarketChangePercent: Number(meta.regularMarketChangePercent ?? 0),
    regularMarketTime: time,
    priceKind,
  }
}
