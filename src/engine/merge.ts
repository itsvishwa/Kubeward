/**
 * Merging two saves into one, for cloud sync.
 *
 * When a player signs in, the progress in their browser and the progress in
 * their account are merged, and after that every sync merges again. So the
 * merge must never lose anything either side earned, and merging the same
 * saves again must change nothing (it is idempotent: merge(a, a) equals a).
 * That is why totals take the larger value instead of adding up: adding would
 * count the same answers twice on every sync.
 *
 * Pure functions, shared by the game and the server.
 */
import type { BadgeId } from './badges.js'
import { daysBetween, type DayString } from './dates.js'
import type { ItemProgress } from './leitner.js'
import type { DayStats, LevelProgress, SaveData } from './progress.js'
import type { Streak } from './streak.js'

/** Merge two saves, keeping the best of both. */
export function mergeSaves(a: SaveData, b: SaveData): SaveData {
  return {
    version: a.version,
    xp: Math.max(a.xp, b.xp),
    items: mergeRecords(a.items, b.items, newerItem),
    levels: mergeRecords(a.levels, b.levels, bestLevel),
    streak: mergeStreaks(a.streak, b.streak),
    badges: mergeBadges(a.badges, b.badges),
    stats: {
      answered: Math.max(a.stats.answered, b.stats.answered),
      correct: Math.max(a.stats.correct, b.stats.correct),
      commandCorrect: Math.max(a.stats.commandCorrect, b.stats.commandCorrect),
      reviewSessions: Math.max(a.stats.reviewSessions, b.stats.reviewSessions),
      secondsPlayed: Math.max(a.stats.secondsPlayed, b.stats.secondsPlayed),
      bestCombo: Math.max(a.stats.bestCombo, b.stats.bestCombo),
      history: mergeRecords(a.stats.history, b.stats.history, busierDay),
    },
  }
}

/** Every key from both records; where both have one, `pick` decides. */
function mergeRecords<K extends string, V>(
  a: Partial<Record<K, V>>,
  b: Partial<Record<K, V>>,
  pick: (x: V, y: V) => V,
): Record<K, V> {
  const out = { ...a } as Record<K, V>
  for (const [key, value] of Object.entries(b) as [K, V][]) {
    const mine = out[key]
    out[key] = mine === undefined ? value : pick(mine, value)
  }
  return out
}

/** A question's state: the one answered most recently (then the one seen more). */
function newerItem(x: ItemProgress, y: ItemProgress): ItemProgress {
  const gap = daysBetween(x.lastSeen, y.lastSeen)
  if (gap > 0) return y
  if (gap < 0) return x
  return y.seen > x.seen ? y : x
}

/** A stage: cleared if cleared anywhere, with the best result from either. */
function bestLevel(x: LevelProgress, y: LevelProgress): LevelProgress {
  return {
    cleared: x.cleared || y.cleared,
    bestStars: Math.max(x.bestStars, y.bestStars),
    bestAccuracy: Math.max(x.bestAccuracy, y.bestAccuracy),
    plays: Math.max(x.plays, y.plays),
  }
}

/** One day of the activity chart: the busier record of that day. */
function busierDay(x: DayStats, y: DayStats): DayStats {
  return { answered: Math.max(x.answered, y.answered), correct: Math.max(x.correct, y.correct) }
}

/** The current run comes from whichever played last; the best run is the best of both. */
function mergeStreaks(x: Streak, y: Streak): Streak {
  const best = Math.max(x.best, y.best)
  if (!x.lastDay) return { ...y, best }
  if (!y.lastDay) return { ...x, best }
  const gap = daysBetween(x.lastDay, y.lastDay)
  const latest = gap > 0 ? y : gap < 0 ? x : y.current > x.current ? y : x
  return { ...latest, best }
}

/** Every badge from both, each with the earlier day it was earned. */
function mergeBadges(
  x: Partial<Record<BadgeId, DayString>>,
  y: Partial<Record<BadgeId, DayString>>,
): Partial<Record<BadgeId, DayString>> {
  return mergeRecords(x, y, (p, q) => (daysBetween(p, q) < 0 ? q : p))
}
