/**
 * Command matching: is a typed command equivalent to any accepted answer?
 * If not, which accepted answer was closest, and what was missing or extra?
 */
import { commandKey, commandTokens, normalizeCommand, type NormalizeOptions } from './normalize.js'
import { TokenizeError } from './tokenize.js'

export interface CommandMatchResult {
  correct: boolean
  /** The accepted answer (as written by the question author) closest to the input. */
  closest: string
  /** Canonical tokens the closest answer has but the input lacks. */
  missing: string[]
  /** Canonical tokens the input has but the closest answer lacks. */
  extra: string[]
  /**
   * True when the input has the right tokens in the wrong order (e.g. swapped
   * positional arguments). Only meaningful when `correct` is false.
   */
  orderMismatch: boolean
  /** Set when the input could not be parsed, e.g. an unclosed quote. */
  parseError?: string
}

/**
 * Checks `input` against the accepted answers.
 * @param accepted at least one accepted command; all are equally correct.
 */
export function matchCommand(
  input: string,
  accepted: readonly string[],
  options: NormalizeOptions = {},
): CommandMatchResult {
  if (accepted.length === 0) throw new Error('matchCommand needs at least one accepted answer')

  let typed
  try {
    typed = normalizeCommand(input, options)
  } catch (error) {
    if (!(error instanceof TokenizeError)) throw error
    return {
      correct: false,
      closest: accepted[0]!,
      missing: [],
      extra: [],
      orderMismatch: false,
      parseError: error.message,
    }
  }

  const typedKey = commandKey(typed)
  const typedTokens = commandTokens(typed)

  let best: CommandMatchResult | undefined
  let bestDistance = Infinity

  for (const answer of accepted) {
    const expected = normalizeCommand(answer, options)
    if (commandKey(expected) === typedKey) {
      return { correct: true, closest: answer, missing: [], extra: [], orderMismatch: false }
    }

    const { missing, extra } = multisetDiff(commandTokens(expected), typedTokens)
    const distance = missing.length + extra.length
    if (distance < bestDistance) {
      bestDistance = distance
      best = {
        correct: false,
        closest: answer,
        missing,
        extra,
        // Same tokens but not equal means the order of something differs.
        orderMismatch: distance === 0,
      }
    }
  }

  return best!
}

/**
 * Multiset difference of two token lists: which tokens `expected` has that
 * `actual` doesn't (missing), and the reverse (extra). Order is ignored.
 */
export function multisetDiff(
  expected: readonly string[],
  actual: readonly string[],
): { missing: string[]; extra: string[] } {
  const counts = new Map<string, number>()
  for (const t of actual) counts.set(t, (counts.get(t) ?? 0) + 1)

  const missing: string[] = []
  for (const t of expected) {
    const n = counts.get(t) ?? 0
    if (n > 0) counts.set(t, n - 1)
    else missing.push(t)
  }

  const extra: string[] = []
  for (const t of actual) {
    const n = counts.get(t) ?? 0
    if (n > 0) {
      extra.push(t)
      counts.set(t, n - 1)
    }
  }
  return { missing, extra }
}
