/**
 * WorldMap: the sea chart of the five regions.
 *
 * Layers, back to front:
 *   1. the chart background (CSS `.sea-chart`: deep water, nebula glow, grid, stars),
 *   2. an SVG overlay with dashed sailing routes and two ships,
 *   3. one island painting per region (src/assets/islands, with a drawn
 *      placeholder if one is missing), which gets a glowing ring when selected,
 *   4. one label per region: a mastery ring, name, stars and boss. The label is
 *      the real button, so the map works with the keyboard and screen readers.
 *
 * The chart is laid out once on a fixed 1000×625 stage and the whole stage is
 * scaled to the width it gets, so islands, labels, routes and ships always line
 * up the same way, whatever the screen size.
 * The chart always uses the dark palette (data-theme="dark"), like a night sea,
 * because the island art is painted for it.
 */
import { motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { DomainId, Region } from '@/content/regions'
import { AnchorIcon, LockIcon } from '@/ui/icons'
import { Ring } from '@/ui/Ring'
import { islandImage } from './islandArt'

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

/**
 * Where each region sits, in % of the chart: the island's centre and width,
 * and the top-left corner of its label.
 */
const LAYOUT: Record<
  DomainId,
  { island: { x: number; y: number; w: number }; label: { x: number; y: number } }
> = {
  architecture: { island: { x: 20, y: 23.5, w: 19 }, label: { x: 7, y: 37.5 } },
  workloads: { island: { x: 76, y: 22, w: 23 }, label: { x: 65, y: 37 } },
  networking: { island: { x: 49, y: 45, w: 21 }, label: { x: 39.5, y: 61 } },
  storage: { island: { x: 22, y: 69, w: 16 }, label: { x: 13, y: 81 } },
  troubleshooting: { island: { x: 78, y: 65, w: 21 }, label: { x: 66, y: 79 } },
}

/**
 * Sailing routes: from one island's edge to the next, in chart % (x of the
 * width, y of the height), with how far the curve bows sideways (in overlay
 * units) and whether a ship sails on it. Purely decorative.
 */
interface Route {
  from: DomainId
  to: DomainId
  start: [number, number]
  end: [number, number]
  bend: number
  ship?: boolean
}

const ROUTES: Route[] = [
  {
    from: 'architecture',
    to: 'workloads',
    start: [30, 29],
    end: [64.5, 21],
    bend: -60,
    ship: true,
  },
  { from: 'workloads', to: 'networking', start: [67, 33], end: [59.5, 45], bend: -40 },
  { from: 'networking', to: 'storage', start: [39, 52], end: [27, 61], bend: 30 },
  {
    from: 'storage',
    to: 'troubleshooting',
    start: [30, 70],
    end: [67.5, 66],
    bend: 95,
    ship: true,
  },
]

/** The overlay's coordinate box (16:10, like the chart). */
const VB = { w: 1600, h: 1000 }
const toVB = ([x, y]: [number, number]): [number, number] => [(x / 100) * VB.w, (y / 100) * VB.h]

/** A cubic curve from a to b, bowed sideways by `bend`; also its midpoint (for the ship). */
function routeGeometry(route: Route) {
  const a = toVB(route.start)
  const b = toVB(route.end)
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy) || 1
  // Unit normal to the line from a to b.
  const nx = -dy / len
  const ny = dx / len
  const c1: [number, number] = [a[0] + dx / 3 + nx * route.bend, a[1] + dy / 3 + ny * route.bend]
  const c2: [number, number] = [
    a[0] + (2 * dx) / 3 + nx * route.bend,
    a[1] + (2 * dy) / 3 + ny * route.bend,
  ]
  // Point at t = 0.5 on the cubic.
  const mid: [number, number] = [
    (a[0] + 3 * c1[0] + 3 * c2[0] + b[0]) / 8,
    (a[1] + 3 * c1[1] + 3 * c2[1] + b[1]) / 8,
  ]
  return { a, b, mid, d: `M${a[0]} ${a[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${b[0]} ${b[1]}` }
}

const pct = (n: number) => `${n}%`

/** The design size of the chart; it is scaled to fit its container. */
const STAGE = { w: 1000, h: 625 }

/** Scale factor that fits the stage into the element's current width. */
function useStageScale() {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / STAGE.w)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, scale }
}

/** Colour for a region on the chart: its own colour, or slate while locked. */
const LOCKED_COLOR = '#56618c'

