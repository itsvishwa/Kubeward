/**
 * Grading for every question format. The UI collects the player's answer in
 * a format-specific shape and calls {@link checkAnswer}; this module decides
 * right or wrong and returns the details the feedback screen needs.
 *
 * Flashcards are self-graded: the player's rating *is* the result.
 */
import type {
  CommandQuestion,
  McqQuestion,
  OrderQuestion,
  Question,
  YamlQuestion,
} from '../content/schema.js'
import { YAML_BLANK_PATTERN } from '../content/yamlBlanks.js'
import { matchCommand, type CommandMatchResult } from './command/index.js'
import type { Rating } from './leitner.js'

/** What the player submitted, per format. */
export type PlayerAnswer =
  | { format: 'mcq'; selected: number[] }
  | { format: 'command'; input: string }
  | { format: 'yaml'; values: string[] }
  | { format: 'order'; steps: string[] }
  | { format: 'flashcard'; rating: Rating }

export type CheckResult =
  | { format: 'mcq'; correct: boolean; correctIndexes: number[] }
  | { format: 'command'; correct: boolean; match: CommandMatchResult }
  | { format: 'yaml'; correct: boolean; blanksCorrect: boolean[] }
  | { format: 'order'; correct: boolean; stepsCorrect: boolean[] }
  | { format: 'flashcard'; correct: boolean; rating: Rating }

/**
 * Grades an answer.
 * @throws if the answer's format doesn't match the question's (a programming error).
 */
export function checkAnswer(question: Question, answer: PlayerAnswer): CheckResult {
  if (question.format !== answer.format) {
    throw new Error(`Answer format ${answer.format} does not match question ${question.id}`)
  }
  switch (answer.format) {
    case 'mcq':
      return checkMcq(question as McqQuestion, answer.selected)
    case 'command':
      return checkCommand(question as CommandQuestion, answer.input)
    case 'yaml':
      return checkYaml(question as YamlQuestion, answer.values)
    case 'order':
      return checkOrder(question as OrderQuestion, answer.steps)
    case 'flashcard':
      // "Again" means the player didn't know it; every other rating counts as recalled.
      return { format: 'flashcard', correct: answer.rating !== 'again', rating: answer.rating }
  }
}

/** Correct only if exactly the right set of choices is selected. */
function checkMcq(q: McqQuestion, selected: number[]): CheckResult {
  const want = [...q.data.answer].sort()
  const got = [...new Set(selected)].sort()
  return {
    format: 'mcq',
    correct: JSON.stringify(want) === JSON.stringify(got),
    correctIndexes: want,
  }
}

function checkCommand(q: CommandQuestion, input: string): CheckResult {
  const match = matchCommand(input, q.data.answers, { ignoreFlags: q.data.ignoreFlags })
  return { format: 'command', correct: match.correct, match }
}

/**
 * Normalizes a YAML blank value: trims whitespace and surrounding quotes, since
 * `"Equal"`, `'Equal'` and `Equal` are the same YAML string.
 */
export function normalizeYamlValue(value: string, caseSensitive: boolean): string {
  let v = value.trim()
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v.at(-1) === v[0])
    v = v.slice(1, -1).trim()
  return caseSensitive ? v : v.toLowerCase()
}

function checkYaml(q: YamlQuestion, values: string[]): CheckResult {
  const blanksCorrect = q.data.blanks.map((blank, i) => {
    const caseSensitive = blank.caseSensitive ?? true
    const got = normalizeYamlValue(values[i] ?? '', caseSensitive)
    return blank.answers.some((a) => normalizeYamlValue(a, caseSensitive) === got)
  })
  return { format: 'yaml', correct: blanksCorrect.every(Boolean), blanksCorrect }
}

function checkOrder(q: OrderQuestion, steps: string[]): CheckResult {
  const stepsCorrect = q.data.steps.map((step, i) => steps[i] === step)
  return {
    format: 'order',
    correct: steps.length === q.data.steps.length && stepsCorrect.every(Boolean),
    stepsCorrect,
  }
}

/** Splits a YAML template into text parts and blank indexes, for rendering inputs inline. */
export function splitYamlTemplate(template: string): Array<string | { blank: number }> {
  const parts: Array<string | { blank: number }> = []
  let last = 0
  for (const m of template.matchAll(YAML_BLANK_PATTERN)) {
    if (m.index > last) parts.push(template.slice(last, m.index))
    parts.push({ blank: Number(m[1]) })
    last = m.index + m[0].length
  }
  if (last < template.length) parts.push(template.slice(last))
  return parts
}
