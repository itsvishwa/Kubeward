/** Public API of the command-checking engine. */
export { matchCommand, multisetDiff, type CommandMatchResult } from './match.js'
export {
  commandKey,
  commandTokens,
  normalizeCommand,
  type NormalizedCommand,
  type NormalizeOptions,
} from './normalize.js'
export { tokenize, TokenizeError, type Token } from './tokenize.js'