export function WorldMap({ islands, selected, onSelect }: WorldMapProps) {
  const byId = Object.fromEntries(islands.map((i) => [i.region.id, i])) as Record<
    DomainId,
    IslandState
  >

  const { ref, scale } = useStageScale()

  return (
    <div
      ref={ref}
      data-theme="dark"
      className="sea-chart border-line text-text relative aspect-[16/10] overflow-hidden rounded-3xl border"
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: STAGE.w,
          height: STAGE.h,
          transform: `scale(${scale ?? 1})`,
          // Hidden until measured, so the chart never flashes at the wrong size.
          visibility: scale === null ? 'hidden' : 'visible',
        }}
      >
        <ChartOverlay byId={byId} />

        {islands.map((island, i) => (
          <IslandArt
            key={island.region.id}
            island={island}
            selected={island.region.id === selected}
            delay={0.06 * i}
            onSelect={() => onSelect(island.region.id)}
          />
        ))}

        <ul aria-label="Regions">
          {islands.map((island) => (
            <li
              key={island.region.id}
              className="absolute"
              style={{
                left: pct(LAYOUT[island.region.id].label.x),
                top: pct(LAYOUT[island.region.id].label.y),
              }}
            >
              <IslandLabel
                island={island}
                selected={island.region.id === selected}
                onSelect={() => onSelect(island.region.id)}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Sailing routes and ships. */
function ChartOverlay({ byId }: { byId: Record<DomainId, IslandState> }) {
  const routes = ROUTES.map((r) => ({ ...r, ...routeGeometry(r) }))
  return (
    <svg
      viewBox={`0 0 ${VB.w} ${VB.h}`}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        {routes.map(({ from, to, a, b }) => (
          <linearGradient
            key={`${from}-${to}`}
            id={`route-${from}-${to}`}
            gradientUnits="userSpaceOnUse"
            x1={a[0]}
            y1={a[1]}
            x2={b[0]}
            y2={b[1]}
          >
            <stop offset="0" stopColor={byId[from].region.color} />
            <stop offset="1" stopColor={byId[to].region.color} />
          </linearGradient>
        ))}
      </defs>

      {routes.map(({ from, to, d, a, b }) => {
        // A route into a locked region is faded.
        const open = byId[to].unlocked
        return (
          <g key={`${from}-${to}`} opacity={open ? 0.9 : 0.35}>
            <path
              d={d}
              fill="none"
              stroke={`url(#route-${from}-${to})`}
              strokeWidth="3"
              strokeDasharray="10 10"
              strokeLinecap="round"
            />
            {[a, b].map(([x, y], i) => {
              const color = (i === 0 ? byId[from] : byId[to]).region.color
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r="15" fill={color} opacity="0.22" />
                  <circle cx={x} cy={y} r="7" fill={color} />
                </g>
              )
            })}
          </g>
        )
      })}

      {routes.map(({ from, to, ship, mid }) =>
        ship ? (
          <g key={`ship-${from}-${to}`} transform={`translate(${mid[0]} ${mid[1] + 14})`}>
            <g className="ship-bob">
              <Ship />
            </g>
          </g>
        ) : null,
      )}
    </svg>
  )
}

/** A small sailing ship, about 60 units wide, centred on its waterline. */
function Ship() {
  return (
    <g transform="translate(-30 -40)">
      <path d="M6 40 L54 40 L46 52 L14 52 Z" fill="#5a3b22" stroke="#2a1a0e" strokeWidth="1.5" />
      <path d="M30 4 V40" stroke="#2a1a0e" strokeWidth="2.5" />
      <path d="M31 6 C44 12 46 26 44 36 L31 36 Z" fill="#e9e2cf" />
      <path d="M29 10 C20 16 18 28 20 36 L29 36 Z" fill="#d6ceb8" />
      <path d="M30 4 L40 7 L30 10" fill="#ff5d73" />
      <path
        d="M0 56 q8 -5 16 0 t16 0 t16 0 t16 0"
        stroke="#4fd1e8"
        strokeOpacity="0.5"
        strokeWidth="2"
        fill="none"
      />
    </g>
  )
}

/** The island picture. Clicking it selects the region; the label is the real control. */
function IslandArt({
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
  const { region, unlocked } = island
  const { x, y, w } = LAYOUT[region.id].island
  const src = islandImage(region.id)

  return (
    <motion.div
      aria-hidden="true"
      onClick={onSelect}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="absolute aspect-square cursor-pointer"
      style={
        {
          left: pct(x - w / 2),
          // 16:10 chart, square island box: its height is 1.6 × its width in chart %.
          top: pct(y - w * 0.8),
          width: pct(w),
          '--region': unlocked ? region.color : LOCKED_COLOR,
        } as CSSProperties
      }
    >
      {/* Selection: a glowing ring on the water under the island, with an anchor. */}
      {selected && (
        <>
          <span className="island-ring absolute inset-x-[2%] top-[40%] bottom-[6%] rounded-[50%] border-[3px] border-[var(--region)]" />
        </>
      )}
      <div
        className={`island-float relative h-full w-full transition duration-300 hover:scale-[1.04] ${
          unlocked ? '' : 'brightness-[0.8] saturate-[0.55]'
        } ${selected ? 'scale-[1.03]' : ''}`}
        style={{ animationDelay: `${-delay * 25}s` }}
      >
        {src ? (
          <img src={src} alt="" className="h-full w-full object-contain" draggable={false} />
        ) : (
          <IslandPlaceholder region={region} />
        )}
      </div>
      {/* Locked: a lock badge in the middle of the (muted) painting. */}
      {!unlocked && (
        <span className="absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-[#081129]/80 text-xl text-[#c9d2f0] backdrop-blur-sm">
          <LockIcon />
        </span>
      )}
      {/* The anchor sits on the left of the ring, in front of the island. */}
      {selected && (
        <span className="absolute top-[56%] left-[-4%] grid size-10 place-items-center rounded-full border-2 border-[var(--region)] bg-[#081129] text-xl text-[var(--region)] shadow-[0_0_12px_var(--region)]">
          <AnchorIcon />
        </span>
      )}
    </motion.div>
  )
}

/** Drawn stand-in for a region's island until its artwork is added. */
function IslandPlaceholder({ region }: { region: Region }) {
  const glyphs: Record<DomainId, string> = {
    architecture: '🏰',
    workloads: '⚓',
    networking: '🗼',
    storage: '⛏️',
    troubleshooting: '🌀',
  }
  const id = `ph-${region.id}`
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full">
      <defs>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={region.color} stopOpacity="0.85" />
          <stop offset="1" stopColor={region.color} stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={`${id}-rock`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c3566" />
          <stop offset="1" stopColor="#0c1230" />
        </linearGradient>
      </defs>
      <g transform="translate(0 50)">
        <ellipse cx="200" cy="150" rx="170" ry="70" fill={region.color} opacity="0.12" />
        <path
          d="M58 150 L342 150 L300 196 L248 236 L214 284 L192 252 L150 238 L104 196 Z"
          fill={`url(#${id}-rock)`}
          stroke={region.color}
          strokeOpacity="0.4"
        />
        <ellipse cx="200" cy="150" rx="144" ry="52" fill={`url(#${id}-top)`} />
        <ellipse cx="200" cy="146" rx="120" ry="40" fill="#0b1438" opacity="0.35" />
        <text x="200" y="160" textAnchor="middle" fontSize="88">
          {glyphs[region.id]}
        </text>
      </g>
    </svg>
  )
}

/** The region's label and the map's real button: mastery ring, name, stars and boss. */
function IslandLabel({
  island,
  selected,
  onSelect,
}: {
  island: IslandState
  selected: boolean
  onSelect: () => void
}) {
  const { region, unlocked, stars, mastery } = island
  const percent = Math.round(mastery * 100)
  const color = unlocked ? region.color : LOCKED_COLOR
  // A gated region that has just opened gets an "Unlocked" tag until its first star.
  const fresh = unlocked && region.unlock.kind !== 'open' && stars === 0

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="group flex items-center gap-3 rounded-2xl p-1.5 text-left [text-shadow:0_1px_8px_#060a1a]"
    >
      <Ring value={mastery} size={62} thickness={5} color={color}>
        <span className="font-mono text-base font-bold">{percent}%</span>
        <span className="text-muted mt-0.5 text-[9px]">Mastered</span>
      </Ring>
      <span className="min-w-0">
        {(selected || !unlocked || fresh) && (
          <span
            className="mb-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase [text-shadow:none]"
            style={{
              background: unlocked ? color : '#24305c',
              color: unlocked ? '#060a1a' : '#c9d2f0',
            }}
          >
            {!unlocked && <LockIcon />}
            {selected ? 'Selected' : unlocked ? 'Unlocked' : 'Locked'}
          </span>
        )}
        <span className="block text-lg leading-tight font-semibold whitespace-nowrap group-hover:underline">
          {region.name}
        </span>
        <span className="mt-0.5 block font-mono text-sm">
          {stars}/9 <span className="text-warning">★</span>
          <span className="sr-only"> stars</span>
        </span>
        <span className="text-muted block text-sm whitespace-nowrap">{region.boss}</span>
      </span>
    </button>
  )
}
