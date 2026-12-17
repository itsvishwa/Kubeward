/** Tests for saved-progress rules: unlocks, applying sessions, badges and import validation. */
import { describe, expect, it } from 'vitest'
import { getRegion, REGIONS } from '../content/regions.js'
import type { Question } from '../content/schema.js'
import { BADGES } from './badges.js'
import {
  applySession,
  emptySave,
  isLevelUnlocked,
  isRegionUnlocked,
  levelKey,
  regionStars,
  sanitizeSave,
  type AnswerRecord,
  type ApplyContext,
  type SaveData,
  type SessionSummary,
} from './progress.js'

const ctx: ApplyContext = { today: '2026-12-16', hour: 14, questions: [] }

const rec = (id: string, correct: boolean, extra: Partial<AnswerRecord> = {}): AnswerRecord => ({
  questionId: id,
  format: 'mcq',
  correct,
  hintsUsed: 0,
  xp: correct ? 10 : 0,
  rating: correct ? 'good' : 'again',
  ...extra,
})

function summary(extra: Partial<SessionSummary> = {}): SessionSummary {
  return {
    kind: 'campaign',
    campaign: { domain: 'storage', number: 1 },
    boss: false,
    outcome: 'cleared',
    records: [rec('a', true), rec('b', true), rec('c', false)],
    stars: 1,
    accuracy: 2 / 3,
    bestCombo: 2,
    elapsedSeconds: 42.4,
    ...extra,
  }
}

/** A save where level 1 of the given regions is cleared. */
function withCleared(...domains: Parameters<typeof levelKey>[0][]): SaveData {
  const save = emptySave()
  for (const d of domains) {
    save.levels[levelKey(d, 1)] = { cleared: true, bestStars: 1, bestAccuracy: 0.8, plays: 1 }
  }
  return save
}

/** A save where the boss (level 3) of the given regions is beaten. */
function withFreed(...domains: Parameters<typeof levelKey>[0][]): SaveData {
  const save = emptySave()
  for (const d of domains) {
    for (const n of [1, 2, 3] as const) {
      save.levels[levelKey(d, n)] = { cleared: true, bestStars: 1, bestAccuracy: 0.8, plays: 1 }
    }
  }
  return save
}

describe('unlock rules', () => {
  const citadel = getRegion('architecture')
  const shoals = getRegion('workloads')
  const straits = getRegion('networking')
  const abyss = getRegion('troubleshooting')

  it('opens only the first region at the start', () => {
    expect(REGIONS.filter((r) => isRegionUnlocked(r, emptySave())).map((r) => r.id)).toEqual([
      'architecture',
    ])
  })

  it('opens the next region only when the previous boss is beaten', () => {
    expect(isRegionUnlocked(shoals, withCleared('architecture'))).toBe(false)
    expect(isRegionUnlocked(shoals, withFreed('architecture'))).toBe(true)
    expect(isRegionUnlocked(straits, withFreed('architecture'))).toBe(false)
    expect(
      isRegionUnlocked(abyss, withFreed('architecture', 'workloads', 'networking', 'storage')),
    ).toBe(true)
  })

  it('keeps a region open once the player has played in it (older saves)', () => {
    expect(isRegionUnlocked(straits, withCleared('networking'))).toBe(true)
  })

  it('opens each level after the previous one is cleared', () => {
    const save = withCleared('architecture')
    expect(isLevelUnlocked(citadel, 1, emptySave())).toBe(true)
    expect(isLevelUnlocked(citadel, 2, emptySave())).toBe(false)
    expect(isLevelUnlocked(citadel, 2, save)).toBe(true)
    expect(isLevelUnlocked(citadel, 3, save)).toBe(false)
    expect(isLevelUnlocked(shoals, 1, save)).toBe(false)
  })
})

