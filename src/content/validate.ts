/**
 * Question bank validation, used by `npm run validate:content` and by the unit
 * tests (so CI fails on any broken item).
 *
 * The Zod schema checks the shape of each item. This module adds the checks a
 * schema can't express: unique IDs, valid answer indexes, matching YAML blanks,
 * parseable commands, and items filed under the right domain.
 */
import { normalizeCommand, commandKey, TokenizeError } from '../engine/command/index.js'
import { REGIONS, type DomainId } from './regions.js'
import { DOMAIN_IDS, questionSchema, type Question } from './schema.js'
import { YAML_BLANK_PATTERN } from './yamlBlanks.js'

export interface ValidationIssue {
  /** Where the problem is, e.g. `architecture.json #3 (arch-etcd-backup)`. */
  where: string
  message: string
}

export interface ValidationResult {
  questions: Question[]
  errors: ValidationIssue[]
}

/**
 * Validates every item of every domain file.
 * @param files raw parsed JSON per domain, e.g. `{ architecture: [...], ... }`
 */
export function validateBank(files: Partial<Record<DomainId, unknown>>): ValidationResult {
  const errors: ValidationIssue[] = []
  const questions: Question[] = []
  const seenIds = new Map<string, string>()

  for (const domain of DOMAIN_IDS) {
    const raw = files[domain]
    const file = `${domain}.json`
    if (raw === undefined) {
      errors.push({ where: file, message: 'file is missing' })
      continue
    }
    if (!Array.isArray(raw)) {
      errors.push({ where: file, message: 'must be a JSON array of questions' })
      continue
    }

    raw.forEach((item: unknown, index) => {
      const id = typeof item === 'object' && item && 'id' in item ? String(item.id) : '?'
      const where = `${file} #${index + 1} (${id})`

      const parsed = questionSchema.safeParse(item)
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({ where, message: `${issue.path.join('.') || 'item'}: ${issue.message}` })
        }
        return
      }

      const q = parsed.data
      if (q.domain !== domain) {
        errors.push({ where, message: `domain "${q.domain}" does not match file ${file}` })
      }
      const firstSeen = seenIds.get(q.id)
      if (firstSeen) errors.push({ where, message: `duplicate id, first used in ${firstSeen}` })
      else seenIds.set(q.id, where)

      for (const message of checkFormat(q)) errors.push({ where, message })
      questions.push(q)
    })
  }

  return { questions, errors }
}

/** Format-specific checks that the schema cannot express. */
export function checkFormat(q: Question): string[] {
  const problems: string[] = []

  switch (q.format) {
    case 'mcq': {
      const { choices, answer } = q.data
      if (new Set(choices).size !== choices.length) problems.push('choices must be unique')
      if (new Set(answer).size !== answer.length) problems.push('answer indexes must be unique')
      for (const a of answer) {
        if (a >= choices.length) problems.push(`answer index ${a} is out of range`)
      }
      if (answer.length === choices.length) problems.push('at least one choice must be wrong')
      break
    }

    case 'command': {
      const keys = new Map<string, string>()
      for (const answer of q.data.answers) {
        try {
          const key = commandKey(normalizeCommand(answer, { ignoreFlags: q.data.ignoreFlags }))
          const dup = keys.get(key)
          if (dup) problems.push(`answers "${dup}" and "${answer}" are equivalent; keep one`)
          else keys.set(key, answer)
        } catch (error) {
          if (!(error instanceof TokenizeError)) throw error
          problems.push(`answer "${answer}" cannot be parsed: ${error.message}`)
        }
      }
      break
    }

    case 'yaml': {
      const found = [...q.data.template.matchAll(YAML_BLANK_PATTERN)].map((m) => Number(m[1]))
      const expected = q.data.blanks.map((_, i) => i)
      const sorted = [...found].sort((a, b) => a - b)
      if (JSON.stringify(sorted) !== JSON.stringify(expected)) {
        problems.push(
          `template blanks {{${sorted.join('}}, {{')}}} must be exactly {{0}}..{{${expected.length - 1}}}, each once`,
        )
      }
      break
    }

    case 'order': {
      if (new Set(q.data.steps).size !== q.data.steps.length) problems.push('steps must be unique')
      break
    }

    case 'flashcard':
      break
  }

  return problems
}

/** Region IDs and schema domain IDs must be the same set. Returns a problem message, or undefined. */
export function checkDomainsMatchRegions(): string | undefined {
  const regionIds = REGIONS.map((r) => r.id).sort()
  const schemaIds = [...DOMAIN_IDS].sort()
  return JSON.stringify(regionIds) === JSON.stringify(schemaIds)
    ? undefined
    : `regions.ts ids [${regionIds}] differ from schema DOMAIN_IDS [${schemaIds}]`
}
