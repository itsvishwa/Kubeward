/**
 * RankBadge: the player's rank, XP and progress to the next rank.
 *
 * - `compact`: the header chip (rank emblem, name, "2,450 / 4,000 XP", bar).
 * - default: the "Rank" stat card used on the map and the profile.
 */
import { useId } from 'react'
import { rankFor } from '@/engine/ranks'
import { Panel } from './Panel'

const fmt = (n: number) => n.toLocaleString('en-US')

/** Violet-to-cyan hexagon emblem with a cube inside: the rank insignia. */
export function RankEmblem({ className = 'size-8' }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <path
        d="M16 2 28 9v14l-12 7-12-7V9Z"
        fill={`url(#${id})`}
        fillOpacity="0.25"
        stroke={`url(#${id})`}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16 9 22 12.5v7L16 23l-6-3.5v-7Z M10 12.5 16 16l6-3.5 M16 16v7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The rank progress bar: violet to cyan. */
function Bar({ progress, className = '' }: { progress: number; className?: string }) {
  return (
    <span className={`bg-line/70 block h-1.5 overflow-hidden rounded-full ${className}`}>
      <span
        className="from-accent-2 to-accent block h-full rounded-full bg-gradient-to-r"
        style={{ width: `${Math.max(progress * 100, 2)}%` }}
      />
    </span>
  )
}

export function RankBadge({ xp, compact = false }: { xp: number; compact?: boolean }) {
  const { rank, next, progress } = rankFor(xp)
  const label = next
    ? `${rank.name}, ${fmt(xp)} XP, ${fmt(next.minXp - xp)} XP to ${next.name}`
    : `${rank.name}, ${fmt(xp)} XP, top rank`

  if (compact) {
    return (
      <span
        className="game-plate flex h-12 w-48 items-center gap-2.5 rounded-xl px-3 xl:w-72 xl:gap-3 xl:px-3.5 2xl:w-80"
        title={label}
      >
        <RankEmblem />
        {/* The rank's title gets the whole first line; the XP sits beside the bar. */}
        <span className="min-w-0 flex-1" aria-hidden="true">
          <span className="block truncate leading-tight font-semibold">{rank.name}</span>
          <span className="mt-1 flex items-center gap-2">
            <Bar progress={progress} className="flex-1" />
            <span className="text-muted hidden shrink-0 font-mono text-[11px] leading-none whitespace-nowrap xl:inline">
              {fmt(xp)}
              {next ? ` / ${fmt(next.minXp)}` : ''} XP
            </span>
          </span>
        </span>
        <span className="sr-only">{label}</span>
      </span>
    )
  }

  return (
    <Panel className="flex w-52 flex-col items-center justify-center text-center">
      <p className="text-muted flex items-center gap-2 text-xs tracking-widest uppercase">
        <RankEmblem className="size-6" /> Rank
      </p>
      <p className="mt-2 text-2xl font-bold tracking-tight">{rank.name}</p>
      <div
        className="mt-3 w-full"
        role="progressbar"
        aria-label="Progress to next rank"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <Bar progress={progress} />
      </div>
      <p className="text-muted mt-2 font-mono text-xs" title={label}>
        {fmt(xp)}
        {next ? ` / ${fmt(next.minXp)}` : ''} XP
      </p>
    </Panel>
  )
}
