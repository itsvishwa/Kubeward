/** Display names for topics: the bank and the name list must stay in step. */
import { describe, expect, it } from 'vitest'
import { QUESTIONS } from './bank/index.js'
import { TOPIC_NAMES } from './topics.js'

describe('topic names', () => {
  it('gives every topic in the question bank a readable name', () => {
    const missing = [...new Set(QUESTIONS.map((q) => q.topic))].filter((t) => !(t in TOPIC_NAMES))
    expect(missing).toEqual([])
  })
})
