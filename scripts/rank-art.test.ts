/** Rank emblem files must follow the rank titles' names. */
import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { RANKS } from '../src/engine/ranks.js'

const slug = (name: string) => name.toLowerCase().replace(/\s+/g, '-')

describe('rank emblems', () => {
  it('names every emblem file after a rank', () => {
    const files = readdirSync('src/assets/ranks').filter((f) => f.endsWith('.webp'))
    const slugs = RANKS.map((r) => `${slug(r.name)}.webp`)
    expect(files.filter((f) => !slugs.includes(f))).toEqual([])
  })
})
