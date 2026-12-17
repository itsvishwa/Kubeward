/**
 * Badges (design spec §5): small, one-off achievements. Kept light on
 * purpose: most come naturally from playing, and none require grinding.
 *
 * Listed in display order, by family (the badge cabinet and the medal frames
 * follow it). Each badge has a pure check run after every finished session. Checks look at
 * the *updated* save plus the session that just ended.
 */
import { REGIONS } from '../content/regions.js'
import type { ApplyContext, SaveData, SessionSummary } from './progress.js'
import { isMastered } from './leitner.js'
import { rankFor } from './ranks.js'

export interface BadgeDef {
  id: string
  name: string
  description: string
  check: (save: SaveData, session: SessionSummary, ctx: ApplyContext) => boolean
}

/** Every boss level (level 3) the player has beaten. */
function bossesDefeated(save: SaveData): number {
  return REGIONS.filter((r) => save.levels[`${r.id}:3`]?.cleared).length
}

export const BADGES = [
  // Milestones
  {
    id: 'first-steps',
    name: 'Hello, Cluster',
    description: 'Answer your first question.',
    check: (save) => save.stats.answered >= 1,
  },
  {
    id: 'first-clear',
    name: 'Ready 1/1',
    description: 'Clear your first stage.',
    check: (save) => Object.values(save.levels).some((l) => l.cleared),
  },
  {
    id: 'century',
    name: 'Hundred Pods',
    description: 'Answer 100 questions.',
    check: (save) => save.stats.answered >= 100,
  },
  {
    id: 'control-plane',
    name: 'Promoted',
    description: 'Reach the Control Marshal rank.',
    check: (save) => rankFor(save.xp).rank.minXp >= 4000,
  },
  // Campaign and bosses
  {
    id: 'first-boss',
    name: 'Incident Commander',
    description: 'Defeat your first boss.',
    check: (save) => bossesDefeated(save) >= 1,
  },
  {
    id: 'no-hint-boss',
    name: 'No kubectl explain',
    description: 'Defeat a boss without using any hints.',
    check: (_save, s) => s.outcome === 'victory' && s.records.every((r) => r.hintsUsed === 0),
  },
  {
    id: 'all-bosses',
    name: 'Cluster Warden',
    description: 'Free every region by beating its boss.',
    check: (save) => bossesDefeated(save) === REGIONS.length,
  },
  // Skill
  {
    id: 'perfect-level',
    name: 'Zero Downtime',
    description: 'Clear a stage with every answer right.',
    check: (_save, s) => s.kind === 'campaign' && s.records.length > 0 && s.accuracy === 1,
  },
  {
    id: 'three-stars',
    name: 'Three Replicas',
    description: 'Earn 3 stars on a stage.',
    check: (_save, s) => s.stars === 3,
  },
  {
    id: 'combo-10',
    name: 'Rolling Update',
    description: 'Reach a combo of 10.',
    check: (save) => save.stats.bestCombo >= 10,
  },
  {
    id: 'terminal-native',
    name: 'Terminal Native',
    description: 'Type 25 commands correctly.',
    check: (save) => save.stats.commandCorrect >= 25,
  },
  // Habit and mastery
  {
    id: 'streak-3',
    name: 'Liveness Probe',
    description: 'Play 3 days in a row.',
    check: (save) => save.streak.current >= 3,
  },
  {
    id: 'streak-7',
    name: 'Readiness Probe',
    description: 'Play 7 days in a row.',
    check: (save) => save.streak.current >= 7,
  },
  {
    id: 'reviewer',
    name: 'Reconciler',
    description: 'Finish a review session.',
    check: (save) => save.stats.reviewSessions >= 1,
  },
  {
    id: 'night-shift',
    name: 'Night Shift',
    description: 'Finish a session between midnight and 5 a.m.',
    check: (_save, _s, ctx) => ctx.hour < 5,
  },
  {
    id: 'etcd-survivor',
    name: 'etcd Survivor',
    description: 'Master every etcd question.',
    check: (save, _s, ctx) => {
      const etcd = ctx.questions.filter((q) => q.topic === 'etcd')
      return etcd.length > 0 && etcd.every((q) => isMastered(save.items[q.id]))
    },
  },
] as const satisfies readonly BadgeDef[]

export type BadgeId = (typeof BADGES)[number]['id']

const BY_ID = new Map<string, BadgeDef>(BADGES.map((b) => [b.id, b]))

export function getBadge(id: BadgeId): BadgeDef {
  return BY_ID.get(id)!
}

/** IDs of every badge whose condition holds now (earned or not). */
export function evaluateBadges(
  save: SaveData,
  session: SessionSummary,
  ctx: ApplyContext,
): BadgeId[] {
  return BADGES.filter((b) => (b.check as BadgeDef['check'])(save, session, ctx)).map((b) => b.id)
}