describe('applySession', () => {
  it('adds XP, schedules items and records stats and history', () => {
    const { save, rewards } = applySession(emptySave(), summary(), ctx)
    expect(save.xp).toBe(20)
    expect(rewards.xpGained).toBe(20)
    expect(save.items.a).toMatchObject({ box: 1, due: '2026-12-17' })
    expect(save.items.c).toMatchObject({ box: 0, due: '2026-12-16' })
    expect(save.stats).toMatchObject({ answered: 3, correct: 2, secondsPlayed: 42, bestCombo: 2 })
    expect(save.stats.history['2026-12-16']).toEqual({ answered: 3, correct: 2 })
    expect(save.streak).toMatchObject({ current: 1, lastDay: '2026-12-16' })
  })

  it('keeps the best level result and counts plays', () => {
    let { save } = applySession(emptySave(), summary({ stars: 2, accuracy: 0.9 }), ctx)
    ;({ save } = applySession(save, summary({ outcome: 'failed', stars: 0, accuracy: 0.3 }), ctx))
    expect(save.levels['storage:1']).toEqual({
      cleared: true,
      bestStars: 2,
      bestAccuracy: 0.9,
      plays: 2,
    })
    expect(regionStars('storage', save)).toBe(2)
  })

  it('does not touch levels for practice, and counts review sessions', () => {
    const { save } = applySession(
      emptySave(),
      summary({ kind: 'review', campaign: undefined }),
      ctx,
    )
    expect(save.levels).toEqual({})
    expect(save.stats.reviewSessions).toBe(1)
  })

  it('reports the next region as unlocked when a boss is beaten', () => {
    const save = withCleared('architecture')
    save.levels[levelKey('architecture', 2)] = {
      cleared: true,
      bestStars: 1,
      bestAccuracy: 0.8,
      plays: 1,
    }
    const { rewards } = applySession(
      save,
      summary({ campaign: { domain: 'architecture', number: 3 }, boss: true, outcome: 'victory' }),
      ctx,
    )
    expect(rewards.unlockedRegions).toEqual(['workloads'])
  })

  it('reports a rank-up', () => {
    const save = { ...emptySave(), xp: 295 }
    expect(applySession(save, summary(), ctx).rewards.rankUp).toBe('Replica Ranger')
    expect(applySession(emptySave(), summary(), ctx).rewards.rankUp).toBeUndefined()
  })

  it('awards each badge only once', () => {
    const first = applySession(emptySave(), summary(), ctx)
    expect(first.rewards.newBadges).toEqual(expect.arrayContaining(['first-steps', 'first-clear']))
    expect(first.save.badges['first-steps']).toBe('2026-12-16')
    const second = applySession(first.save, summary(), ctx)
    expect(second.rewards.newBadges).not.toContain('first-steps')
  })
})

describe('badges', () => {
  const ids = (s: SessionSummary, c: ApplyContext = ctx, save = emptySave()) =>
    applySession(save, s, c).rewards.newBadges

  it('have unique ids', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
  })

  it('perfect level, three stars and no-hint boss', () => {
    expect(ids(summary({ accuracy: 1, stars: 3 }))).toEqual(
      expect.arrayContaining(['perfect-level', 'three-stars']),
    )
    const bossWin = summary({
      boss: true,
      outcome: 'victory',
      campaign: { domain: 'storage', number: 3 },
    })
    expect(ids(bossWin)).toEqual(expect.arrayContaining(['first-boss', 'no-hint-boss']))
    const hinted = { ...bossWin, records: [rec('a', true, { hintsUsed: 1 })] }
    expect(ids(hinted)).not.toContain('no-hint-boss')
  })

  it('night shift depends on the hour', () => {
    expect(ids(summary(), { ...ctx, hour: 2 })).toContain('night-shift')
    expect(ids(summary(), { ...ctx, hour: 14 })).not.toContain('night-shift')
  })

  it('etcd survivor needs every etcd question mastered', () => {
    const etcdQ = { id: 'e1', topic: 'etcd' } as Question
    const save = emptySave()
    save.items.e1 = { box: 4, due: '2026-12-16', seen: 4, correct: 4, lastSeen: '2026-12-15' }
    const s = summary({ records: [rec('e1', true)] })
    expect(ids(s, { ...ctx, questions: [etcdQ] }, save)).toContain('etcd-survivor')
    expect(
      ids(s, { ...ctx, questions: [etcdQ, { id: 'e2', topic: 'etcd' } as Question] }, save),
    ).not.toContain('etcd-survivor')
  })
})

describe('sanitizeSave', () => {
  it('round-trips a real save', () => {
    const { save } = applySession(emptySave(), summary(), ctx)
    expect(sanitizeSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  })

  it('rejects things that are not saves', () => {
    expect(sanitizeSave(null)).toBeUndefined()
    expect(sanitizeSave({ version: 99, xp: 1 })).toBeUndefined()
    expect(sanitizeSave('hello')).toBeUndefined()
  })

  it('drops malformed entries and clamps values', () => {
    const save = sanitizeSave({
      version: 1,
      xp: -5,
      items: {
        good: { box: 9, due: '2026-12-16', seen: 1, correct: 1, lastSeen: '2026-12-16' },
        bad: { box: 'x' },
      },
      levels: { 'storage:1': { cleared: true, bestStars: 7 } },
      badges: { 'first-steps': '2026-12-16', nope: 3 },
    })!
    expect(save.xp).toBe(0)
    expect(Object.keys(save.items)).toEqual(['good'])
    expect(save.items.good!.box).toBe(5)
    expect(save.levels['storage:1']!.bestStars).toBe(3)
    expect(Object.keys(save.badges)).toEqual(['first-steps'])
  })
})
