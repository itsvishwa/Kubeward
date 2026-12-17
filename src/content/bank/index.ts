/**
 * The question bank as the game sees it.
 *
 * JSON files are imported statically so Vite bundles them. They are *not*
 * re-validated at runtime (that would ship Zod to players); CI guarantees
 * they match the schema via `npm run validate:content` and bank.test.ts.
 */
import type { DomainId } from '../regions.js'
import type { Question } from '../schema.js'
import architecture from './architecture.json'
import networking from './networking.json'
import storage from './storage.json'
import troubleshooting from './troubleshooting.json'
import workloads from './workloads.json'

/** Raw file contents by domain; also used by the validator tests. */
export const BANK_FILES: Record<DomainId, unknown> = {
  architecture,
  workloads,
  networking,
  storage,
  troubleshooting,
}

/** Every question, in map order. */
export const QUESTIONS: readonly Question[] = Object.values(BANK_FILES).flat() as Question[]

const BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]))

/** Finds a question by id; undefined if it was removed from the bank (old saved progress). */
export function getQuestion(id: string): Question | undefined {
  return BY_ID.get(id)
}

/** All questions in one domain. */
export function questionsInDomain(domain: DomainId): Question[] {
  return QUESTIONS.filter((q) => q.domain === domain)
}
