/**
 * Spaced repetition with a Leitner system (design spec §6).
 *
 * Every question has a box from 0 to 5. Getting it right moves it up a box,
 * which makes it come back later; getting it wrong sends it back to box 0.
 * Box 5 counts as "mastered".
 *
 * Graded answers are turned into a rating:
 *   wrong answer            → again (box 0)
 *   correct but used a hint → hard  (stay in the same box)
 *   correct                 → good  (+1 box)
 * The `easy` rating (+2 boxes) is kept for the scheduler, though no answer
 * produces it now that every question is graded by the game.
 */
import { addDays, type DayString } from './dates.js'

export type Rating = 'again' | 'hard' | 'good' | 'easy'

export const MAX_BOX = 5

/** Days until the next review, indexed by box. Box 0 is due again the same day. */
export const BOX_INTERVAL_DAYS = [0, 1, 2, 4, 8, 16] as const

/** Saved learning state for one question. */
export interface ItemProgress {
  box: number
  /** Next day this item is due for review. */
  due: DayString
  /** Total times answered, and times answered correctly. */
  seen: number
  correct: number
  lastSeen: DayString
}

/** Turns a graded answer into a rating. */
export function ratingForAnswer(correct: boolean, usedHint: boolean): Rating {
  if (!correct) return 'again'
  return usedHint ? 'hard' : 'good'
}

/** Box after applying a rating to the current box. */
export function nextBox(box: number, rating: Rating): number {
  switch (rating) {
    case 'again':
      return 0
    case 'hard':
      // A hard recall still proves the item was learned at least once.
      return Math.max(box, 1)
    case 'good':
      return Math.min(box + 1, MAX_BOX)
    case 'easy':
      return Math.min(box + 2, MAX_BOX)
  }
}

/**
 * Applies a rating to an item's progress and schedules its next review.
 * @param prev the item's progress, or undefined if it has never been answered.
 */
export function review(
  prev: ItemProgress | undefined,
  rating: Rating,
  today: DayString,
): ItemProgress {
  const box = nextBox(prev?.box ?? 0, rating)
  return {
    box,
    due: addDays(today, BOX_INTERVAL_DAYS[box]!),
    seen: (prev?.seen ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (rating === 'again' ? 0 : 1),
    lastSeen: today,
  }
}

/** True if a seen item should be reviewed today. Unseen items are never "due"; they are new. */
export function isDue(progress: ItemProgress | undefined, today: DayString): boolean {
  return progress !== undefined && progress.due <= today
}

export function isMastered(progress: ItemProgress | undefined): boolean {
  return (progress?.box ?? 0) >= MAX_BOX
}

/**
 * Builds today's review queue: due items, most-forgotten (lowest box) first,
 * then the longest overdue.
 */
export function reviewQueue(
  progress: Readonly<Record<string, ItemProgress>>,
  today: DayString,
  limit = 20,
): string[] {
  return Object.entries(progress)
    .filter(([, p]) => isDue(p, today))
    .sort(([, a], [, b]) => a.box - b.box || a.due.localeCompare(b.due))
    .slice(0, limit)
    .map(([id]) => id)
}
