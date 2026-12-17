/**
 * Saved progress: the data model, and the pure rules that update it when a
 * session (campaign level, practice or review) ends.
 *
 * Everything here is framework-free and unit tested. The Zustand store only
 * calls {@link applySession} and persists the result. In v2 the same save
 * data will sync to an account.
 */
import { REGIONS, type DomainId, type Region } from '../content/regions.js'
import type { Question, QuestionFormat } from '../content/schema.js'
import { evaluateBadges, type BadgeId } from './badges.js'
import type { DayString } from './dates.js'
import { review, type ItemProgress, type Rating } from './leitner.js'
import { rankFor } from './ranks.js'
import { EMPTY_STREAK, recordActivity, type Streak } from './streak.js'

/** Bump when the save format changes, and add a migration in {@link sanitizeSave}. */
export const SAVE_VERSION = 1

export type SessionKind = 'campaign' | 'practice' | 'review'
export type LevelNumber = 1 | 2 | 3

/**
 * How a session ended:
 * - cleared / failed: by accuracy (campaign levels, practice, review);
 * - victory: a boss beaten with hearts left;
 * - defeated / timeout: the boss won.
 */
export type Outcome = 'cleared' | 'failed' | 'victory' | 'defeated' | 'timeout'

/** What happened on one question. */
export interface AnswerRecord {
  questionId: string
  format: QuestionFormat
  correct: boolean
  hintsUsed: number
  xp: number
  /** Leitner rating derived from the answer (or chosen, for flashcards). */
  rating: Rating
}

/** Best result so far on one campaign level. */
export interface LevelProgress {
  cleared: boolean
  bestStars: number
  bestAccuracy: number
  plays: number
}

/** Answers per day, for the accuracy-over-time chart. */
export interface DayStats {
  answered: number
  correct: number
}

export interface SaveData {
  version: typeof SAVE_VERSION
  xp: number
  /** Leitner state per question id. */
  items: Record<string, ItemProgress>
  /** Per campaign level, keyed by {@link levelKey}. */
  levels: Record<string, LevelProgress>
  streak: Streak
  /** Earned badges and the day each was earned. */
  badges: Partial<Record<BadgeId, DayString>>
  stats: {
    answered: number
    correct: number
    commandCorrect: number
    reviewSessions: number
    secondsPlayed: number
    bestCombo: number
    history: Record<DayString, DayStats>
  }
}

export function emptySave(): SaveData {
  return {
    version: SAVE_VERSION,
    xp: 0,
    items: {},
    levels: {},
    streak: EMPTY_STREAK,
    badges: {},
    stats: {
      answered: 0,
      correct: 0,
      commandCorrect: 0,
      reviewSessions: 0,
      secondsPlayed: 0,
      bestCombo: 0,
      history: {},
    },
  }
}

/** Key for a campaign level in {@link SaveData.levels}, e.g. `storage:2`. */
export function levelKey(domain: DomainId, number: LevelNumber): string {
  return `${domain}:${number}`
}

// ---------- Unlock rules (design spec §2) ----------

/** Is this region freed, i.e. its boss (level 3) beaten? */
export function isRegionFreed(domain: DomainId, save: SaveData): boolean {
  return save.levels[levelKey(domain, 3)]?.cleared ?? false
}

/** Has the player already played any level of this region? */
function regionStarted(domain: DomainId, save: SaveData): boolean {
  return ([1, 2, 3] as const).some((n) => (save.levels[levelKey(domain, n)]?.plays ?? 0) > 0)
}

/**
 * A region opens when the region before it on the path is freed. A region the
 * player has already played in stays open, so saves from before this rule
 * (when most regions were open from the start) never lose access.
 */
export function isRegionUnlocked(region: Region, save: SaveData): boolean {
  if (region.unlock.kind === 'open') return true
  return isRegionFreed(region.unlock.region, save) || regionStarted(region.id, save)
}

/** Level 1 opens with its region; each later level needs the one before it cleared. */
export function isLevelUnlocked(region: Region, number: LevelNumber, save: SaveData): boolean {
  if (!isRegionUnlocked(region, save)) return false
  if (number === 1) return true
  return save.levels[levelKey(region.id, (number - 1) as LevelNumber)]?.cleared ?? false
}

/** Total stars earned in a region (0–9). */
export function regionStars(domain: DomainId, save: SaveData): number {
  return ([1, 2, 3] as const).reduce(
    (sum, n) => sum + (save.levels[levelKey(domain, n)]?.bestStars ?? 0),
    0,
  )
}

// ---------- Applying a finished session ----------

export interface SessionSummary {
  kind: SessionKind
  /** Campaign only: which level was played. */
  campaign?: { domain: DomainId; number: LevelNumber }
  boss: boolean
  outcome: Outcome
  records: AnswerRecord[]
  stars: number
  accuracy: number
  bestCombo: number
  elapsedSeconds: number
}

export interface ApplyContext {
  today: DayString
  /** Local hour 0–23, for time-of-day badges. */
  hour: number
  /** The whole question bank, for badges that look at mastery of a topic. */
  questions: readonly Question[]
}

/** What changed, so the results screen can celebrate it. */
export interface SessionRewards {
  xpGained: number
  newBadges: BadgeId[]
  /** Set when the player reached a new rank. */
  rankUp: string | undefined
  unlockedRegions: DomainId[]
}

