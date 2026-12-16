/**
 * Sanity checks on the region table. These guard the invariants that the
 * readiness score and saved progress rely on.
 */
import { describe, expect, it } from 'vitest'
import { describeUnlock, getRegion, REGIONS } from './regions'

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

  it('never requires more regions than exist', () => {
    for (const r of REGIONS) {
      if (r.unlock.kind === 'afterRegions') {
        expect(r.unlock.count).toBeLessThan(REGIONS.length)
      }
    }
  })
})

describe('getRegion', () => {
  it('finds a region by id', () => {
    expect(getRegion('storage').name).toBe('Volume Depths')
  })
})

describe('describeUnlock', () => {
  it('explains each unlock rule', () => {
    expect(describeUnlock({ kind: 'open' })).toBe('Open')
    expect(describeUnlock({ kind: 'afterRegions', count: 2 })).toContain('2 other regions')
  })
})
