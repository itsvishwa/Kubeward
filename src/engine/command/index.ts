/** Public API of the command-checking engine. */
export { matchCommand, multisetDiff, type CommandMatchResult } from './match'
export {
  commandKey,
  commandTokens,
  normalizeCommand,
  type NormalizedCommand,
  type NormalizeOptions,
} from './normalize'
export { tokenize, TokenizeError, type Token } from './tokenize'
