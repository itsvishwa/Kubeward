/**
 * Daily streak: consecutive days with at least one completed level or review
 * session (design spec §5).
 */
import { daysBetween, type DayString } from './dates.js'

export interface Streak {
  /** Current run of consecutive days. */
  current: number
  /** Best run ever. */
  best: number
  /** Last day that counted, or undefined if never played. */
  lastDay: DayString | undefined
}

export const EMPTY_STREAK: Streak = { current: 0, best: 0, lastDay: undefined }

/**
 * Records activity on `today`. Playing twice on one day changes nothing;
 * playing the next day extends the streak; a gap of 2+ days restarts it at 1.
 */
export function recordActivity(streak: Streak, today: DayString): Streak {
  if (streak.lastDay === today) return streak

  const gap = streak.lastDay === undefined ? Infinity : daysBetween(streak.lastDay, today)
  const current = gap === 1 ? streak.current + 1 : 1
  return { current, best: Math.max(streak.best, current), lastDay: today }
}

/**
 * The streak as it should be *displayed* today: it is still alive today if the
 * player played yesterday, and shows 0 once a full day has been missed.
 */
export function displayedStreak(streak: Streak, today: DayString): number {
  if (streak.lastDay === undefined) return 0
  return daysBetween(streak.lastDay, today) <= 1 ? streak.current : 0
}
