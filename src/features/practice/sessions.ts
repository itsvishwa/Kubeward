/**
 * Builders for Practice and Review sessions (design spec §4).
 *
 * - Practice: any domain / topic / format, no hearts, no timer. Questions the
 *   player knows least (lowest Leitner box, unseen first) come first, so
 *   practice time goes where it helps most.
 * - Review: the spaced-repetition queue of questions due today.
 */
import { QUESTIONS } from '@/content/bank'
import { REGIONS, type DomainId } from '@/content/regions'
import { QUESTION_FORMATS, type Question, type QuestionFormat } from '@/content/schema'
import { topicName } from '@/content/topics'
import type { DayString } from '@/engine/dates'
import { reviewQueue, type ItemProgress } from '@/engine/leitner'
import { shuffle } from '@/lib/shuffle'
import type { SessionDef } from '../level/levels'

export const PRACTICE_COUNTS = [5, 10, 20] as const
export const REVIEW_LIMIT = 20

export interface PracticeFilter {
  domain: DomainId | 'all'
  topic: string | 'all'
  format: QuestionFormat | 'all'
  count: number
}

export const DEFAULT_FILTER: PracticeFilter = {
  domain: 'all',
  topic: 'all',
  format: 'all',
  count: 10,
}

/** Questions matching a filter (ignores count). */
export function matchingQuestions(
  filter: PracticeFilter,
  questions: readonly Question[] = QUESTIONS,
): Question[] {
  return questions.filter(
    (q) =>
      (filter.domain === 'all' || q.domain === filter.domain) &&
      (filter.topic === 'all' || q.topic === filter.topic) &&
      (filter.format === 'all' || q.format === filter.format),
  )
}

/** Topics available within a domain (or all domains), sorted. */
export function topicsFor(domain: DomainId | 'all', questions = QUESTIONS): string[] {
  const topics = questions
    .filter((q) => domain === 'all' || q.domain === domain)
    .map((q) => q.topic)
  return [...new Set(topics)].sort()
}

/**
 * Builds a practice session: a random sample, weakest questions first.
 * Returns undefined when nothing matches the filter.
 */
export function buildPracticeSession(
  filter: PracticeFilter,
  items: Readonly<Record<string, ItemProgress>>,
  random: () => number = Math.random,
  questions: readonly Question[] = QUESTIONS,
): SessionDef | undefined {
  const pool = matchingQuestions(filter, questions)
  if (pool.length === 0) return undefined

  // Shuffle first so ties are random, then a stable sort puts unseen and
  // low-box questions in front.
  const box = (q: Question) => items[q.id]?.box ?? -1
  const ordered = shuffle(pool, random).sort((a, b) => box(a) - box(b))
  const picked = shuffle(ordered.slice(0, filter.count), random)

  const region = REGIONS.find((r) => r.id === filter.domain)
  return {
    kind: 'practice',
    title: filter.topic === 'all' ? (region?.name ?? 'All regions') : topicName(filter.topic),
    subtitle: 'Practice',
    color: region?.color,
    boss: false,
    questions: picked,
  }
}

/** Most question ids a focus session accepts from the URL. */
export const FOCUS_LIMIT = 20

/**
 * Builds a practice session from specific questions, in the given order, e.g.
 * the weakest questions listed on the Stats page. Unknown ids are skipped.
 */
export function buildFocusSession(
  ids: readonly string[],
  questions: readonly Question[] = QUESTIONS,
): SessionDef | undefined {
  const byId = new Map(questions.map((q) => [q.id, q]))
  const picked = [...new Set(ids)]
    .map((id) => byId.get(id))
    .filter((q): q is Question => q !== undefined)
    .slice(0, FOCUS_LIMIT)
  if (picked.length === 0) return undefined
  return {
    kind: 'practice',
    title: 'Weakest questions',
    subtitle: 'Practice',
    boss: false,
    questions: picked,
  }
}

/** Builds today's review session, or undefined if nothing is due. */
export function buildReviewSession(
  items: Readonly<Record<string, ItemProgress>>,
  today: DayString,
  questions: readonly Question[] = QUESTIONS,
): SessionDef | undefined {
  const byId = new Map(questions.map((q) => [q.id, q]))
  // Saved progress may mention questions removed from the bank; skip those.
  const due = reviewQueue(items, today, Infinity)
    .map((id) => byId.get(id))
    .filter((q): q is Question => q !== undefined)
    .slice(0, REVIEW_LIMIT)
  if (due.length === 0) return undefined

  return {
    kind: 'review',
    title: `${due.length} due today`,
    subtitle: 'Review',
    boss: false,
    questions: due,
  }
}

/** Parses practice settings from URL search params, falling back to defaults. */
export function filterFromParams(params: URLSearchParams): PracticeFilter {
  const domain = params.get('domain')
  const format = params.get('format')
  const count = Number(params.get('count'))
  return {
    domain: REGIONS.some((r) => r.id === domain) ? (domain as DomainId) : 'all',
    topic: params.get('topic') || 'all',
    format: (QUESTION_FORMATS as readonly string[]).includes(format ?? '')
      ? (format as QuestionFormat)
      : 'all',
    count: Number.isInteger(count) && count > 0 && count <= 50 ? count : DEFAULT_FILTER.count,
  }
}

/** The inverse of {@link filterFromParams}. */
export function filterToParams(filter: PracticeFilter): URLSearchParams {
  return new URLSearchParams({
    domain: filter.domain,
    topic: filter.topic,
    format: filter.format,
    count: String(filter.count),
  })
}
