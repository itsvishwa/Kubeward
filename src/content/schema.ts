/**
 * Question bank schema (design spec §8).
 *
 * The Zod schemas are the source of truth: CI validates every JSON item against
 * them, and the TypeScript types below are inferred from them. The app imports
 * only the *types* (`import type`), so Zod never ships in the game bundle.
 *
 * Each question has common fields plus a `data` object whose shape depends on
 * its `format`.
 *
 * Optional fields use `.optional()` rather than `.default()` on purpose: the app
 * reads the JSON without running Zod, so the parsed and raw shapes must be
 * identical. Consumers apply the documented defaults themselves.
 */
import { z } from 'zod'

/** Domain IDs: must match `DomainId` in regions.ts (checked in validate.ts). */
export const DOMAIN_IDS = [
  'architecture',
  'workloads',
  'networking',
  'storage',
  'troubleshooting',
] as const

export const QUESTION_FORMATS = ['mcq', 'command', 'yaml', 'order', 'flashcard'] as const

/** Kebab-case identifier, e.g. `net-nodeport-range`. */
const kebab = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case (lowercase letters, digits, dashes)')

/**
 * Hosts accepted for the `docs` link. Explanations should point at official
 * documentation only, so players learn to navigate the docs they may use in the exam.
 */
export const ALLOWED_DOC_HOSTS = [
  'kubernetes.io',
  'helm.sh',
  'gateway-api.sigs.k8s.io',
  'kubectl.docs.kubernetes.io',
  'etcd.io',
] as const

const docsUrl = z.url({ protocol: /^https$/ }).refine(
  (url) => {
    const host = new URL(url).hostname
    return ALLOWED_DOC_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))
  },
  { message: `docs must link to one of: ${ALLOWED_DOC_HOSTS.join(', ')}` },
)

const nonEmpty = z.string().trim().min(1)

/** Fields every question has, whatever its format. */
const base = {
  id: kebab,
  domain: z.enum(DOMAIN_IDS),
  /** Groups questions for mastery stats, e.g. `etcd`, `services`. */
  topic: kebab,
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  prompt: nonEmpty,
  /** Progressive hints, shown one at a time. Up to 2. */
  hints: z.array(nonEmpty).max(2).optional(),
  /** Shown after answering: why the answer is right, in 1–3 sentences. */
  explanation: nonEmpty,
  docs: docsUrl,
  tags: z.array(kebab).optional(),
}

/** Multiple choice. `answer` holds the indexes of all correct choices (2+ means "select all"). */
const mcq = z.object({
  ...base,
  format: z.literal('mcq'),
  data: z.object({
    choices: z.array(nonEmpty).min(2).max(6),
    answer: z.array(z.int().nonnegative()).min(1),
    /** Shuffle choices when shown (default true). Turn off for choices like "All of the above". */
    shuffle: z.boolean().optional(),
  }),
})

/** Type a command into the fake terminal. Any accepted answer is correct (see engine/command). */
const command = z.object({
  ...base,
  format: z.literal('command'),
  data: z.object({
    answers: z.array(nonEmpty).min(1),
    /** Long flag names (no dashes) the player may add or leave out, e.g. `dry-run`. */
    ignoreFlags: z.array(z.string()).optional(),
    /** Optional fake terminal output shown above the prompt, to set the scene. */
    context: z.string().optional(),
  }),
})

/** One blank in a YAML snippet. */
const yamlBlank = z.object({
  answers: z.array(z.string()).min(1),
  /** Default true, because YAML keys and enum values are case-sensitive. */
  caseSensitive: z.boolean().optional(),
})

/** Fill the blanks in a YAML snippet. The template marks blanks as `{{0}}`, `{{1}}` … */
const yaml = z.object({
  ...base,
  format: z.literal('yaml'),
  data: z.object({
    template: nonEmpty,
    blanks: z.array(yamlBlank).min(1),
  }),
})

/** Put steps in the right order. `steps` is the correct order; the game shuffles them. */
const order = z.object({
  ...base,
  format: z.literal('order'),
  data: z.object({
    steps: z.array(nonEmpty).min(3).max(8),
  }),
})

/** Flip a card and self-rate. The `prompt` is the front. */
const flashcard = z.object({
  ...base,
  format: z.literal('flashcard'),
  data: z.object({
    back: nonEmpty,
  }),
})

export const questionSchema = z.discriminatedUnion('format', [mcq, command, yaml, order, flashcard])

export type Question = z.infer<typeof questionSchema>
export type QuestionFormat = Question['format']
export type Difficulty = Question['difficulty']
export type McqQuestion = Extract<Question, { format: 'mcq' }>
export type CommandQuestion = Extract<Question, { format: 'command' }>
export type YamlQuestion = Extract<Question, { format: 'yaml' }>
export type OrderQuestion = Extract<Question, { format: 'order' }>
export type FlashcardQuestion = Extract<Question, { format: 'flashcard' }>
