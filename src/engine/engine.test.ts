/**
 * Tests for the pure game logic: dates, Leitner scheduling, scoring, ranks,
 * streaks, mastery and per-format answer checking.
 */
import { describe, expect, it } from 'vitest'
import type { Question } from '../content/schema.js'
import { checkAnswer, normalizeYamlValue, splitYamlTemplate } from './answerCheck.js'
import { addDays, daysBetween, toDay } from './dates.js'
import {
  isDue,
  isMastered,
  nextBox,
  ratingForAnswer,
  review,
  reviewQueue,
  type ItemProgress,
} from './leitner.js'
import { domainMastery, readiness, topicMastery, weakestItems } from './mastery.js'
import { rankFor, RANKS } from './ranks.js'
import { levelResult, parSecondsFor, scoreAnswer } from './scoring.js'
import { displayedStreak, EMPTY_STREAK, recordActivity } from './streak.js'

describe('dates', () => {
  it('formats local dates', () => {
    expect(toDay(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('counts days between dates', () => {
    expect(daysBetween('2026-12-16', '2026-12-20')).toBe(4)
    expect(daysBetween('2026-12-20', '2026-12-16')).toBe(-4)
  })
  it('rejects malformed days', () => {
    expect(() => addDays('16/12/2026', 1)).toThrow()
  })
})

describe('leitner', () => {
  const today = '2026-12-16'

  it('maps answers to ratings', () => {
    expect(ratingForAnswer(false, false)).toBe('again')
    expect(ratingForAnswer(true, true)).toBe('hard')
    expect(ratingForAnswer(true, false)).toBe('good')
  })

  it('moves boxes by rating and clamps at 0..5', () => {
    expect(nextBox(3, 'again')).toBe(0)
    expect(nextBox(0, 'hard')).toBe(1)
    expect(nextBox(3, 'hard')).toBe(3)
    expect(nextBox(3, 'good')).toBe(4)
    expect(nextBox(4, 'easy')).toBe(5)
    expect(nextBox(5, 'good')).toBe(5)
  })

  it('schedules by box interval and counts answers', () => {
    const first = review(undefined, 'good', today)
    expect(first).toEqual({ box: 1, due: '2026-12-17', seen: 1, correct: 1, lastSeen: today })

    const wrong = review(first, 'again', '2026-12-17')
    expect(wrong).toMatchObject({ box: 0, due: '2026-12-17', seen: 2, correct: 1 })
  })

  it('knows what is due and mastered', () => {
    const p: ItemProgress = { box: 5, due: today, seen: 6, correct: 6, lastSeen: '2026-11-30' }
    expect(isDue(p, today)).toBe(true)
    expect(isDue(p, '2026-12-15')).toBe(false)
    expect(isDue(undefined, today)).toBe(false)
    expect(isMastered(p)).toBe(true)
  })

  it('orders the review queue by lowest box, then most overdue', () => {
    const progress: Record<string, ItemProgress> = {
      a: { box: 2, due: '2026-12-10', seen: 3, correct: 2, lastSeen: '2026-12-08' },
      b: { box: 0, due: '2026-12-16', seen: 1, correct: 0, lastSeen: '2026-12-16' },
      c: { box: 2, due: '2026-12-01', seen: 3, correct: 2, lastSeen: '2026-11-29' },
      d: { box: 1, due: '2026-12-30', seen: 1, correct: 1, lastSeen: '2026-12-29' },
    }
    expect(reviewQueue(progress, today)).toEqual(['b', 'c', 'a'])
    expect(reviewQueue(progress, today, 1)).toEqual(['b'])
  })
})

describe('scoring', () => {
  it('gives base XP by difficulty and nothing for wrong answers', () => {
    expect(scoreAnswer({ difficulty: 2, correct: true, hintsUsed: 0, combo: 0 })).toEqual({
      xp: 20,
      combo: 1,
    })
    expect(scoreAnswer({ difficulty: 3, correct: false, hintsUsed: 0, combo: 4 })).toEqual({
      xp: 0,
      combo: 0,
    })
  })

  it('caps the combo bonus at +50%', () => {
    expect(scoreAnswer({ difficulty: 1, correct: true, hintsUsed: 0, combo: 2 }).xp).toBe(12)
    expect(scoreAnswer({ difficulty: 1, correct: true, hintsUsed: 0, combo: 99 }).xp).toBe(15)
  })

  it('charges 25% per hint and resets the combo', () => {
    expect(scoreAnswer({ difficulty: 2, correct: true, hintsUsed: 1, combo: 0 })).toEqual({
      xp: 15,
      combo: 0,
    })
    expect(scoreAnswer({ difficulty: 2, correct: true, hintsUsed: 2, combo: 0 }).xp).toBe(10)
  })

  it('awards stars by accuracy and speed', () => {
    const r = (correctCount: number, elapsedSeconds = 100) =>
      levelResult({ correctCount, total: 10, elapsedSeconds, parSeconds: 120 })
    expect(r(6)).toEqual({ accuracy: 0.6, passed: false, stars: 0 })
    expect(r(7).stars).toBe(1)
    expect(r(9, 200).stars).toBe(2)
    expect(r(9, 100).stars).toBe(3)
    expect(
      levelResult({ correctCount: 0, total: 0, elapsedSeconds: 0, parSeconds: 0 }).passed,
    ).toBe(false)
  })

  it('sums par time per format', () => {
    expect(parSecondsFor(['mcq', 'command'])).toBe(65)
  })
})

describe('ranks', () => {
  it('starts as a Pod', () => {
    expect(rankFor(0)).toMatchObject({
      rank: { name: 'Pod Cadet' },
      next: { name: 'Replica Ranger' },
      progress: 0,
    })
  })
  it('reports progress to the next rank', () => {
    expect(rankFor(650).rank.name).toBe('Replica Ranger')
    expect(rankFor(650).progress).toBeCloseTo(0.5)
  })
  it('tops out at Cluster Warden', () => {
    const top = rankFor(99_999)
    expect(top.rank.name).toBe(RANKS.at(-1)!.name)
    expect(top.next).toBeUndefined()
    expect(top.progress).toBe(1)
  })
})

describe('streak', () => {
  it('counts consecutive days, ignores repeats, restarts after a gap', () => {
    let s = recordActivity(EMPTY_STREAK, '2026-12-14')
    s = recordActivity(s, '2026-12-14')
    s = recordActivity(s, '2026-12-15')
    expect(s).toEqual({ current: 2, best: 2, lastDay: '2026-12-15' })
    s = recordActivity(s, '2026-12-18')
    expect(s).toEqual({ current: 1, best: 2, lastDay: '2026-12-18' })
  })

  it('shows a streak as alive until a full day is missed', () => {
    const s = { current: 3, best: 3, lastDay: '2026-12-15' }
    expect(displayedStreak(s, '2026-12-16')).toBe(3)
    expect(displayedStreak(s, '2026-12-17')).toBe(0)
    expect(displayedStreak(EMPTY_STREAK, '2026-12-17')).toBe(0)
  })
})

/** Minimal question factory for mastery and answer-check tests. */
function q(id: string, domain: Question['domain'], topic: string, extra: object = {}): Question {
  return {
    id,
    domain,
    topic,
    format: 'flashcard',
    difficulty: 1,
    prompt: 'p',
    explanation: 'e',
    docs: 'https://kubernetes.io/',
    data: { back: 'b' },
    ...extra,
  } as Question
}

const p = (box: number, seen = 1, correct = 1): ItemProgress => ({
  box,
  due: '2026-12-16',
  seen,
  correct,
  lastSeen: '2026-12-16',
})

describe('mastery', () => {
  const questions = [
    q('a1', 'storage', 'pvc'),
    q('a2', 'storage', 'pvc'),
    q('b1', 'storage', 'access-modes'),
  ]

  it('averages items within a topic, unseen counting as 0', () => {
    const m = topicMastery(questions, { a1: p(5) })
    expect(m.get('pvc')).toBeCloseTo(0.5)
    expect(m.get('access-modes')).toBe(0)
  })

  it('averages topics within a domain', () => {
    expect(domainMastery(questions, 'storage', { a1: p(5), a2: p(5) })).toBeCloseTo(0.5)
    expect(domainMastery(questions, 'networking', {})).toBe(0)
  })

  it('weights readiness by exam weight', () => {
    // Storage is 10% of the exam: fully mastering it gives 0.10 readiness.
    expect(readiness(questions, { a1: p(5), a2: p(5), b1: p(5) })).toBeCloseTo(0.1)
  })

  it('lists the most-missed seen items first', () => {
    const weak = weakestItems({ a1: p(1, 4, 1), a2: p(3, 4, 3), b1: p(0, 0, 0) })
    expect(weak.map((w) => w.id)).toEqual(['a1', 'a2'])
  })
})

describe('checkAnswer', () => {
  it('grades MCQs on the exact set of choices', () => {
    const mcq = q('m', 'storage', 't', {
      format: 'mcq',
      data: { choices: ['a', 'b', 'c'], answer: [0, 2] },
    })
    expect(checkAnswer(mcq, { format: 'mcq', selected: [2, 0] }).correct).toBe(true)
    expect(checkAnswer(mcq, { format: 'mcq', selected: [0] }).correct).toBe(false)
  })

  it('grades commands with the normalizer', () => {
    const cmd = q('c', 'storage', 't', {
      format: 'command',
      data: { answers: ['kubectl get pvc -A'] },
    })
    expect(
      checkAnswer(cmd, {
        format: 'command',
        input: 'k get persistentvolumeclaims --all-namespaces',
      }).correct,
    ).toBe(true)
  })

  it('grades YAML blanks, ignoring quotes and surrounding spaces', () => {
    const yaml = q('y', 'storage', 't', {
      format: 'yaml',
      data: {
        template: 'a: {{0}}\nb: {{1}}',
        blanks: [{ answers: ['ReadWriteOnce'] }, { answers: ['storage'], caseSensitive: false }],
      },
    })
    const r = checkAnswer(yaml, { format: 'yaml', values: [' "ReadWriteOnce" ', 'Storage'] })
    expect(r).toEqual({ format: 'yaml', correct: true, blanksCorrect: [true, true] })
    const wrongCase = checkAnswer(yaml, { format: 'yaml', values: ['readwriteonce', 'storage'] })
    expect(wrongCase).toMatchObject({ correct: false, blanksCorrect: [false, true] })
  })

  it('grades order step by step', () => {
    const order = q('o', 'storage', 't', { format: 'order', data: { steps: ['1', '2', '3'] } })
    expect(checkAnswer(order, { format: 'order', steps: ['1', '3', '2'] })).toEqual({
      format: 'order',
      correct: false,
      stepsCorrect: [true, false, false],
    })
  })

  it('treats flashcard "again" as not recalled', () => {
    const card = q('f', 'storage', 't')
    expect(checkAnswer(card, { format: 'flashcard', rating: 'again' }).correct).toBe(false)
    expect(checkAnswer(card, { format: 'flashcard', rating: 'hard' }).correct).toBe(true)
  })

  it('refuses an answer of the wrong format', () => {
    expect(() => checkAnswer(q('f', 'storage', 't'), { format: 'mcq', selected: [0] })).toThrow()
  })
})

describe('YAML helpers', () => {
  it('strips matching quotes only', () => {
    expect(normalizeYamlValue(`'x'`, true)).toBe('x')
    expect(normalizeYamlValue(`"x'`, true)).toBe(`"x'`)
  })
  it('splits templates into text and blanks', () => {
    expect(splitYamlTemplate('a: {{0}}\nb: {{1}}!')).toEqual([
      'a: ',
      { blank: 0 },
      '\nb: ',
      { blank: 1 },
      '!',
    ])
  })
})
