/**
 * WorldMap: the painted chart of the five regions.
 *
 * Layers, back to front:
 *   1. the painted sea chart (src/assets/map/sea-chart.webp): a torn-edged
 *      starry sea with a glowing spot for each region and the routes between
 *      them already painted in,
 *   2. two small ships bobbing on the painted routes,
 *   3. one island painting per region, standing on its spot (src/assets/islands,
 *      with a drawn placeholder if one is missing); the selected one gets a ring,
 *   4. one label per region: a mastery ring, name, stars and boss. The label is
 *      the real button, so the map works with the keyboard and screen readers.
 *
 * The chart is laid out once on a fixed stage the shape of the painting, and the
 * whole stage is scaled to the width it gets, so everything lines up the same
 * way at any screen size. Labels use the dark palette (data-theme="dark") in
 * both themes, because they sit on the dark painting.
 */
import { motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { DomainId, Region } from '@/content/regions'
import { AnchorIcon, LockIcon } from '@/ui/icons'
import { Ring } from '@/ui/Ring'
import seaChart from '@/assets/map/sea-chart.webp'
import { islandImage } from './islandArt'

export interface IslandState {
  region: Region
  unlocked: boolean
  /** Stars earned in the region, 0–9. */
  stars: number
  /** Mastery of the region's questions, 0–1. */
  mastery: number
  /** The region's boss is beaten: the region is freed (story term). */
  freed: boolean
}

interface WorldMapProps {
  islands: IslandState[]
  selected: DomainId
  onSelect: (id: DomainId) => void
}

/**
 * Where each region sits, in % of the chart: the island's centre and width
 * (each island stands on its painted spot), and the top-left of its label.
 */
const LAYOUT: Record<
  DomainId,
  { island: { x: number; y: number; w: number }; label: { x: number; y: number } }
> = {
  architecture: { island: { x: 27.5, y: 30, w: 17 }, label: { x: 3, y: 44 } },
  workloads: { island: { x: 55, y: 19.7, w: 17 }, label: { x: 65, y: 11 } },
  networking: { island: { x: 78.5, y: 39.5, w: 16 }, label: { x: 48.5, y: 45 } },
  storage: { island: { x: 63, y: 69.5, w: 15 }, label: { x: 72, y: 77 } },
  troubleshooting: { island: { x: 31, y: 67.8, w: 16 }, label: { x: 6, y: 80 } },
}

/** Ships sailing on the painted routes, in % of the chart. */
const SHIPS: [number, number][] = [
  [41.7, 30.3],
  [47.9, 82.8],
]

const pct = (n: number) => `${n}%`

/** The design size of the chart; it is scaled to fit its container. */
const STAGE = { w: 1000, h: 604 }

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
  const { ref, scale } = useStageScale()

  return (
    <div ref={ref} data-theme="dark" className="text-text relative aspect-[1000/604]">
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
        <img
          src={seaChart}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full select-none"
        />
        <Ships />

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

/** Two ships bobbing on the painted routes (decorative). */
function Ships() {
  return (
    <svg
      viewBox={`0 0 ${STAGE.w} ${STAGE.h}`}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {SHIPS.map(([x, y]) => (
        <g
          key={`${x}-${y}`}
          transform={`translate(${(x / 100) * STAGE.w} ${(y / 100) * STAGE.h}) scale(0.55)`}
        >
          <g className="ship-bob">
            <Ship />
          </g>
        </g>
      ))}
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
          // A square island box: its height in % of the chart is w × (stage width / height).
          top: pct(y - (w * STAGE.w) / STAGE.h / 2),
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
        style={{
          animationDelay: `${-delay * 25}s`,
          // The selected island glows in its region colour.
          filter: selected ? 'drop-shadow(0 0 14px var(--region))' : undefined,
        }}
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
  const { region, unlocked, stars, mastery, freed } = island
  const percent = Math.round(mastery * 100)
  const color = unlocked ? region.color : LOCKED_COLOR
  // A gated region that has just opened gets an "Unlocked" tag until its first star.
  const fresh = unlocked && region.unlock.kind !== 'open' && stars === 0

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="group flex items-center gap-3 rounded-2xl bg-[#060a1a]/55 py-1.5 pr-4 pl-1.5 text-left backdrop-blur-[2px] [text-shadow:0_1px_8px_#060a1a]"
    >
      <Ring value={mastery} size={62} thickness={5} color={color}>
        <span className="font-mono text-base font-bold">{percent}%</span>
        <span className="text-muted mt-0.5 text-[9px]">Mastered</span>
      </Ring>
      <span className="min-w-0">
        {(selected || !unlocked || fresh || freed) && (
          <span
            className="mb-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase [text-shadow:none]"
            style={{
              background: freed && !selected ? 'var(--success)' : unlocked ? color : '#24305c',
              color: unlocked ? '#060a1a' : '#c9d2f0',
            }}
          >
            {!unlocked && <LockIcon />}
            {selected ? 'Selected' : freed ? 'Freed' : unlocked ? 'Unlocked' : 'Locked'}
          </span>
        )}
        <span className="block text-lg leading-tight font-semibold whitespace-nowrap group-hover:underline">
          {region.name}
        </span>
        <span className="mt-0.5 block font-mono text-sm">
          {stars}/9 <span className="text-warning">★</span>
          <span className="sr-only"> stars</span>
        </span>
        <span
          className={`text-muted block text-sm whitespace-nowrap ${freed ? 'line-through' : ''}`}
        >
          {region.boss}
          {freed && <span className="sr-only"> (beaten)</span>}
        </span>
      </span>
    </button>
  )
}
