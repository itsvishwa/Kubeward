/**
 * Sanity checks on the region table. These guard the invariants that the
 * readiness score and saved progress rely on.
 */
import { describe, expect, it } from 'vitest'
import { describeUnlock, getRegion, REGIONS } from './regions.js'

describe('REGIONS', () => {
  it('has exactly the five CKA domains', () => {
    expect(REGIONS).toHaveLength(5)
  })

  it('weights sum to 100% so the readiness score is a true weighted average', () => {
    const total = REGIONS.reduce((sum, r) => sum + r.weight, 0)
    expect(total).toBe(100)
  })

  it('has unique ids and names', () => {
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(REGIONS.length)
    expect(new Set(REGIONS.map((r) => r.name)).size).toBe(REGIONS.length)
  })

  it('forms one path: the first region is open, each other opens after the one before it', () => {
    expect(REGIONS[0]!.unlock).toEqual({ kind: 'open' })
    REGIONS.slice(1).forEach((r, i) => {
      expect(r.unlock).toEqual({ kind: 'afterBoss', region: REGIONS[i]!.id })
    })
  })
})

describe('getRegion', () => {
  it('finds a region by id', () => {
    expect(getRegion('storage').name).toBe('Anuradhapura Volume Wewa')
  })
})

describe('describeUnlock', () => {
  it('explains each unlock rule', () => {
    expect(describeUnlock({ kind: 'open' })).toBe('Open')
    expect(describeUnlock({ kind: 'afterBoss', region: 'architecture' })).toBe(
      'Beat The etcd Leviathan in Sigiriya Control Rock to unlock',
    )
  })
})
