/**
 * `npm run check:links`: fetches every distinct `docs` URL in the question bank
 * and reports pages that no longer resolve (docs sites move pages around).
 *
 * Needs network access, so it is a manual check rather than part of CI. It
 * checks the page only; `#anchor` fragments are not verified.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { REGIONS } from '../src/content/regions'
import type { Question } from '../src/content/schema'

const CONCURRENCY = 6
const TIMEOUT_MS = 15_000

const bankDir = join(import.meta.dirname, '..', 'src', 'content', 'bank')
const all = REGIONS.flatMap(
  (r) => JSON.parse(readFileSync(join(bankDir, `${r.id}.json`), 'utf8')) as Question[],
)

/** Page URL (without fragment) → ids of the questions that link to it. */
const pages = new Map<string, string[]>()
for (const q of all) {
  const page = q.docs.split('#')[0] ?? q.docs
  pages.set(page, [...(pages.get(page) ?? []), q.id])
}

async function status(url: string): Promise<number | string> {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) })
    return res.status
  } catch (error) {
    return (error as Error).message
  }
}

const urls = [...pages.keys()]
const broken: string[] = []
let next = 0
async function worker() {
  while (next < urls.length) {
    const url = urls[next++]!
    const result = await status(url)
    if (result !== 200)
      broken.push(`${result}  ${url}\n      used by: ${pages.get(url)!.join(', ')}`)
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))

console.log(`Checked ${urls.length} docs pages linked from ${all.length} questions.`)
if (broken.length > 0) {
  console.log(`\n${broken.length} broken:\n  ${broken.join('\n  ')}`)
  process.exit(1)
}
console.log('All links resolve.')
