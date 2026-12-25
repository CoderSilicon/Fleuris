export default defineEventHandler(async () => {
  const fallback = {
    text: 'The secret of getting ahead is getting started.',
    author: 'Mark Twain',
  }

  try {
    const quotes = await $fetch<Array<{ q?: string; a?: string }>>(
      'https://zenquotes.io/api/random',
      { timeout: 5000 },
    )

    const quote = quotes[0]
    if (!quote?.q) return fallback

    return {
      text: quote.q,
      author: quote.a || 'Unknown',
    }
  } catch {
    return fallback
  }
})
