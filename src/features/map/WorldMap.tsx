/**
 * WorldMap: the illustrated sea chart of the five regions.
 *
 * Pure SVG (no image assets): a soft nebula backdrop, dashed sailing routes
 * between regions, and one glowing "island" per region with its stars earned.
 * Islands are real buttons, so the map works with the keyboard and screen readers.
 */
import { motion } from 'motion/react'
import type { DomainId, Region } from '@/content/regions'

/** Island positions on the 1000×600 chart. Map order follows the routes. */
const POSITIONS: Record<DomainId, { x: number; y: number }> = {
  architecture: { x: 170, y: 170 },
  workloads: { x: 480, y: 110 },
  networking: { x: 820, y: 190 },
  storage: { x: 720, y: 450 },
  troubleshooting: { x: 330, y: 440 },
}

/** Sailing routes drawn between islands (purely decorative). */
const ROUTES: [DomainId, DomainId][] = [
  ['architecture', 'workloads'],
  ['workloads', 'networking'],
  ['networking', 'storage'],
  ['storage', 'troubleshooting'],
  ['troubleshooting', 'architecture'],
]

export interface IslandState {
  region: Region
  unlocked: boolean
  /** Stars earned in the region, 0–9. */
  stars: number
  /** Mastery of the region's questions, 0–1. */
  mastery: number
}

interface WorldMapProps {
  islands: IslandState[]
  selected: DomainId
  onSelect: (id: DomainId) => void
}

export function WorldMap({ islands, selected, onSelect }: WorldMapProps) {
  return (
    <div className="border-line relative overflow-hidden rounded-2xl border">
      <svg viewBox="0 0 1000 600" className="block w-full" role="presentation">
        <defs>
          <radialGradient id="sea" cx="50%" cy="45%" r="75%">
            <stop offset="0" stopColor="var(--surface-2)" />
            <stop offset="1" stopColor="var(--bg)" />
          </radialGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        <rect width="1000" height="600" fill="url(#sea)" />

        {/* Faint chart grid, like a nautical map. */}
        <g stroke="var(--line)" strokeOpacity="0.35" strokeWidth="1">
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`v${i}`} x1={(i + 1) * 100} y1="0" x2={(i + 1) * 100} y2="600" />
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={(i + 1) * 100} x2="1000" y2={(i + 1) * 100} />
          ))}
        </g>

        {/* Compass rose in the corner. */}
        <g transform="translate(925 530)" fill="var(--muted)" opacity="0.6">
          <path d="M0 -34 L6 -6 L34 0 L6 6 L0 34 L-6 6 L-34 0 L-6 -6 Z" />
          <text y="-42" textAnchor="middle" fontSize="12" fontFamily="var(--font-mono)">
            N
          </text>
        </g>

        {ROUTES.map(([from, to]) => {
          const a = POSITIONS[from]
          const b = POSITIONS[to]
          // Curve each route gently through a point offset from its midpoint.
          const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.15
          const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.15
          return (
            <path
              key={`${from}-${to}`}
              d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}
              fill="none"
              stroke="var(--muted)"
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeDasharray="2 10"
              strokeLinecap="round"
            />
          )
        })}

        {islands.map(({ region, unlocked }) => {
          const { x, y } = POSITIONS[region.id]
          return (
            <circle
              key={`glow-${region.id}`}
              cx={x}
              cy={y}
              r="58"
              fill={unlocked ? region.color : 'var(--muted)'}
              opacity={unlocked ? 0.35 : 0.1}
              filter="url(#glow)"
            />
          )
        })}
      </svg>

      {/* Islands are HTML buttons positioned over the SVG, for real focus and labels. */}
      <ul aria-label="Regions">
        {islands.map((island, i) => (
          <li
            key={island.region.id}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${POSITIONS[island.region.id].x / 10}%`,
              top: `${POSITIONS[island.region.id].y / 6}%`,
            }}
          >
            <Island
              island={island}
              selected={island.region.id === selected}
              delay={0.06 * i}
              onSelect={() => onSelect(island.region.id)}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Island({
  island,
  selected,
  delay,
  onSelect,
}: {
  island: IslandState
  selected: boolean
  delay: number
  onSelect: () => void
}) {
  const { region, unlocked, stars, mastery } = island
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${region.name}, ${unlocked ? `${stars} of 9 stars, ${Math.round(mastery * 100)}% mastered` : 'locked'}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.3 }}
      whileHover={{ scale: 1.06 }}
      className="group flex flex-col items-center gap-2 rounded-2xl p-2"
      style={{ ['--region' as string]: unlocked ? region.color : 'var(--muted)' }}
    >
      {/* The island: a ring that fills with the region colour as mastery grows. */}
      <span
        className={`relative flex h-20 w-20 items-center justify-center rounded-full border-2 transition ${
          selected ? 'shadow-[0_0_0_6px_color-mix(in_oklab,var(--region)_30%,transparent)]' : ''
        }`}
        style={{
          borderColor: 'var(--region)',
          background: `conic-gradient(color-mix(in oklab, var(--region) 45%, transparent) ${mastery * 360}deg, var(--surface) 0deg)`,
        }}
      >
        <span className="bg-surface flex h-14 w-14 items-center justify-center rounded-full text-2xl">
          {unlocked ? <RegionGlyph id={region.id} /> : <span aria-hidden="true">🔒</span>}
        </span>
      </span>
      <span
        className={`rounded-lg px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${
          selected ? 'bg-surface-2 text-text' : 'text-text/90'
        }`}
      >
        {region.name}
      </span>
      <span aria-hidden="true" className="text-xs tracking-wide">
        {Array.from({ length: 9 }, (_, n) => (
          <span key={n} className={n < stars ? 'text-warning' : 'text-line'}>
            ★
          </span>
        ))}
      </span>
    </motion.button>
  )
}

/** A small emoji emblem per region. */
function RegionGlyph({ id }: { id: DomainId }) {
  const glyphs: Record<DomainId, string> = {
    architecture: '🏰',
    workloads: '⚓',
    networking: '🧭',
    storage: '🐚',
    troubleshooting: '🌀',
  }
  return <span aria-hidden="true">{glyphs[id]}</span>
}
