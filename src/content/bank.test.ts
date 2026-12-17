/**
 * Runs the full content validator on the real question bank, so a broken
 * question fails `npm test` (and CI) with a readable message.
 */
import { describe, expect, it } from 'vitest'
import { matchCommand } from '../engine/command/index.js'
import { QUESTION_FORMATS } from './schema.js'
import { BANK_FILES, QUESTIONS } from './bank/index.js'
import { checkDomainsMatchRegions, validateBank } from './validate.js'

describe('question bank', () => {
  it('passes validation', () => {
    const { errors } = validateBank(BANK_FILES)
    expect(errors.map((e) => `${e.where}: ${e.message}`)).toEqual([])
  })

  it('uses the same domain ids as the map regions', () => {
    expect(checkDomainsMatchRegions()).toBeUndefined()
  })

  it('accepts every command answer as typed by the author', () => {
    for (const q of QUESTIONS) {
      if (q.format !== 'command') continue
      for (const answer of q.data.answers) {
        const r = matchCommand(answer, q.data.answers, { ignoreFlags: q.data.ignoreFlags })
        expect(r.correct, `${q.id}: ${answer}`).toBe(true)
      }
    }
  })
})

describe('question formats', () => {
  // Every answer is checked by the game. A self-rated format (like the old
  // flashcards) would let a player mark an answer known without proving it.
  it('only has formats the game grades itself', () => {
    expect([...QUESTION_FORMATS].sort()).toEqual(['command', 'mcq', 'order', 'yaml'])
    expect(QUESTIONS.every((q) => QUESTION_FORMATS.includes(q.format))).toBe(true)
  })
})
