/**
 * A small shell-like tokenizer for typed commands.
 *
 * It understands just enough shell for CKA answers: whitespace splitting,
 * single/double quotes, backslash escapes, and the operators `|`, `||`, `&&`,
 * `;`, `>` and `>>` (with or without surrounding spaces). It does not expand
 * variables or globs: nothing is ever executed.
 */

export type Token = { kind: 'word'; value: string } | { kind: 'op'; value: string }

export class TokenizeError extends Error {}

/** Operators, longest first so `||` wins over `|` and `>>` over `>`. */
const OPERATORS = ['&&', '||', '>>', '|', ';', '>'] as const

/**
 * Splits a command line into words and operators.
 * @throws TokenizeError on an unclosed quote or a trailing backslash.
 */
export function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let word = ''
  // Tracks whether we're inside a word even if it is empty so far, so that `''`
  // still produces an (empty) word.
  let inWord = false
  let i = 0

  const flush = () => {
    if (inWord) tokens.push({ kind: 'word', value: word })
    word = ''
    inWord = false
  }

  while (i < input.length) {
    const ch = input[i]!

    if (/\s/.test(ch)) {
      flush()
      i++
      continue
    }

    const op = OPERATORS.find((o) => input.startsWith(o, i))
    if (op) {
      flush()
      tokens.push({ kind: 'op', value: op })
      i += op.length
      continue
    }

    if (ch === "'") {
      // Single quotes: everything is literal until the next single quote.
      const end = input.indexOf("'", i + 1)
      if (end === -1) throw new TokenizeError('Unclosed single quote')
      word += input.slice(i + 1, end)
      inWord = true
      i = end + 1
      continue
    }

    if (ch === '"') {
      // Double quotes: literal except for backslash-escaped " and \.
      i++
      inWord = true
      let closed = false
      while (i < input.length) {
        const c = input[i]!
        if (c === '\\' && (input[i + 1] === '"' || input[i + 1] === '\\')) {
          word += input[i + 1]
          i += 2
        } else if (c === '"') {
          closed = true
          i++
          break
        } else {
          word += c
          i++
        }
      }
      if (!closed) throw new TokenizeError('Unclosed double quote')
      continue
    }

    if (ch === '\\') {
      if (i + 1 >= input.length) throw new TokenizeError('Trailing backslash')
      word += input[i + 1]
      inWord = true
      i += 2
      continue
    }

    word += ch
    inWord = true
    i++
  }

  flush()
  return tokens
}
