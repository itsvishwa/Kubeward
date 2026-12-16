/**
 * Badges (design spec §5): small, one-off achievements. Kept light on
 * purpose: most come naturally from playing, and none require grinding.
 *
 * Each badge has a pure check run after every finished session. Checks look at
 * the *updated* save plus the session that just ended.
 */
import { REGIONS } from '../content/regions'
import type { ApplyContext, SaveData, SessionSummary } from './progress'
import { isMastered } from './leitner'
import { rankFor } from './ranks'

export interface BadgeDef {
  id: string
  name: string
  description: string
  /** A single emoji used as the badge's icon. */
  icon: string
  check: (save: SaveData, session: SessionSummary, ctx: ApplyContext) => boolean
}

/** Every boss level (level 3) the player has beaten. */
function bossesDefeated(save: SaveData): number {
  return REGIONS.filter((r) => save.levels[`${r.id}:3`]?.cleared).length
}

export const BADGES = [
  {
    id: 'first-steps',
    name: 'Hello, Cluster',
    description: 'Answer your first question.',
    icon: '👋',
    check: (save) => save.stats.answered >= 1,
  },
  {
    id: 'first-clear',
    name: 'Ready 1/1',
    description: 'Clear your first level.',
    icon: '✅',
    check: (save) => Object.values(save.levels).some((l) => l.cleared),
  },
  {
    id: 'first-boss',
    name: 'Incident Commander',
    description: 'Defeat your first boss.',
    icon: '🛡️',
    check: (save) => bossesDefeated(save) >= 1,
  },
  {
    id: 'all-bosses',
    name: 'Cluster Warden',
    description: 'Defeat the boss of every region.',
    icon: '👑',
    check: (save) => bossesDefeated(save) === REGIONS.length,
  },
  {
    id: 'perfect-level',
    name: 'Zero Downtime',
    description: 'Finish a campaign level with every answer right.',
    icon: '🎯',
    check: (_save, s) => s.kind === 'campaign' && s.records.length > 0 && s.accuracy === 1,
  },
  {
    id: 'three-stars',
    name: 'Three Replicas',
    description: 'Earn 3 stars on a level.',
    icon: '⭐',
    check: (_save, s) => s.stars === 3,
  },
  {
    id: 'combo-10',
    name: 'Rolling Update',
    description: 'Reach a combo of 10.',
    icon: '🔥',
    check: (save) => save.stats.bestCombo >= 10,
  },
  {
    id: 'no-hint-boss',
    name: 'No kubectl explain',
    description: 'Defeat a boss without using any hints.',
    icon: '🧠',
    check: (_save, s) => s.outcome === 'victory' && s.records.every((r) => r.hintsUsed === 0),
  },
  {
    id: 'etcd-survivor',
    name: 'etcd Survivor',
    description: 'Master every etcd question.',
    icon: '💾',
    check: (save, _s, ctx) => {
      const etcd = ctx.questions.filter((q) => q.topic === 'etcd')
      return etcd.length > 0 && etcd.every((q) => isMastered(save.items[q.id]))
    },
  },
  {
    id: 'night-shift',
    name: 'Night Shift',
    description: 'Finish a session between midnight and 5 a.m.',
    icon: '🌙',
    check: (_save, _s, ctx) => ctx.hour < 5,
  },
  {
    id: 'streak-3',
    name: 'Liveness Probe',
    description: 'Play 3 days in a row.',
    icon: '📅',
    check: (save) => save.streak.current >= 3,
  },
  {
    id: 'streak-7',
    name: 'Readiness Probe',
    description: 'Play 7 days in a row.',
    icon: '🗓️',
    check: (save) => save.streak.current >= 7,
  },
  {
    id: 'reviewer',
    name: 'Reconciler',
    description: 'Finish a review session.',
    icon: '🔁',
    check: (save) => save.stats.reviewSessions >= 1,
  },
  {
    id: 'century',
    name: 'Hundred Pods',
    description: 'Answer 100 questions.',
    icon: '💯',
    check: (save) => save.stats.answered >= 100,
  },
  {
    id: 'terminal-native',
    name: 'Terminal Native',
    description: 'Type 25 commands correctly.',
    icon: '⌨️',
    check: (save) => save.stats.commandCorrect >= 25,
  },
  {
    id: 'control-plane',
    name: 'Promoted',
    description: 'Reach the Control Plane rank.',
    icon: '🎖️',
    check: (save) => rankFor(save.xp).rank.minXp >= 4000,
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
