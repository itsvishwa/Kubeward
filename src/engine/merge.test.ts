/** Tests for mergeSaves: nothing earned is lost, and merging again changes nothing. */
import { describe, expect, it } from 'vitest'
import { mergeSaves } from './merge.js'
import { emptySave, type SaveData } from './progress.js'

function save(edit: (s: SaveData) => void): SaveData {
  const s = emptySave()
  edit(s)
  return s
}

const item = (lastSeen: string, seen: number, box = 1) => ({
  box,
  due: lastSeen,
  seen,
  correct: 0,
  lastSeen,
})

describe('mergeSaves', () => {
  const browser = save((s) => {
    s.xp = 400
    s.items['q-a'] = item('2026-12-10', 3, 2)
    s.items['q-b'] = item('2026-12-01', 1)
    s.levels['architecture:1'] = { cleared: true, bestStars: 2, bestAccuracy: 0.8, plays: 2 }
    s.streak = { current: 2, best: 2, lastDay: '2026-12-10' }
    s.badges = { 'first-clear': '2026-12-08' }
    s.stats.answered = 40
    s.stats.history['2026-12-10'] = { answered: 10, correct: 8 }
  })
  const account = save((s) => {
    s.xp = 900
    s.items['q-a'] = item('2026-12-05', 5, 4)
    s.items['q-c'] = item('2026-12-07', 2)
    s.levels['architecture:1'] = { cleared: false, bestStars: 3, bestAccuracy: 0.6, plays: 5 }
    s.levels['architecture:2'] = { cleared: true, bestStars: 1, bestAccuracy: 0.7, plays: 1 }
    s.streak = { current: 1, best: 6, lastDay: '2026-12-07' }
    s.badges = { 'first-clear': '2026-12-02', 'first-boss': '2026-12-06' }
    s.stats.answered = 90
    s.stats.history['2026-12-10'] = { answered: 4, correct: 4 }
  })
  const merged = mergeSaves(browser, account)

  it('keeps the higher XP and totals, without adding them up', () => {
    expect(merged.xp).toBe(900)
    expect(merged.stats.answered).toBe(90)
  })

  it('keeps every question, each in its most recently answered state', () => {
    expect(Object.keys(merged.items).sort()).toEqual(['q-a', 'q-b', 'q-c'])
    expect(merged.items['q-a']!.lastSeen).toBe('2026-12-10')
    expect(merged.items['q-a']!.box).toBe(2)
  })

  it('keeps the best result for each stage, cleared if cleared anywhere', () => {
    expect(merged.levels['architecture:1']).toEqual({
      cleared: true,
      bestStars: 3,
      bestAccuracy: 0.8,
      plays: 5,
    })
    expect(merged.levels['architecture:2']?.cleared).toBe(true)
  })

  it('takes the current streak from the latest play and the best of both best streaks', () => {
    expect(merged.streak).toEqual({ current: 2, best: 6, lastDay: '2026-12-10' })
  })

  it('keeps every badge with the earliest day it was earned', () => {
    expect(merged.badges).toEqual({ 'first-clear': '2026-12-02', 'first-boss': '2026-12-06' })
  })

  it('keeps the busier record of each day', () => {
    expect(merged.stats.history['2026-12-10']).toEqual({ answered: 10, correct: 8 })
  })

  it('is idempotent and order does not matter for what is kept', () => {
    expect(mergeSaves(merged, merged)).toEqual(merged)
    expect(mergeSaves(merged, browser)).toEqual(merged)
    expect(mergeSaves(account, browser).xp).toBe(merged.xp)
    expect(mergeSaves(account, browser).levels).toEqual(merged.levels)
  })

  it('merging with an empty save changes nothing', () => {
    expect(mergeSaves(browser, emptySave())).toEqual(browser)
    expect(mergeSaves(emptySave(), browser)).toEqual(browser)
  })
})
