export interface Quote {
  text: string
  author: string
}

const fallback: Quote = {
  text: 'The secret of getting ahead is getting started.',
  author: 'Mark Twain',
}

export async function fetchQuote(): Promise<Quote> {
  try {
    const response = await fetch('https://zenquotes.io/api/random', {
      signal: AbortSignal.timeout(5000),
    })

    if (!response.ok) return fallback

    const quotes = (await response.json()) as Array<{ q?: string; a?: string }>
    const quote = quotes[0]

    if (!quote?.q) return fallback

    return {
      text: quote.q,
      author: quote.a || 'Unknown',
    }
  } catch {
    return fallback
  }
}
