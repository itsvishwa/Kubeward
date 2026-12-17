/** Tests that the validator catches each kind of broken question. */
import { describe, expect, it } from 'vitest'
import { validateBank } from './validate.js'

/** A valid MCQ to mutate in tests. */
const mcq = {
  id: 'net-sample',
  domain: 'networking',
  topic: 'services',
  format: 'mcq',
  difficulty: 1,
  prompt: 'Pick one',
  data: { choices: ['a', 'b'], answer: [0] },
  explanation: 'Because.',
  docs: 'https://kubernetes.io/docs/concepts/services-networking/service/',
}

/** Wraps items into a full bank where every other domain file is empty. */
function bank(networking: unknown[]) {
  return { architecture: [], workloads: [], networking, storage: [], troubleshooting: [] }
}

const messages = (items: unknown[]) => validateBank(bank(items)).errors.map((e) => e.message)

describe('validateBank', () => {
  it('accepts a valid item', () => {
    expect(validateBank(bank([mcq])).errors).toEqual([])
  })

  it('reports missing files', () => {
    const { errors } = validateBank({ networking: [] })
    expect(errors.map((e) => e.where)).toContain('storage.json')
  })

  it('rejects schema problems with a field path', () => {
    const [msg] = messages([{ ...mcq, explanation: '' }])
    expect(msg).toMatch(/^explanation:/)
  })

  it('rejects docs links outside official documentation', () => {
    expect(messages([{ ...mcq, docs: 'https://example.com/k8s' }]).join()).toMatch(/docs must link/)
  })

  it('rejects non-kebab ids', () => {
    expect(messages([{ ...mcq, id: 'Bad_ID' }]).join()).toMatch(/kebab-case/)
  })

  it('rejects duplicate ids', () => {
    expect(messages([mcq, mcq]).join()).toMatch(/duplicate id/)
  })

  it('rejects an item filed under the wrong domain', () => {
    expect(messages([{ ...mcq, domain: 'storage' }]).join()).toMatch(/does not match file/)
  })

  it('rejects out-of-range MCQ answers and all-correct MCQs', () => {
    expect(messages([{ ...mcq, data: { choices: ['a', 'b'], answer: [2] } }]).join()).toMatch(
      /out of range/,
    )
    expect(messages([{ ...mcq, data: { choices: ['a', 'b'], answer: [0, 1] } }]).join()).toMatch(
      /must be wrong/,
    )
  })

  it('rejects YAML templates whose blanks do not match', () => {
    const yaml = {
      ...mcq,
      format: 'yaml',
      data: { template: 'a: {{0}}\nb: {{2}}', blanks: [{ answers: ['x'] }, { answers: ['y'] }] },
    }
    expect(messages([yaml]).join()).toMatch(/template blanks/)
  })

  it('rejects unparseable and duplicate command answers', () => {
    const cmd = {
      ...mcq,
      format: 'command',
      data: { answers: [`kubectl get po -o 'oops`] },
    }
    expect(messages([cmd]).join()).toMatch(/cannot be parsed/)

    const dup = { ...cmd, data: { answers: ['kubectl get po', 'k get pods'] } }
    expect(messages([dup]).join()).toMatch(/equivalent/)
  })
})
