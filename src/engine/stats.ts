/**
 * Numbers for the knowledge dashboard (design spec §7). Pure functions over
 * saved progress, so they are easy to test and cheap to recompute on render.
 */
import type { Question } from '../content/schema.js'
import { addDays, type DayString } from './dates.js'
import { isMastered, type ItemProgress } from './leitner.js'

export interface DayActivity {
  day: DayString
  answered: number
  correct: number
}

/**
 * One entry per day for the last `days` days, oldest first, ending today.
 * Days without play are included with zeros so the chart has no gaps.
 */
export function dailyActivity(
  history: Readonly<Record<DayString, { answered: number; correct: number }>>,
  today: DayString,
  days = 30,
): DayActivity[] {
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(today, i - (days - 1))
    const d = history[day]
    return { day, answered: d?.answered ?? 0, correct: d?.correct ?? 0 }
  })
}

/** Accuracy over a set of days, 0–1, or undefined when nothing was answered. */
export function accuracyOf(activity: readonly DayActivity[]): number | undefined {
  const answered = activity.reduce((n, d) => n + d.answered, 0)
  if (answered === 0) return undefined
  return activity.reduce((n, d) => n + d.correct, 0) / answered
}

export interface Coverage {
  total: number
  /** Questions answered at least once. */
  seen: number
  /** Questions in the top Leitner box. */
  mastered: number
}

/** How much of the bank the player has seen and mastered. Removed questions are ignored. */
export function coverage(
  questions: readonly Question[],
  items: Readonly<Record<string, ItemProgress>>,
): Coverage {
  let seen = 0
  let mastered = 0
  for (const q of questions) {
    const p = items[q.id]
    if (p && p.seen > 0) seen++
    if (isMastered(p)) mastered++
  }
  return { total: questions.length, seen, mastered }
}