/** Applies a finished session to the save. Returns the new save and what was earned. */
export function applySession(
  save: SaveData,
  summary: SessionSummary,
  ctx: ApplyContext,
): { save: SaveData; rewards: SessionRewards } {
  const xpGained = summary.records.reduce((sum, r) => sum + r.xp, 0)
  const correct = summary.records.filter((r) => r.correct).length

  // Leitner: each answer reschedules its question.
  const items = { ...save.items }
  for (const r of summary.records)
    items[r.questionId] = review(items[r.questionId], r.rating, ctx.today)

  // Campaign: keep the best result per level.
  const levels = { ...save.levels }
  if (summary.campaign) {
    const key = levelKey(summary.campaign.domain, summary.campaign.number)
    const prev = levels[key]
    const cleared = summary.outcome === 'cleared' || summary.outcome === 'victory'
    levels[key] = {
      cleared: (prev?.cleared ?? false) || cleared,
      bestStars: Math.max(prev?.bestStars ?? 0, summary.stars),
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, summary.accuracy),
      plays: (prev?.plays ?? 0) + 1,
    }
  }

  const day = save.stats.history[ctx.today] ?? { answered: 0, correct: 0 }
  const next: SaveData = {
    ...save,
    xp: save.xp + xpGained,
    items,
    levels,
    // Any finished session keeps the daily streak alive.
    streak: recordActivity(save.streak, ctx.today),
    stats: {
      answered: save.stats.answered + summary.records.length,
      correct: save.stats.correct + correct,
      commandCorrect:
        save.stats.commandCorrect +
        summary.records.filter((r) => r.correct && r.format === 'command').length,
      reviewSessions: save.stats.reviewSessions + (summary.kind === 'review' ? 1 : 0),
      secondsPlayed: save.stats.secondsPlayed + Math.round(summary.elapsedSeconds),
      bestCombo: Math.max(save.stats.bestCombo, summary.bestCombo),
      history: {
        ...save.stats.history,
        [ctx.today]: {
          answered: day.answered + summary.records.length,
          correct: day.correct + correct,
        },
      },
    },
  }

  const newBadges = evaluateBadges(next, summary, ctx).filter((b) => !next.badges[b])
  for (const b of newBadges) next.badges = { ...next.badges, [b]: ctx.today }

  const before = rankFor(save.xp).rank.name
  const after = rankFor(next.xp).rank.name
  const unlockedRegions = REGIONS.filter(
    (r) => !isRegionUnlocked(r, save) && isRegionUnlocked(r, next),
  ).map((r) => r.id)

  return {
    save: next,
    rewards: {
      xpGained,
      newBadges,
      rankUp: after !== before ? after : undefined,
      unlockedRegions,
    },
  }
}

// ---------- Import / load validation ----------

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

/**
 * Checks untrusted data (localStorage, or an imported file) and returns a clean
 * SaveData, or undefined if it isn't a Kubeward save. Unknown or malformed
 * entries are dropped rather than failing the whole import.
 *
 * Hand-written rather than Zod, so validation doesn't add Zod to the bundle.
 */
export function sanitizeSave(raw: unknown): SaveData | undefined {
  if (!isRecord(raw) || raw.version !== SAVE_VERSION || !isNum(raw.xp)) return undefined
  const save = emptySave()
  save.xp = Math.max(0, raw.xp)

  if (isRecord(raw.items)) {
    for (const [id, p] of Object.entries(raw.items)) {
      if (
        isRecord(p) &&
        isNum(p.box) &&
        isDay(p.due) &&
        isNum(p.seen) &&
        isNum(p.correct) &&
        isDay(p.lastSeen)
      ) {
        save.items[id] = {
          box: Math.min(5, Math.max(0, Math.round(p.box))),
          due: p.due,
          seen: p.seen,
          correct: p.correct,
          lastSeen: p.lastSeen,
        }
      }
    }
  }

  if (isRecord(raw.levels)) {
    for (const [key, l] of Object.entries(raw.levels)) {
      if (isRecord(l) && typeof l.cleared === 'boolean' && isNum(l.bestStars)) {
        save.levels[key] = {
          cleared: l.cleared,
          bestStars: Math.min(3, Math.max(0, l.bestStars)),
          bestAccuracy: isNum(l.bestAccuracy) ? l.bestAccuracy : 0,
          plays: isNum(l.plays) ? l.plays : 0,
        }
      }
    }
  }

  const s = raw.streak
  if (isRecord(s) && isNum(s.current) && isNum(s.best)) {
    save.streak = {
      current: s.current,
      best: s.best,
      lastDay: isDay(s.lastDay) ? s.lastDay : undefined,
    }
  }

  if (isRecord(raw.badges)) {
    for (const [id, day] of Object.entries(raw.badges)) {
      if (isDay(day)) save.badges[id as BadgeId] = day
    }
  }

  const st = raw.stats
  if (isRecord(st)) {
    for (const key of [
      'answered',
      'correct',
      'commandCorrect',
      'reviewSessions',
      'secondsPlayed',
      'bestCombo',
    ] as const) {
      if (isNum(st[key])) save.stats[key] = st[key]
    }
    if (isRecord(st.history)) {
      for (const [day, d] of Object.entries(st.history)) {
        if (isDay(day) && isRecord(d) && isNum(d.answered) && isNum(d.correct)) {
          save.stats.history[day] = { answered: d.answered, correct: d.correct }
        }
      }
    }
  }

  return save
}
