/**
 * WorldMap: the painted chart of the five regions.
 *
 * Layers, back to front:
 *   0. the open sea, drawn in CSS (.map-ocean and .map-shimmer in index.css):
 *      a clean night sea with cartoon wave marks, deep blue
 *      water with drifting waves and moonlight, and each region's colour
 *      glowing in the water around the chart, so the chart's torn edges melt
 *      into the sea,
 *   1. the painted sea chart (src/assets/map/sea-chart.webp): a torn-edged
 *      night sea with a glowing swirl for each region, in its colour, and
 *      lamp-lit stepping stones for the routes between them,
 *   2. one island painting per region, standing on its spot (src/assets/islands,
 *      with a drawn placeholder if one is missing); the selected one gets a ring,
 *   3. one tag per region: its step on the route, name and status. The tag is
 *      the real button, so the map works with the keyboard and screen readers.
 *
 * The chart is laid out once on a fixed stage the shape of the painting, and
 * the whole stage is scaled to fit inside the sea (leaving room for the
 * final-battle bar below), so everything lines up the same way at any size.
 */
import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import type { DomainId, Region } from '@/content/regions'
import seaChart from '@/assets/map/sea-chart.webp'
import { islandImage, plaqueImage } from './islandArt'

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
 * Where each island stands, in % of the chart: its centre and width. Each
 * island stands on its painted swirl. Two neighbours also nudge their banners
 * sideways (bannerDx) so those never touch.
 */
const LAYOUT: Record<DomainId, { x: number; y: number; w: number; bannerDx?: number }> = {
  architecture: { x: 27.5, y: 30, w: 17 },
  workloads: { x: 55, y: 19.7, w: 17 },
  networking: { x: 78.5, y: 39.5, w: 16 },
  storage: { x: 63, y: 69.5, w: 15, bannerDx: 2 },
  troubleshooting: { x: 31, y: 67.8, w: 16, bannerDx: -2 },
}

const pct = (n: number) => `${n}%`

/**
 * Where a region's banner goes: centred under its island, overlapping the
 * island's base a little, in % of the chart.
 */
function bannerSpot(id: DomainId) {
  const { x, y, w, bannerDx = 0 } = LAYOUT[id]
  // The island box is square, so its height in % of the chart is w × (stage width / height).
  const bottom = y + (w * STAGE.w) / STAGE.h / 2
  return { left: x + bannerDx, top: bottom - 3 }
}

/** The design size of the chart; it is scaled to fit its container. */
const STAGE = { w: 1000, h: 604 }

/** Space kept clear around the chart, in px: the bottom leaves room for the final-battle bar. */
const MARGIN = { x: 24, top: 16, bottom: 76 }

/**
 * Fit the stage inside the element: the largest scale at which the whole
 * chart fits inside the margins, plus the offsets that centre it.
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
      const room = { w: width - 2 * MARGIN.x, h: height - MARGIN.top - MARGIN.bottom }
      const scale = Math.max(0.1, Math.min(room.w / STAGE.w, room.h / STAGE.h))
      setFit({
        scale,
        x: (width - STAGE.w * scale) / 2,
        y: MARGIN.top + (room.h - STAGE.h * scale) / 2,
      })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, fit }
}

/**
 * On-screen size of the banners, relative to their design size: full size
 * once the map is drawn at 1.2× or more, and down to 72% on small maps.
 */
function bannerScale(stageScale: number): number {
  return Math.min(1, Math.max(0.72, stageScale / 1.2))
}

/** Colour for a region on the chart: its own colour, or slate while locked. */
const LOCKED_COLOR = '#5d6591'

