/**
 * Player ranks (design spec §5): titles built on Kubernetes object names,
 * from Pod Cadet up to Cluster Warden.
 *
 * Thresholds are set so that one full pass through ~300 questions (about
 * 6,000 XP with typical combos) reaches the top rank, with no grinding needed.
 */

export interface Rank {
  name: string
  /** XP needed to reach this rank. */
  minXp: number
}

export const RANKS: readonly Rank[] = [
  { name: 'Pod Cadet', minXp: 0 },
  { name: 'Replica Ranger', minXp: 300 },
  { name: 'Deploy Captain', minXp: 1000 },
  { name: 'Node Sentinel', minXp: 2200 },
  { name: 'Control Marshal', minXp: 4000 },
  { name: 'Cluster Warden', minXp: 6000 },
]

export interface RankStatus {
  rank: Rank
  /** The next rank, or undefined at the top. */
  next: Rank | undefined
  /** Progress from the current rank to the next, 0–1 (1 at the top rank). */
  progress: number
}

/** Rank and progress for a total XP amount. */
export function rankFor(xp: number): RankStatus {
  let index = 0
  for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i]!.minXp) index = i

  const rank = RANKS[index]!
  const next = RANKS[index + 1]
  const progress = next ? (xp - rank.minXp) / (next.minXp - rank.minXp) : 1
  return { rank, next, progress }
}
