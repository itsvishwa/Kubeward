/** Tests for shuffling, level building and the level state machine. */
import { describe, expect, it } from 'vitest'
import type { Question } from '@/content/schema'
import { shuffle, shuffleChanged } from '@/lib/shuffle'
import { initialLevelState, levelReducer, type LevelAction, type LevelState } from './levelReducer'
import { BOSS_HEARTS, buildLevel, parseLevelNumber, type SessionDef } from './levels'

/** Deterministic pseudo-random generator for repeatable shuffles. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31
    return seed / 2 ** 31
  }
}

describe('shuffle', () => {
  it('keeps every item exactly once and does not mutate the input', () => {
    const input = [1, 2, 3, 4, 5]
    const out = shuffle(input, seeded(1))
    expect([...out].sort()).toEqual(input)
    expect(input).toEqual([1, 2, 3, 4, 5])
  })

  it('shuffleChanged never returns the original order', () => {
    for (let s = 0; s < 50; s++) {
      expect(shuffleChanged(['a', 'b', 'c'], seeded(s))).not.toEqual(['a', 'b', 'c'])
    }
    // Even a "random" that always returns 0 must change the order.
    expect(shuffleChanged(['a', 'b'], () => 0.999)).not.toEqual(['a', 'b'])
  })
})

describe('buildLevel', () => {
  it('builds normal levels and a timed boss level from the bank', () => {
    const l1 = buildLevel('architecture', 1, seeded(3))!
    expect(l1.boss).toBe(false)
    expect(l1.questions.length).toBeGreaterThan(0)
    expect(l1.timeLimitSeconds).toBeUndefined()

    const boss = buildLevel('architecture', 3, seeded(3))!
    expect(boss.boss).toBe(true)
    expect(boss.campaign).toEqual({ domain: 'architecture', number: 3 })
    expect(boss.title).toBe('The etcd Leviathan')
    expect(boss.timeLimitSeconds).toBeGreaterThan(0)
  })

  it('parses level route segments', () => {
    expect(parseLevelNumber('2')).toBe(2)
    expect(parseLevelNumber('4')).toBeUndefined()
    expect(parseLevelNumber(undefined)).toBeUndefined()
  })
})

/** Two-choice questions make the reducer easy to drive: choice 0 is right, 1 is wrong. */
function card(id: string, hints: string[] = []): Question {
  return {
    id,
    domain: 'storage',
    topic: 't',
    format: 'mcq',
    difficulty: 1,
    prompt: 'p',
    hints,
    explanation: 'e',
    docs: 'https://kubernetes.io/',
    data: { choices: ['right', 'wrong'], answer: [0] },
  }
}

function level(count: number, boss = false): SessionDef {
  return {
    kind: 'campaign',
    campaign: { domain: 'storage', number: boss ? 3 : 1 },
    subtitle: 'Anuradhapura Volume Wewa',
    boss,
    title: 't',
    questions: Array.from({ length: count }, (_, i) => card(`q${i}`, ['h1', 'h2'])),
    timeLimitSeconds: boss ? 60 : undefined,
  }
}

const right: LevelAction = { type: 'submit', answer: { format: 'mcq', selected: [0] } }
const wrong: LevelAction = { type: 'submit', answer: { format: 'mcq', selected: [1] } }
const next: LevelAction = { type: 'next' }
const run = (state: LevelState, ...actions: LevelAction[]) => actions.reduce(levelReducer, state)

describe('levelReducer: normal level', () => {
  it('moves answering → feedback → next question, scoring XP and combo', () => {
    let s = run(initialLevelState(level(3)), right)
    expect(s).toMatchObject({ phase: 'feedback', xp: 10, lastXp: 10, combo: 1 })
    s = run(s, next, right)
    expect(s).toMatchObject({ index: 1, xp: 21, combo: 2 })
  })

  it('ignores actions that do not fit the phase', () => {
    const s = initialLevelState(level(2))
    expect(levelReducer(s, next)).toBe(s)
    const answered = run(s, right)
    expect(levelReducer(answered, right)).toBe(answered)
  })

  it('clears with ≥ 70% accuracy and fails below', () => {
    const cleared = run(initialLevelState(level(3)), right, next, right, next, right, next)
    expect(cleared).toMatchObject({ phase: 'finished', outcome: 'cleared' })
    const failed = run(initialLevelState(level(3)), right, next, wrong, next, wrong, next)
    expect(failed.outcome).toBe('failed')
  })

  it('charges for hints, resets the combo, and records a "hard" rating', () => {
    const s = run(initialLevelState(level(2)), { type: 'hint' }, right)
    expect(s).toMatchObject({ lastXp: 8, lastHintCost: 2, combo: 0 })
    expect(s.records[0]).toMatchObject({ hintsUsed: 1, rating: 'hard' })
  })

  it('charges nothing for hints on a wrong answer, which earns no XP anyway', () => {
    const s = run(initialLevelState(level(2)), { type: 'hint' }, wrong)
    expect(s).toMatchObject({ lastXp: 0, lastHintCost: 0 })
  })

  it('never reveals more hints than the question has', () => {
    const s = run(initialLevelState(level(1)), { type: 'hint' }, { type: 'hint' }, { type: 'hint' })
    expect(s.hintsShown).toBe(2)
  })
})

describe('levelReducer: boss level', () => {
  it('loses a heart per wrong answer and is defeated at zero', () => {
    let s = initialLevelState(level(5, true))
    expect(s.hearts).toBe(BOSS_HEARTS)
    s = run(s, wrong, next, wrong, next, wrong)
    expect(s.hearts).toBe(0)
    s = run(s, next)
    expect(s).toMatchObject({ phase: 'finished', outcome: 'defeated' })
  })

  it('is won by surviving all questions', () => {
    const s = run(initialLevelState(level(2, true)), wrong, next, right, next)
    expect(s.outcome).toBe('victory')
  })

  it('pays for the first hints with free tokens', () => {
    const s = run(initialLevelState(level(2, true)), { type: 'hint' }, right)
    expect(s).toMatchObject({ hintTokens: 1, lastXp: 10, lastHintCost: 0, combo: 1 })
  })

  it('ends on timeout', () => {
    expect(levelReducer(initialLevelState(level(2, true)), { type: 'timeout' }).outcome).toBe(
      'timeout',
    )
    const normal = initialLevelState(level(2))
    expect(levelReducer(normal, { type: 'timeout' })).toBe(normal)
  })
})
