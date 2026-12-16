/**
 * `npm run try:command -- <question-id> "<typed command>"`
 *
 * Checks a typed command against a command question's accepted answers, the
 * same way the game does, and prints the verdict and any missing/extra parts.
 * Handy when writing questions: try the variants a player might type and add
 * accepted answers until each reasonable one passes.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { REGIONS } from '../src/content/regions'
import type { Question } from '../src/content/schema'
import { matchCommand } from '../src/engine/command'

const [id, input] = process.argv.slice(2)
if (!id || input === undefined) {
  console.error('usage: npm run try:command -- <question-id> "<typed command>"')
  process.exit(2)
}

const bankDir = join(import.meta.dirname, '..', 'src', 'content', 'bank')
const all = REGIONS.flatMap(
  (r) => JSON.parse(readFileSync(join(bankDir, `${r.id}.json`), 'utf8')) as Question[],
)
const question = all.find((q) => q.id === id)
if (!question) {
  console.error(`no question with id "${id}"`)
  process.exit(2)
}
if (question.format !== 'command') {
  console.error(`"${id}" is a ${question.format} question, not a command question`)
  process.exit(2)
}

const result = matchCommand(input, question.data.answers, {
  ignoreFlags: question.data.ignoreFlags,
})
console.log(result.correct ? 'ACCEPTED' : 'REJECTED')
if (!result.correct) {
  if (result.parseError) console.log(`  parse error: ${result.parseError}`)
  console.log(`  closest answer: ${result.closest}`)
  if (result.missing.length) console.log(`  missing: ${result.missing.join(' ')}`)
  if (result.extra.length) console.log(`  extra:   ${result.extra.join(' ')}`)
  if (result.orderMismatch) console.log('  (right parts, wrong order)')
}
process.exit(result.correct ? 0 : 1)
