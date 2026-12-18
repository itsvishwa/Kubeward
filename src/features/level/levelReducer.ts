/**
 * The level runner's state machine, as a pure reducer (easy to test, no UI).
 *
 *   answering ──submit──▶ feedback ──next──▶ answering (next question)
 *                                    └─────▶ finished  (last question, or out of hearts)
 *   answering ──timeout─▶ finished  (boss timer ran out)
 *
 * Time is tracked by the component (it pauses during feedback and the pause
 * menu); the reducer only needs to know when the boss timer has run out.
 */
import type { Question } from '@/content/schema'
import { checkAnswer, type CheckResult, type PlayerAnswer } from '@/engine/answerCheck'
import { ratingForAnswer } from '@/engine/leitner'
import type { AnswerRecord, Outcome, SessionSummary } from '@/engine/progress'
import { levelResult, parSecondsFor, PASS_ACCURACY, scoreAnswer } from '@/engine/scoring'
import { BOSS_HEARTS, BOSS_HINT_TOKENS, type SessionDef } from './levels'

export type { AnswerRecord, Outcome }

export type Phase = 'answering' | 'feedback' | 'finished'

export interface LevelState {
  level: SessionDef
  index: number
  phase: Phase
  /** Hints revealed on the current question. */
  hintsShown: number
  /** Of those, how many were paid for with a boss hint token (no XP cost). */
  hintsFromTokens: number
  hintTokens: number
  combo: number
  bestCombo: number
  xp: number
  /** XP earned by the last answer, for the feedback "+20 XP" pop. */
  lastXp: number
  /** XP the last answer lost to paid hints (0 when none were used or it was wrong). */
  lastHintCost: number
  records: AnswerRecord[]
  lastResult: CheckResult | undefined
  /** Boss only: hearts left. Undefined in normal levels. */
  hearts: number | undefined
  outcome: Outcome | undefined
}

export type LevelAction =
  | { type: 'hint' }
  | { type: 'submit'; answer: PlayerAnswer }
  | { type: 'next' }
  | { type: 'timeout' }

export function initialLevelState(level: SessionDef): LevelState {
  return {
    level,
    index: 0,
    phase: 'answering',
    hintsShown: 0,
    hintsFromTokens: 0,
    hintTokens: level.boss ? BOSS_HINT_TOKENS : 0,
    combo: 0,
    bestCombo: 0,
    xp: 0,
    lastXp: 0,
    lastHintCost: 0,
    records: [],
    lastResult: undefined,
    hearts: level.boss ? BOSS_HEARTS : undefined,
    outcome: undefined,
  }
}

/** The question currently on screen. */
export function currentQuestion(state: LevelState): Question {
  return state.level.questions[state.index]!
}

export function levelReducer(state: LevelState, action: LevelAction): LevelState {
  switch (action.type) {
    case 'hint': {
      const available = currentQuestion(state).hints?.length ?? 0
      if (state.phase !== 'answering' || state.hintsShown >= available) return state
      // In a boss, spend a free token first; otherwise the hint costs XP on scoring.
      const useToken = state.hintTokens > 0
      return {
        ...state,
        hintsShown: state.hintsShown + 1,
        hintsFromTokens: state.hintsFromTokens + (useToken ? 1 : 0),
        hintTokens: state.hintTokens - (useToken ? 1 : 0),
      }
    }

    case 'submit': {
      if (state.phase !== 'answering') return state
      const question = currentQuestion(state)
      const result = checkAnswer(question, action.answer)
      const { xp, combo } = scoreAnswer({
        difficulty: question.difficulty,
        correct: result.correct,
        // Token-paid hints are free, so only the rest count against XP and combo.
        hintsUsed: state.hintsShown - state.hintsFromTokens,
        combo: state.combo,
      })
      // What the same answer would have earned without paid hints, so the
      // feedback can show exactly what the hints cost.
      const withoutHints = scoreAnswer({
        difficulty: question.difficulty,
        correct: result.correct,
        hintsUsed: 0,
        combo: state.combo,
      }).xp
      const rating = ratingForAnswer(result.correct, state.hintsShown > 0)

      return {
        ...state,
        phase: 'feedback',
        lastResult: result,
        xp: state.xp + xp,
        lastXp: xp,
        lastHintCost: withoutHints - xp,
        combo,
        bestCombo: Math.max(state.bestCombo, combo),
        hearts: state.hearts !== undefined && !result.correct ? state.hearts - 1 : state.hearts,
        records: [
          ...state.records,
          {
            questionId: question.id,
            format: question.format,
            correct: result.correct,
            hintsUsed: state.hintsShown,
            xp,
            rating,
          },
        ],
      }
    }

    case 'next': {
      if (state.phase !== 'feedback') return state
      const outOfHearts = state.hearts === 0
      const lastQuestion = state.index + 1 >= state.level.questions.length
      if (outOfHearts || lastQuestion) {
        return { ...state, phase: 'finished', outcome: finalOutcome(state) }
      }
      return {
        ...state,
        index: state.index + 1,
        phase: 'answering',
        hintsShown: 0,
        hintsFromTokens: 0,
        lastResult: undefined,
      }
    }

    case 'timeout': {
      if (!state.level.boss || state.phase === 'finished') return state
      return { ...state, phase: 'finished', outcome: 'timeout' }
    }
  }
}

/** Number of correct answers so far. */
export function correctCount(state: LevelState): number {
  return state.records.filter((r) => r.correct).length
}

/** Bosses are won by surviving; normal levels are cleared by accuracy. */
function finalOutcome(state: LevelState): Outcome {
  if (state.level.boss) return state.hearts === 0 ? 'defeated' : 'victory'
  const accuracy = correctCount(state) / state.level.questions.length
  return accuracy >= PASS_ACCURACY ? 'cleared' : 'failed'
}

/** Builds the summary the progress store needs from the finished state. */
export function summarize(state: LevelState, elapsedSeconds: number): SessionSummary {
  const { level } = state
  const total = level.questions.length
  const result = levelResult({
    correctCount: correctCount(state),
    total,
    elapsedSeconds,
    parSeconds: parSecondsFor(level.questions.map((q) => q.format)),
  })
  const lostBoss = state.outcome === 'defeated' || state.outcome === 'timeout'
  return {
    kind: level.kind,
    campaign: level.campaign,
    boss: level.boss,
    outcome: state.outcome ?? 'failed',
    records: state.records,
    // Stars belong to campaign levels, and a lost boss fight earns none.
    stars: level.kind === 'campaign' && !lostBoss ? result.stars : 0,
    accuracy: result.accuracy,
    bestCombo: state.bestCombo,
    elapsedSeconds,
  }
}
