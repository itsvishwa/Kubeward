/**
 * Command normalizer: turns a typed command into a canonical form, so that
 * equivalent spellings compare equal.
 *
 * Rules (design spec §3.1):
 *  1. Shell-style tokenizing; leading `sudo` is dropped.
 *  2. Program aliases (`k` → `kubectl`), and resource aliases for kubectl
 *     (`po` → `pods`, `deploy/web` → `deployments web` where kubectl allows both).
 *  3. Short flags become long flags (`-n` → `--namespace`), and bundled boolean
 *     shorts are expanded (`-it` → `--stdin --tty`).
 *  4. `--flag=value` and `--flag value` are the same.
 *  5. Flag order is ignored; positional argument order is kept.
 *  6. Flags listed in `ignoreFlags` are dropped, for flags a question tolerates
 *     but doesn't require (e.g. `--dry-run`, `--output`).
 *  7. Set-valued kubectl flags are merged and sorted, so `--verb=list,get` equals
 *     `--verb=get --verb=list`. Comma lists of resource types are sorted too
 *     (`get pvc,pv` = `get pv,pvc`).
 *  8. JSON flag values (`--patch`) are compared as parsed JSON, ignoring spacing.
 *  9. For kubectl, a trailing `/` on a directory path is ignored
 *     (`apply -k overlays/prod/` = `apply -k overlays/prod`).
 * 10. A boolean flag set to `=true` equals the bare flag (`--previous=true`).
 * 11. A short value flag may carry its value attached (`-oyaml`, `-ojsonpath=...`).
 * 12. systemd unit names drop a `.service` suffix (`kubelet.service` = `kubelet`).
 *
 * Pipelines (`a | b`, `a && b`, `a > file`) are normalized segment by segment.
 */
import {
  GENERIC_FLAGS,
  KUBECTL_JSON_VALUE_FLAGS,
  KUBECTL_PATH_VALUE_FLAGS,
  KUBECTL_RESOURCE_VALUE_FLAGS,
  KUBECTL_SET_VALUE_FLAGS,
  KUBECTL_SPLIT_TYPE_NAME_VERBS,
  PROGRAM_ALIASES,
  PROGRAM_FLAGS,
  RESOURCE_CANONICAL,
} from './tables.js'
import { tokenize } from './tokenize.js'

/** One simple command inside a pipeline. */
export interface NormalizedSegment {
  /** Leading environment assignments, e.g. `ETCDCTL_API=3`, sorted. */
  env: string[]
  program: string
  /** Non-flag arguments, in the order typed. */
  positionals: string[]
  /** Flags as `--name` or `--name=value` (unknown short flags stay `-x`), sorted. */
  flags: string[]
}

export interface NormalizedCommand {
  segments: NormalizedSegment[]
  /** Operators between segments; `ops[i]` sits between segment i and i+1. */
  ops: string[]
}

export interface NormalizeOptions {
  /** Long flag names (without dashes) to drop entirely from the comparison. */
  ignoreFlags?: readonly string[]
}

const ENV_ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/

/** Programs whose unit arguments may be written with or without `.service`. */
const SYSTEMD_PROGRAMS: ReadonlySet<string> = new Set(['systemctl', 'journalctl'])

/** `kubelet.service` → `kubelet` (also inside `--unit=kubelet.service`). */
function stripServiceSuffix(word: string): string {
  return word.replace(/\.service$/, '')
}

/**
 * Normalizes a command line.
 * @throws TokenizeError if the input has unbalanced quotes.
 */
export function normalizeCommand(input: string, options: NormalizeOptions = {}): NormalizedCommand {
  const ignore = new Set(options.ignoreFlags ?? [])
  const segments: NormalizedSegment[] = []
  const ops: string[] = []
  let current: string[] = []

  const pushSegment = () => {
    segments.push(normalizeSegment(current, ignore))
    current = []
  }

  for (const token of tokenize(input.trim())) {
    if (token.kind === 'op') {
      pushSegment()
      ops.push(token.value)
    } else {
      current.push(token.value)
    }
  }
  pushSegment()

  return { segments, ops }
}

