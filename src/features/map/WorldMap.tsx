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
import type { DomainId, Region } from '@/content/regions'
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
const LAYOUT: Record<DomainId, { x: number; y: number; w: number }> = {
  architecture: { x: 27.5, y: 30, w: 17 },
  workloads: { x: 55, y: 19.7, w: 17 },
  networking: { x: 78.5, y: 39.5, w: 16 },
  storage: { x: 63, y: 69.5, w: 15 },
  troubleshooting: { x: 31, y: 67.8, w: 16 },
}

const pct = (n: number) => `${n}%`

/**
 * Where a region's banner goes: centred under its island, overlapping the
 * island's base a little, in % of the chart.
 */
function bannerSpot(id: DomainId) {
  const { x, y, w } = LAYOUT[id]
  // The island box is square, so its height in % of the chart is w × (stage width / height).
  const bottom = y + (w * STAGE.w) / STAGE.h / 2
  return { left: x, top: bottom - 3 }
}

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
        {/* The sea around the chart: a wide glow, and each region's aura. */}
        <div className="map-sea-glow" aria-hidden="true" />
        {islands.map((island) => (
          <Aura key={island.region.id} island={island} />
        ))}

        <img
          src={seaChart}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full select-none"
        />

        {/* Slow sea mist over the chart's edges, under the islands. */}
        <div className="map-mist" aria-hidden="true" />
        <div className="map-mist map-mist-slow" aria-hidden="true" />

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
              className="absolute -translate-x-1/2"
              style={{
                left: pct(bannerSpot(island.region.id).left),
                top: pct(bannerSpot(island.region.id).top),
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

/**
 * A region's aura: a soft glow in its colour behind its island, wide enough
 * to reach past the chart's edge into the page. Locked regions glow faintly;
 * open ones more, and freed ones most, so the sea lights up as the player
 * wins the island back.
 */
function Aura({ island }: { island: IslandState }) {
  const { x, y, w } = LAYOUT[island.region.id]
  const size = w * 2.6
  return (
    <span
      aria-hidden="true"
      className="map-aura"
      style={{
        ['--region' as string]: island.region.color,
        left: pct(x - size / 2),
        top: pct(y - (size * STAGE.w) / STAGE.h / 2),
        width: pct(size),
        height: pct((size * STAGE.w) / STAGE.h),
        opacity: island.freed ? 0.5 : island.unlocked ? 0.38 : 0.14,
      }}
    />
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
  const { x, y, w } = LAYOUT[region.id]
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
 * The region's banner on the map, and the map's real button: a notched
 * nameplate under the island (.map-banner) with a stripe in the region's
 * colour. Open regions show their stars, freed ones a green tick. Locked ones
 * are just a dimmed name: the lock on the island already says so. The
 * selected region's banner glows. Mastery and the boss live in the mission
 * briefing popup, so the map stays calm.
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
  const color = unlocked ? region.color : LOCKED_COLOR
  // A gated region that has just opened says "New" until its first star.
  const fresh = unlocked && region.unlock.kind !== 'open' && stars === 0

  return (
    <span
      className={`block ${selected ? 'map-banner-selected' : ''}`}
      style={{ ['--region' as string]: color }}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`map-banner flex flex-col items-center px-7 pt-2 pb-1.5 text-center whitespace-nowrap ${
          unlocked ? '' : 'opacity-75'
        }`}
      >
        <span
          className={`text-[13px] leading-tight font-bold tracking-[0.08em] uppercase ${
            unlocked ? 'text-text' : 'text-muted'
          }`}
        >
          {region.name}
          {!unlocked && <span className="sr-only"> (locked)</span>}
        </span>
        {unlocked && (
          <span className="mt-0.5 text-[11px] leading-none font-semibold tracking-wider uppercase">
            {freed ? (
              <span className="text-success">✓ Freed</span>
            ) : fresh ? (
              <span style={{ color }}>New</span>
            ) : (
              <span className="text-muted">
                <span className="text-warning">★</span> {stars}/9
                <span className="sr-only"> stars</span>
              </span>
            )}
          </span>
        )}
      </button>
    </span>
  )
}
