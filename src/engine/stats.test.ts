import { describe, expect, it } from 'vitest'
import type { Question } from '../content/schema.js'
import type { ItemProgress } from './leitner.js'
import { accuracyOf, coverage, dailyActivity } from './stats.js'

describe('dailyActivity', () => {
  it('returns one entry per day, oldest first, filling gaps with zeros', () => {
    const days = dailyActivity({ '2026-12-15': { answered: 4, correct: 3 } }, '2026-12-16', 3)
    expect(days).toEqual([
      { day: '2026-12-14', answered: 0, correct: 0 },
      { day: '2026-12-15', answered: 4, correct: 3 },
      { day: '2026-12-16', answered: 0, correct: 0 },
    ])
  })

  it('crosses month boundaries', () => {
    expect(dailyActivity({}, '2026-12-01', 2).map((d) => d.day)).toEqual([
      '2026-11-30',
      '2026-12-01',
    ])
  })
})

describe('accuracyOf', () => {
  it('weights days by how many questions were answered', () => {
    expect(
      accuracyOf([
        { day: 'a', answered: 10, correct: 10 },
        { day: 'b', answered: 30, correct: 0 },
      ]),
    ).toBe(0.25)
  })

  it('is undefined when nothing was answered', () => {
    expect(accuracyOf([{ day: 'a', answered: 0, correct: 0 }])).toBeUndefined()
  })
})

describe('coverage', () => {
  const q = (id: string) => ({ id }) as Question
  const p = (box: number, seen: number): ItemProgress => ({
    box,
    due: '2026-12-16',
    seen,
    correct: 0,
    lastSeen: '2026-12-16',
  })

  it('counts seen and mastered questions, ignoring ones no longer in the bank', () => {
    expect(coverage([q('a'), q('b'), q('c')], { a: p(5, 6), b: p(1, 1), gone: p(5, 9) })).toEqual({
      total: 3,
      seen: 2,
      mastered: 1,
    })
  })
})
