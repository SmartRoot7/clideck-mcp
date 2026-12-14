const conversationalSearchWords = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'catalyst',
  'check', 'cisco', 'cli', 'command', 'commands', 'could', 'did', 'do',
  'does', 'exact',
  'for', 'from', 'give', 'how', 'i', 'if', 'in', 'inspect', 'increasing',
  'ios', 'is', 'it', 'may', 'mode', 'must', 'my', 'need', 'next', 'of', 'on',
  'or', 'our', 'please', 'provide', 'require', 'required', 'requires',
  'run', 'safe', 'should', 'state', 'tell', 'that', 'the', 'their',
  'then', 'this', 'to', 'use', 'using', 'want', 'what', 'when', 'where',
  'which', 'who', 'why', 'will', 'with', 'workflow', 'would', 'xe', 'you',
  'your'
])

function uniqueTokens(
  input: string,
  aliases: Readonly<Record<string, string>>,
): string[] {
  const tokens = input.toLowerCase().match(/[a-z0-9]+/g) ?? []
  return [...new Set(tokens.map((token) => aliases[token] ?? token))].filter(
    (token) =>
      token.length >= 2 &&
      (!/^[0-9]+$/.test(token) || token.length >= 3) &&
      !conversationalSearchWords.has(token),
  )
}

// Match at least three terms (all for shorter inputs). Split the required
// count between two halves so PostgreSQL needn't rank 56 expanded triples
// for every matching document in an eight-term search.
function relaxedQuery(tokens: string[], required = Math.min(3, tokens.length)): string {
  if (tokens.length === 1) return tokens[0]!
  if (required === 1) return `(${tokens.join(' | ')})`
  if (required === tokens.length) return `(${tokens.join(' & ')})`
  const middle = Math.floor(tokens.length / 2)
  const left = tokens.slice(0, middle)
  const right = tokens.slice(middle)
  const alternatives: string[] = []
  for (let n = Math.max(0, required - right.length); n <= Math.min(required, left.length); n++) {
    const parts = []
    if (n > 0) parts.push(relaxedQuery(left, n))
    if (n < required) parts.push(relaxedQuery(right, required - n))
    alternatives.push(`(${parts.join(' & ')})`)
  }
  return `(${alternatives.join(' | ')})`
}

export function buildSearchQueries(
  question: string,
  aliases: Readonly<Record<string, string>> = {},
) {
  const normalizedQuestion = question
    .replace(/<[^>]{1,80}>/g, ' ')
    .replace(/[<>{}[\]|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const rawTokens = uniqueTokens(normalizedQuestion, aliases)
  const fallbackTokens =
    normalizedQuestion.toLowerCase().match(/[a-z0-9]+/g) ?? []
  const tokens = (rawTokens.length > 0 ? rawTokens : fallbackTokens).slice(0, 8)
  const safeTokens = tokens.length > 0 ? tokens : ['clidecknomatch']
  const prefixTokens = safeTokens.map((token) => `${token}:*`)

  return {
    normalizedQuestion,
    // These are normalized, user-intent terms only. Callers can use them as
    // a deterministic relevance floor after candidate retrieval; the tsquery
    // strings below remain optimized for PostgreSQL FTS.
    tokens,
    strictTsQuery: prefixTokens.join(' & '),
    relaxedTsQuery: relaxedQuery(prefixTokens)
  }
}
