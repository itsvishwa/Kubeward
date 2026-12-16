/**
 * RankBadge: the player's rank, total XP and progress to the next rank.
 * `compact` is the small version for the header bar.
 */
import { rankFor } from '@/engine/ranks'
import { Panel } from './Panel'

export function RankBadge({ xp, compact = false }: { xp: number; compact?: boolean }) {
  const { rank, next, progress } = rankFor(xp)
  const label = next
    ? `${rank.name}, ${xp} XP, ${next.minXp - xp} XP to ${next.name}`
    : `${rank.name}, ${xp} XP, top rank`

  if (compact) {
    return (
      <span
        className="border-line flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
        title={label}
      >
        <span className="font-semibold">{rank.name}</span>
        <span className="bg-surface-2 h-1.5 w-12 overflow-hidden rounded-full" aria-hidden="true">
          <span className="bg-accent block h-full" style={{ width: `${progress * 100}%` }} />
        </span>
        <span className="text-accent font-mono">{xp} XP</span>
        <span className="sr-only">{label}</span>
      </span>
    )
  }

  return (
    <Panel className="w-56 px-4 py-3" aria-label={label}>
      <p className="text-muted text-xs">Rank</p>
      <p className="text-lg font-semibold">{rank.name}</p>
      <div
        className="bg-surface-2 mt-2 h-1.5 overflow-hidden rounded-full"
        role="progressbar"
        aria-label="Progress to next rank"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div className="bg-accent h-full rounded-full" style={{ width: `${progress * 100}%` }} />
      </div>
      <p className="text-muted mt-1.5 font-mono text-xs">
        {xp} XP{next ? ` · ${next.minXp - xp} to ${next.name}` : ' · top rank'}
      </p>
    </Panel>
  )
}
