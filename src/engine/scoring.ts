/**
 * XP, combos, hints and level results (design spec §5 and §2).
 *
 * The numbers are kept here so balancing the game is a one-file change.
 */
import type { Difficulty, QuestionFormat } from '../content/schema.js'

/** Base XP for a correct answer, by difficulty. */
export const BASE_XP: Record<Difficulty, number> = { 1: 10, 2: 20, 3: 30 }

/** Each consecutive correct answer adds 10% XP, up to +50%. */
export const COMBO_STEP = 0.1
export const MAX_COMBO_BONUS_STEPS = 5

/** Each hint used costs 25% of the question's XP. */
export const HINT_PENALTY = 0.25

/** Minimum accuracy to clear a level. */
export const PASS_ACCURACY = 0.7
/** Accuracy needed for the 2nd and 3rd stars (3rd also needs speed). */
export const TWO_STAR_ACCURACY = 0.9

/**
 * Par time in seconds per format: how long a well-prepared player needs.
 * Finishing a level within its total par time (with ≥ 90% accuracy) earns the 3rd star.
 */
export const PAR_SECONDS: Record<QuestionFormat, number> = {
  mcq: 20,
  command: 45,
  yaml: 40,
  order: 45,
  flashcard: 15,
}

export interface AnswerScoreInput {
  difficulty: Difficulty
  correct: boolean
  hintsUsed: number
  /** Consecutive correct answers *before* this one. */
  combo: number
}

export interface AnswerScore {
  xp: number
  /** Combo to carry into the next question. */
  combo: number
}

/**
 * Scores one answer. Wrong answers give no XP. Any hint resets the combo,
 * so hints stay useful without making long streaks cheap.
 */
export function scoreAnswer({
  difficulty,
  correct,
  hintsUsed,
  combo,
}: AnswerScoreInput): AnswerScore {
  if (!correct) return { xp: 0, combo: 0 }

  const hintFactor = Math.max(0, 1 - HINT_PENALTY * hintsUsed)
  const comboFactor = 1 + COMBO_STEP * Math.min(combo, MAX_COMBO_BONUS_STEPS)
  return {
    xp: Math.round(BASE_XP[difficulty] * hintFactor * comboFactor),
    combo: hintsUsed > 0 ? 0 : combo + 1,
  }
}

export interface LevelResultInput {
  correctCount: number
  total: number
  elapsedSeconds: number
  parSeconds: number
}

export interface LevelResult {
  accuracy: number
  passed: boolean
  /** 0 when failed, otherwise 1–3. */
  stars: 0 | 1 | 2 | 3
}

/** Pass/fail and stars for a finished level. */
export function levelResult({
  correctCount,
  total,
  elapsedSeconds,
  parSeconds,
}: LevelResultInput): LevelResult {
  const accuracy = total === 0 ? 0 : correctCount / total
  const passed = accuracy >= PASS_ACCURACY
  let stars: LevelResult['stars'] = 0
  if (passed) stars = 1
  if (accuracy >= TWO_STAR_ACCURACY) stars = 2
  if (accuracy >= TWO_STAR_ACCURACY && elapsedSeconds <= parSeconds) stars = 3
  return { accuracy, passed, stars }
}

/** Total par time for a set of questions. */
export function parSecondsFor(formats: readonly QuestionFormat[]): number {
  return formats.reduce((sum, f) => sum + PAR_SECONDS[f], 0)
}
