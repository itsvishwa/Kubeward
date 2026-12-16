/**
 * Session definitions: what a play session asks and how it is played.
 *
 * A session is a campaign level, a practice set or a review queue; all three
 * use the same runner. Campaign levels are built here; practice and review
 * sessions are built by their pages.
 *
 * Each region has 3 levels; level 3 is the Boss Incident (design spec §2).
 * For now levels are built from the region's questions by difficulty. Once
 * the full question bank exists (M5), levels can get hand-picked pools
 * without changing the level runner.
 */
import { getRegion, type DomainId } from '@/content/regions'
import { questionsInDomain } from '@/content/bank'
import type { Question } from '@/content/schema'
import { parSecondsFor } from '@/engine/scoring'
import { shuffle } from '@/lib/shuffle'

import type { LevelNumber, SessionKind } from '@/engine/progress'

export type { LevelNumber }

export const LEVEL_NUMBERS: readonly LevelNumber[] = [1, 2, 3]

/** Most questions asked in one level, so a level stays 3–5 minutes. */
export const MAX_QUESTIONS_PER_LEVEL = 10

/** Boss time limit as a multiple of par time: tight, but fair. */
export const BOSS_TIME_FACTOR = 1.5

/** Hearts a player has in a boss fight. */
export const BOSS_HEARTS = 3

/** Free hint tokens per boss run. A token pays for a hint instead of XP. */
export const BOSS_HINT_TOKENS = 2

export interface SessionDef {
  kind: SessionKind
  /** Main heading, e.g. "Stage 1 · Scout" or the boss's name. */
  title: string
  /** Context line above the title, e.g. the region name or "Practice". */
  subtitle: string
  /** Accent colour (the region's), used for the boss title and health bar. */
  color?: string
  boss: boolean
  questions: Question[]
  /** Boss only: seconds of answering time before the boss wins. */
  timeLimitSeconds?: number
  /** Campaign only: which level this is, so the result can be saved. */
  campaign?: { domain: DomainId; number: LevelNumber }
}

/** Story names of the two stages before the boss (see docs/STORY.md). */
const LEVEL_TITLES: Record<1 | 2, string> = { 1: 'Scout', 2: 'Raid' }

/**
 * Builds a playable level, with questions in a fresh random order each attempt.
 * Returns undefined if the region has no questions yet.
 */
export function buildLevel(
  domain: DomainId,
  number: LevelNumber,
  random: () => number = Math.random,
): SessionDef | undefined {
  const pool = questionsInDomain(domain)
  if (pool.length === 0) return undefined

  // Level 1 warms up with easier questions, level 2 leans harder, and the boss
  // mixes everything. Fall back to the whole pool while the bank is small.
  const byLevel: Record<LevelNumber, Question[]> = {
    1: pool.filter((q) => q.difficulty <= 2),
    2: pool.filter((q) => q.difficulty >= 2),
    3: pool,
  }
  const chosen = byLevel[number].length >= 3 ? byLevel[number] : pool
  const questions = shuffle(chosen, random).slice(0, MAX_QUESTIONS_PER_LEVEL)

  const region = getRegion(domain)
  const boss = number === 3
  return {
    kind: 'campaign',
    campaign: { domain, number },
    subtitle: region.name,
    color: region.color,
    boss,
    title: boss ? region.boss : `Stage ${number} · ${LEVEL_TITLES[number]}`,
    questions,
    timeLimitSeconds: boss
      ? Math.round(parSecondsFor(questions.map((q) => q.format)) * BOSS_TIME_FACTOR)
      : undefined,
  }
}

/** Parses the `:level` route segment. */
export function parseLevelNumber(value: string | undefined): LevelNumber | undefined {
  const n = Number(value)
  return n === 1 || n === 2 || n === 3 ? n : undefined
}
