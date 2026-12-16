/**
 * Every badge must have its medal artwork in src/assets/badges, or the
 * cabinet would show a blank placeholder.
 */
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BADGES } from '../src/engine/badges'

describe('badge artwork', () => {
  it.each(BADGES.map((b) => b.id))('%s has a medal image', (id) => {
    expect(existsSync(`src/assets/badges/${id}.webp`)).toBe(true)
  })
})
