/** Tests for practice and review session building. */
import { describe, expect, it } from 'vitest'
import type { Question } from '@/content/schema'
import type { ItemProgress } from '@/engine/leitner'
import {
  buildFocusSession,
  buildPracticeSession,
  buildReviewSession,
  DEFAULT_FILTER,
  filterFromParams,
  filterToParams,
  matchingQuestions,
  topicsFor,
} from './sessions'

const q = (id: string, domain: Question['domain'], topic: string, format = 'flashcard') =>
  ({ id, domain, topic, format, difficulty: 1 }) as Question

const bank = [
  q('a', 'storage', 'pvc'),
  q('b', 'storage', 'pvc', 'mcq'),
  q('c', 'storage', 'access-modes'),
  q('d', 'networking', 'dns'),
]

const p = (box: number, due = '2026-12-16'): ItemProgress => ({
  box,
  due,
  seen: 1,
  correct: 1,
  lastSeen: '2026-12-15',
})

describe('practice', () => {
  it('filters by domain, topic and format', () => {
    const ids = (f: Partial<typeof DEFAULT_FILTER>) =>
      matchingQuestions({ ...DEFAULT_FILTER, ...f }, bank).map((x) => x.id)
    expect(ids({ domain: 'storage' })).toEqual(['a', 'b', 'c'])
    expect(ids({ domain: 'storage', topic: 'pvc', format: 'mcq' })).toEqual(['b'])
  })

  it('lists topics per domain', () => {
    expect(topicsFor('storage', bank)).toEqual(['access-modes', 'pvc'])
    expect(topicsFor('all', bank)).toHaveLength(3)
  })

  it('puts the least-known questions in the session first', () => {
    const items = { a: p(5), b: p(4), c: p(0) }
    const s = buildPracticeSession(
      { ...DEFAULT_FILTER, domain: 'storage', count: 2 },
      items,
      Math.random,
      bank,
    )!
    expect(s.kind).toBe('practice')
    expect(s.questions.map((x) => x.id).sort()).toEqual(['b', 'c'])
  })

  it('returns undefined when nothing matches', () => {
    expect(
      buildPracticeSession({ ...DEFAULT_FILTER, topic: 'nope' }, {}, Math.random, bank),
    ).toBeUndefined()
  })

  it('round-trips filters through URL params and rejects junk', () => {
    const f = { domain: 'storage', topic: 'pvc', format: 'mcq', count: 5 } as const
    expect(filterFromParams(filterToParams(f))).toEqual(f)
    expect(filterFromParams(new URLSearchParams('domain=x&format=y&count=999'))).toEqual(
      DEFAULT_FILTER,
    )
  })
})

describe('review', () => {
  it('includes only due questions that still exist in the bank', () => {
    const items = {
      a: p(1, '2026-12-10'),
      b: p(0, '2026-12-16'),
      c: p(2, '2026-12-20'),
      gone: p(0),
    }
    const s = buildReviewSession(items, '2026-12-16', bank)!
    expect(s.kind).toBe('review')
    expect(s.questions.map((x) => x.id)).toEqual(['b', 'a'])
  })

  it('returns undefined when nothing is due', () => {
    expect(buildReviewSession({ c: p(2, '2026-12-20') }, '2026-12-16', bank)).toBeUndefined()
  })
})

describe('focus', () => {
  it('keeps the given order, skips unknown and repeated ids', () => {
    const s = buildFocusSession(['b', 'gone', 'a', 'b'], bank)!
    expect(s.questions.map((q) => q.id)).toEqual(['b', 'a'])
    expect(s.kind).toBe('practice')
  })

  it('returns undefined when no id is known', () => {
    expect(buildFocusSession(['gone'], bank)).toBeUndefined()
  })
})
