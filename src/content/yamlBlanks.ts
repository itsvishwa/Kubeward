/**
 * The YAML blank placeholder syntax, `{{0}}`, `{{1}}` …
 *
 * Kept in its own dependency-free module because both the game (to render
 * inputs) and the validator use it, and the game must not import Zod.
 */
export const YAML_BLANK_PATTERN = /\{\{(\d+)\}\}/g