/** Normalizes one simple command (no operators) given its words. */
function normalizeSegment(words: string[], ignore: ReadonlySet<string>): NormalizedSegment {
  let i = 0
  if (words[i] === 'sudo') i++

  const env: string[] = []
  while (i < words.length && ENV_ASSIGNMENT.test(words[i]!)) env.push(words[i++]!)

  const rawProgram = words[i++] ?? ''
  const program = PROGRAM_ALIASES[rawProgram] ?? rawProgram
  const table = PROGRAM_FLAGS[program] ?? GENERIC_FLAGS
  const isKubectl = program === 'kubectl'

  const positionals: string[] = []
  const flags: string[] = []
  let afterDoubleDash = false

  while (i < words.length) {
    const word = words[i++]!

    // After `--`, everything is a literal argument (e.g. the container command in `kubectl run`).
    if (afterDoubleDash) {
      positionals.push(word)
      continue
    }
    if (word === '--') {
      afterDoubleDash = true
      positionals.push('--')
      continue
    }

    if (word.startsWith('--') && word.length > 2) {
      // Long flag: --name=value, --name value, or boolean --name.
      const eq = word.indexOf('=')
      const name = eq === -1 ? word.slice(2) : word.slice(2, eq)
      let value: string | undefined = eq === -1 ? undefined : word.slice(eq + 1)
      if (value === undefined && !table.boolean.has(name) && isValueWord(words[i])) {
        value = words[i++]
      }
      flags.push(formatFlag(name, value, isKubectl, table.boolean))
      continue
    }

    if (word.startsWith('-') && word.length > 1 && !isNumeric(word)) {
      // Short flag(s): -n dev, -ndev is not supported; -it / -xeu bundles are.
      const verb = positionals[0]
      const letters = word.slice(1)
      const shortMap = { ...table.short, ...(verb ? table.shortByVerb?.[verb] : undefined) }

      // `-oyaml` / `-ojsonpath={...}`: a known value flag with its value attached.
      const firstLong = shortMap[letters[0]!]
      if (letters.length > 1 && firstLong && !table.boolean.has(firstLong)) {
        const attached = letters.slice(1).replace(/^=/, '')
        flags.push(formatShortFlag(shortMap, letters[0]!, attached, isKubectl, table.boolean))
        continue
      }

      const eq = letters.indexOf('=')
      if (eq !== -1) {
        // `-o=yaml` style.
        flags.push(
          formatShortFlag(
            shortMap,
            letters.slice(0, eq),
            letters.slice(eq + 1),
            isKubectl,
            table.boolean,
          ),
        )
        continue
      }

      for (let j = 0; j < letters.length; j++) {
        const letter = letters[j]!
        const name = shortMap[letter] ?? letter
        const isLast = j === letters.length - 1
        // Only the last letter of a bundle may take a value from the next word.
        const takesValue = isLast && !table.boolean.has(name) && isValueWord(words[i])
        flags.push(
          formatShortFlag(
            shortMap,
            letter,
            takesValue ? words[i++] : undefined,
            isKubectl,
            table.boolean,
          ),
        )
      }
      continue
    }

    positionals.push(word)
  }

  const systemd = SYSTEMD_PROGRAMS.has(program)
  const finalPositionals = isKubectl
    ? normalizeKubectlPositionals(positionals)
    : systemd
      ? positionals.map(stripServiceSuffix)
      : positionals
  const merged = isKubectl
    ? mergeSetValueFlags(flags)
    : systemd
      ? flags.map((f) => (flagName(f) === 'unit' ? stripServiceSuffix(f) : f))
      : flags
  const finalFlags = merged.filter((f) => !ignore.has(flagName(f))).sort()

  return { env: env.sort(), program, positionals: finalPositionals, flags: finalFlags }
}

/**
 * Merges every occurrence of a set-valued flag (see KUBECTL_SET_VALUE_FLAGS)
 * into a single flag whose comma list is de-duplicated and sorted.
 */
function mergeSetValueFlags(flags: string[]): string[] {
  const values = new Map<string, Set<string>>()
  const rest: string[] = []
  for (const flag of flags) {
    const name = flagName(flag)
    const eq = flag.indexOf('=')
    if (!KUBECTL_SET_VALUE_FLAGS.has(name) || eq === -1) {
      rest.push(flag)
      continue
    }
    const set = values.get(name) ?? new Set<string>()
    for (const v of flag.slice(eq + 1).split(',')) if (v) set.add(v)
    values.set(name, set)
  }
  for (const [name, set] of values) rest.push(`--${name}=${[...set].sort().join(',')}`)
  return rest
}

/** A word can be a flag value if it exists and is not itself a flag. A lone `-` (stdin) is a value. */
function isValueWord(word: string | undefined): word is string {
  return word !== undefined && (!word.startsWith('-') || word === '-' || isNumeric(word))
}

