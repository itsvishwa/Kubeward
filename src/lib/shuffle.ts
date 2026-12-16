/**
 * Fisher–Yates shuffle. Returns a new array; the input is not modified.
 * `random` is injectable so tests can make the order deterministic.
 */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/**
 * Shuffles, but never returns the original order when there are 2+ distinct
 * items. Used for "put the steps in order" questions, where an already-solved
 * puzzle would be a free point.
 */
export function shuffleChanged<T>(items: readonly T[], random: () => number = Math.random): T[] {
  if (new Set(items).size < 2) return [...items]
  for (let attempt = 0; attempt < 10; attempt++) {
    const out = shuffle(items, random)
    if (out.some((item, i) => item !== items[i])) return out
  }
  // Extremely unlikely fallback: rotate by one, which always changes the order.
  return [...items.slice(1), items[0]!]
}