export function WorldMap({ islands, selected, onSelect }: WorldMapProps) {
  const { ref, fit } = useStageScale()

  return (
    // Fills the box its parent gives it: the sea covers it, and the chart fits inside.
    <div ref={ref} className="text-text relative h-full w-full overflow-hidden">
      <div className="map-ocean" aria-hidden="true" />
      <div className="map-shimmer" aria-hidden="true" />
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
        {islands.map((island) => (
          <Aura key={island.region.id} island={island} />
        ))}

        <img
          src={seaChart}
          alt=""
          draggable={false}
          className="map-chart pointer-events-none absolute inset-0 h-full w-full select-none"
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
              className="absolute origin-top"
              style={{
                left: pct(bannerSpot(island.region.id).left),
                top: pct(bannerSpot(island.region.id).top),
                // Banners keep one size on big screens instead of growing with
                // the map (and overlapping), and shrink a little with it on
                // short screens, where the islands sit closer together.
                transform: `translateX(-50%) scale(${fit ? bannerScale(fit.scale) / fit.scale : 1})`,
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
      <div className="map-vignette" aria-hidden="true" />
    </div>
  )
}

/**
 * A region's glow in the water around its island, wide enough to reach past
 * the chart's edge into the open sea (see .map-aura).
 */
function Aura({ island }: { island: IslandState }) {
  const { x, y, w } = LAYOUT[island.region.id]
  const size = w * 2.4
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
        opacity: island.freed ? 0.45 : island.unlocked ? 0.32 : 0.12,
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
      {/* Selection: a glowing ring on the water under the island. */}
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
              unlocked ? '' : 'grayscale(0.9) brightness(0.62) contrast(0.9)',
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
      {/* Locked: the island sits under drifting fog, sealed with a gold lock. */}
      {!unlocked && (
        <>
          <span className="map-fog" aria-hidden="true" />
          <span className="map-fog map-fog-slow" aria-hidden="true" />
          <LockSeal />
        </>
      )}
    </motion.div>
  )
}

/**
 * The seal on a locked island: a small bronze-rimmed shield with a dark
 * enamel face and a padlock. Muted on purpose: the fog says "locked", and
 * the seal only confirms it, without pulling the eye from the open regions.
 */
function LockSeal() {
  const id = useId()
  const rim = `${id}-rim`
  const face = `${id}-face`
  return (
    <svg
      viewBox="0 0 56 64"
      aria-hidden="true"
      className="lock-seal absolute top-[42%] left-1/2 w-[14%] -translate-x-1/2 -translate-y-1/2"
    >
      <defs>
        <linearGradient id={rim} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9cfb4" />
          <stop offset="0.45" stopColor="#a8936a" />
          <stop offset="1" stopColor="#5c4c30" />
        </linearGradient>
        <linearGradient id={face} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#262f55" />
          <stop offset="1" stopColor="#0b0e1a" />
        </linearGradient>
      </defs>
      {/* Gold rim, then the enamel face inset inside it. */}
      <path d="M28 2 52 10v20c0 16-11 27-24 32C15 57 4 46 4 30V10Z" fill={`url(#${rim})`} />
      <path
        d="M28 7.5 47 14v16c0 13-9 22.5-19 26.5C18 52.5 9 43 9 30V14Z"
        fill={`url(#${face})`}
        stroke="rgb(0 0 0 / 0.5)"
        strokeWidth="1"
      />
      {/* The padlock: shackle, gold body and keyhole. */}
      <path
        d="M21 31v-5a7 7 0 0 1 14 0v5"
        fill="none"
        stroke={`url(#${rim})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <rect x="17.5" y="29.5" width="21" height="16" rx="3" fill={`url(#${rim})`} />
      <circle cx="28" cy="36" r="2.4" fill="#0b0e1a" />
      <rect x="27" y="37" width="2" height="4.5" rx="1" fill="#0b0e1a" />
    </svg>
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
 * A region's nameplate on the map: its painted plaque (src/assets/plaques),
 * with a small status line under it (stars, "New" or "Freed"). Locked plaques
 * are greyed out and have no status. The plaque is the real button, so the
 * map works with the keyboard and screen readers. Without artwork, it falls
 * back to a drawn banner.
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
  const plaque = plaqueImage(region.id)
  // Anuradhapura's plaque has the longest name, painted in smaller letters,
  // so it is drawn wider to match the others' lettering.
  const plaqueWidth = region.id === 'storage' ? 330 : 280

  const status = unlocked && (
    <span className="text-[11px] leading-none font-semibold tracking-wider uppercase">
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
  )

  if (plaque) {
    return (
      <span className="flex flex-col items-center" style={{ ['--region' as string]: color }}>
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          aria-label={`${region.name}${unlocked ? '' : ' (locked)'}`}
          className={`map-plaque block rounded-lg ${selected ? 'map-plaque-selected' : ''}`}
          style={{ width: plaqueWidth }}
        >
          <img
            src={plaque}
            alt=""
            draggable={false}
            className="block w-full select-none"
            style={unlocked ? undefined : { filter: 'grayscale(1) brightness(0.6)' }}
          />
        </button>
        {status && (
          <span className="border-line/70 -mt-3.5 rounded-full border bg-[#070912]/85 px-2.5 py-1 backdrop-blur-sm">
            {status}
          </span>
        )}
      </span>
    )
  }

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
        {status && <span className="mt-0.5">{status}</span>}
      </button>
    </span>
  )
}
