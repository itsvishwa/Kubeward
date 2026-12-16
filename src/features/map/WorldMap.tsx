/**
 * WorldMap: the painted chart of the five regions.
 *
 * Layers, back to front:
 *   1. the painted sea chart (src/assets/map/sea-chart.webp): a torn-edged
 *      night sea with a glowing swirl for each region, in its colour, and
 *      lamp-lit stepping stones for the routes between them,
 *   2. one island painting per region, standing on its spot (src/assets/islands,
 *      with a drawn placeholder if one is missing); the selected one gets a ring,
 *   3. one tag per region: its step on the route, name and status. The tag is
 *      the real button, so the map works with the keyboard and screen readers.
 *
 * The chart is laid out once on a fixed stage the shape of the painting, and the
 * whole stage is scaled to the width it gets, so everything lines up the same
 * way at any screen size.
 */
import { motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { REGIONS, type DomainId, type Region } from '@/content/regions'
import { AnchorIcon, LockIcon } from '@/ui/icons'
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
  networking: { island: { x: 78.5, y: 39.5, w: 16 }, label: { x: 75, y: 51 } },
  storage: { island: { x: 63, y: 69.5, w: 15 }, label: { x: 67, y: 79 } },
  troubleshooting: { island: { x: 31, y: 67.8, w: 16 }, label: { x: 6, y: 80 } },
}

const pct = (n: number) => `${n}%`

/** The design size of the chart; it is scaled to fit its container. */
const STAGE = { w: 1000, h: 604 }

/**
 * Fit the stage inside the element: the largest scale at which the whole
 * chart fits both its width and its height, plus the offsets that centre it.
 */
function useStageScale() {
  const ref = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<{ scale: number; x: number; y: number } | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect
      const scale = Math.min(width / STAGE.w, height / STAGE.h)
      setFit({ scale, x: (width - STAGE.w * scale) / 2, y: (height - STAGE.h * scale) / 2 })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, fit }
}

/** Colour for a region on the chart: its own colour, or slate while locked. */
const LOCKED_COLOR = '#5d6591'

export function WorldMap({ islands, selected, onSelect }: WorldMapProps) {
  const { ref, fit } = useStageScale()

  return (
    // Fills the box its parent gives it; the chart is scaled to fit inside and centred.
    <div ref={ref} className="text-text relative h-full w-full">
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: STAGE.w,
          height: STAGE.h,
          transform: fit ? `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})` : undefined,
          // Hidden until measured, so the chart never flashes at the wrong size.
          visibility: fit === null ? 'hidden' : 'visible',
        }}
      >
        <img
          src={seaChart}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full select-none"
        />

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
      {/*
        Locked: grey out the region's painted spot on the chart under the
        island too, with a soft-edged patch that desaturates what's behind it.
      */}
      {!unlocked && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-32%] top-[-10%] bottom-[-34%] rounded-[50%] backdrop-grayscale"
          style={{
            maskImage: 'radial-gradient(closest-side, black 62%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(closest-side, black 62%, transparent 100%)',
          }}
        />
      )}
      {/* Selection: a glowing ring on the water under the island, with an anchor. */}
      {selected && (
        <>
          <span className="island-ring absolute inset-x-[2%] top-[40%] bottom-[6%] rounded-[50%] border-[3px] border-[var(--region)]" />
        </>
      )}
      <div
        className={`island-float relative h-full w-full transition duration-300 hover:scale-[1.04] ${
          selected ? 'scale-[1.03]' : ''
        }`}
        style={{
          animationDelay: `${-delay * 25}s`,
          // Locked islands are greyed out (still bright enough to see the
          // painting); the selected island glows. One filter, so both can apply.
          filter:
            [
              unlocked ? '' : 'grayscale(1) brightness(0.85)',
              selected ? 'drop-shadow(0 0 14px var(--region))' : '',
            ]
              .filter(Boolean)
              .join(' ') || undefined,
        }}
      >
        {src ? (
          <img src={src} alt="" className="h-full w-full object-contain" draggable={false} />
        ) : (
          <IslandPlaceholder region={region} />
        )}
      </div>
      {/* Locked: a lock badge in the middle of the greyed-out painting. */}
      {!unlocked && (
        <span className="bg-bg/80 text-muted absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/25 text-xl backdrop-blur-sm">
          <LockIcon />
        </span>
      )}
      {/* The anchor sits on the left of the ring, in front of the island. */}
      {selected && (
        <span className="bg-bg absolute top-[56%] left-[-4%] grid size-10 place-items-center rounded-full border-2 border-[var(--region)] text-xl text-[var(--region)] shadow-[0_0_12px_var(--region)]">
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
          <stop offset="0" stopColor="var(--surface-2)" />
          <stop offset="1" stopColor="var(--bg)" />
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
        <ellipse cx="200" cy="146" rx="120" ry="40" fill="var(--bg-raised)" opacity="0.35" />
        <text x="200" y="160" textAnchor="middle" fontSize="88">
          {glyphs[region.id]}
        </text>
      </g>
    </svg>
  )
}

/**
 * The region's tag on the map, and the map's real button: a round badge with
 * the region's step on the route (a lock while locked, a tick once freed),
 * its name, and one short status line. The selected region's tag glows in
 * its colour. Mastery and the boss live in the mission briefing popup, so the
 * map stays easy to read.
 */
function IslandLabel({
  island,
  selected,
  onSelect,
}: {
  island: IslandState
  selected: boolean
  onSelect: () => void
}) {
  const { region, unlocked, stars, freed } = island
  const step = REGIONS.findIndex((r) => r.id === region.id) + 1
  const color = unlocked ? region.color : LOCKED_COLOR
  // A gated region that has just opened says "New!" until its first star.
  const fresh = unlocked && region.unlock.kind !== 'open' && stars === 0

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="group bg-bg/80 flex items-center gap-3 rounded-xl border py-2 pr-4 pl-2 text-left backdrop-blur-sm transition hover:-translate-y-px"
      style={{
        borderColor: selected ? color : 'var(--line)',
        boxShadow: selected ? `0 0 16px color-mix(in oklab, ${color} 55%, transparent)` : undefined,
      }}
    >
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full font-mono text-base font-bold"
        style={{
          background: freed ? 'var(--success)' : unlocked ? color : 'var(--line)',
          color: unlocked ? 'var(--bg)' : 'var(--muted)',
        }}
      >
        {freed ? '✓' : unlocked ? step : <LockIcon />}
      </span>
      <span className="min-w-0">
        <span
          className={`block text-base leading-tight font-semibold whitespace-nowrap ${
            unlocked ? 'text-text' : 'text-muted'
          }`}
        >
          {region.name}
        </span>
        <span className="text-muted mt-1 block text-xs leading-none font-semibold tracking-wider uppercase">
          {freed ? (
            <span className="text-success">Freed</span>
          ) : !unlocked ? (
            'Locked'
          ) : fresh ? (
            <span style={{ color }}>New!</span>
          ) : (
            <>
              <span className="text-warning">★</span> {stars}/9
              <span className="sr-only"> stars</span>
            </>
          )}
        </span>
      </span>
    </button>
  )
}