/** Negative numbers like `-1` are values, not flags. */
function isNumeric(word: string): boolean {
  return /^-?\d+(\.\d+)?$/.test(word)
}

/** Formats a flag canonically, normalizing resource-type values for kubectl. */
function formatFlag(
  name: string,
  value: string | undefined,
  isKubectl: boolean,
  booleans: ReadonlySet<string>,
): string {
  if (value === undefined || (value === 'true' && booleans.has(name))) return `--${name}`
  let v = value
  if (isKubectl && KUBECTL_RESOURCE_VALUE_FLAGS.has(name)) v = canonicalResourceList(value)
  else if (isKubectl && KUBECTL_JSON_VALUE_FLAGS.has(name)) v = canonicalJson(value)
  else if (isKubectl && KUBECTL_PATH_VALUE_FLAGS.has(name)) v = stripTrailingSlash(value)
  return `--${name}=${v}`
}

/** `overlays/prod/` → `overlays/prod`; a bare `/` stays. */
function stripTrailingSlash(path: string): string {
  return path.length > 1 && path.endsWith('/') ? path.replace(/\/+$/, '') || '/' : path
}

/** Re-serializes JSON without whitespace; anything that isn't JSON (e.g. YAML) is kept as typed. */
function canonicalJson(value: string): string {
  try {
    return JSON.stringify(JSON.parse(value))
  } catch {
    return value
  }
}

/**
 * Formats a short flag: known letters become their long flag (`-n` → `--namespace`);
 * unknown ones stay short (`wc -l` keeps `-l`) so feedback reads naturally.
 */
function formatShortFlag(
  shortMap: Record<string, string>,
  letter: string,
  value: string | undefined,
  isKubectl: boolean,
  booleans: ReadonlySet<string>,
): string {
  const long = shortMap[letter]
  if (long) return formatFlag(long, value, isKubectl, booleans)
  return value === undefined ? `-${letter}` : `-${letter}=${value}`
}

/** Extracts the flag name from a canonical `--name[=value]` or `-x[=value]` string. */
export function flagName(flag: string): string {
  const body = flag.replace(/^--?/, '')
  const eq = body.indexOf('=')
  return eq === -1 ? body : body.slice(0, eq)
}

/**
 * Canonicalizes resource types in kubectl positionals:
 * `po` → `pods`, `po,svc` → `pods,services`, and for verbs that allow both
 * forms, `deploy/web` → `deployments web`.
 */
function normalizeKubectlPositionals(positionals: string[]): string[] {
  const verb = positionals[0]
  const split = verb !== undefined && KUBECTL_SPLIT_TYPE_NAME_VERBS.has(verb)
  const out: string[] = []
  const doubleDash = positionals.indexOf('--')
  const end = doubleDash === -1 ? positionals.length : doubleDash

  positionals.forEach((word, index) => {
    if (index >= end) {
      out.push(word)
      return
    }
    const slash = word.indexOf('/')
    if (slash > 0) {
      const type = RESOURCE_CANONICAL.get(word.slice(0, slash))
      if (type) {
        const name = word.slice(slash + 1)
        if (split) out.push(type, name)
        else out.push(`${type}/${name}`)
        return
      }
    }
    // Directory arguments, e.g. `kubectl kustomize overlays/prod/`.
    out.push(canonicalResourceList(stripTrailingSlash(word)))
  })
  return out
}

/**
 * `deploy,po` → `deployments,pods` (canonical and sorted, since kubectl treats
 * the list as a set). Words that aren't all resource types are returned unchanged.
 */
function canonicalResourceList(word: string): string {
  const parts = word.split(',')
  const mapped = parts.map((p) => RESOURCE_CANONICAL.get(p))
  return mapped.every((m) => m !== undefined) ? [...mapped].sort().join(',') : word
}

/** Flat token list used for diffs and display: env, program, positionals, flags, ops. */
export function commandTokens(cmd: NormalizedCommand): string[] {
  return cmd.segments.flatMap((seg, i) => [
    ...seg.env,
    seg.program,
    ...seg.positionals,
    ...seg.flags,
    ...(i < cmd.ops.length ? [cmd.ops[i]!] : []),
  ])
}

/** Stable string key: two commands are equivalent exactly when their keys are equal. */
export function commandKey(cmd: NormalizedCommand): string {
  return JSON.stringify(cmd)
}
