/**
 * `npm run validate:content`: checks every question in src/content/bank/*.json.
 *
 * Prints each problem with its file, item number and id, plus a summary of
 * question counts per domain and format. Exits with code 1 if anything is wrong.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { REGIONS, type DomainId } from '../src/content/regions'
import { checkDomainsMatchRegions, validateBank } from '../src/content/validate'

const BANK_DIR = join(import.meta.dirname, '..', 'src', 'content', 'bank')

const files: Partial<Record<DomainId, unknown>> = {}
const errors: string[] = []

for (const region of REGIONS) {
  const path = join(BANK_DIR, `${region.id}.json`)
  try {
    files[region.id] = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    errors.push(`${region.id}.json: cannot read or parse: ${(error as Error).message}`)
  }
}

const domainProblem = checkDomainsMatchRegions()
if (domainProblem) errors.push(domainProblem)

const result = validateBank(files)
errors.push(...result.errors.map((e) => `${e.where}: ${e.message}`))

// Summary table: how many questions per domain and format, next to the exam weight.
const total = result.questions.length
console.log(`\nKubeward question bank: ${total} valid questions\n`)
for (const region of REGIONS) {
  const qs = result.questions.filter((q) => q.domain === region.id)
  const formats = Object.entries(Object.groupBy(qs, (q) => q.format))
    .map(([f, list]) => `${f} ${list?.length ?? 0}`)
    .join(', ')
  const share = total === 0 ? 0 : Math.round((qs.length / total) * 100)
  console.log(
    `  ${region.name.padEnd(24)} ${String(qs.length).padStart(4)}  (${share}% of bank, exam ${region.weight}%)  ${formats}`,
  )
}

if (errors.length > 0) {
  console.error(`\n✗ ${errors.length} problem(s):\n`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}
console.log('\n✓ All questions are valid.\n')
