/**
 * BadgeMedal: the illustrated achievement medal for each of the 16 badges.
 *
 * Pure SVG on a 128×128 grid, no images. Each medal is three layers:
 *   1. a gold frame whose shape tells the badge family
 *      (milestones: circle, bosses: shield, skill: octagon, habit: diamond,
 *      mastery: hexagon; the two top badges also get wings),
 *   2. a glowing enamel face in the badge's colour,
 *   3. a glyph drawn for that badge.
 * Locked badges reuse the same artwork in muted greys, so players can see
 * what they're working towards.
 *
 * The medal is decorative (`aria-hidden`); the badge name and description are
 * always written next to it.
 */
import { useId, type ReactNode, type SVGProps } from 'react'
import type { BadgeId } from '@/engine/badges'

type Frame = 'circle' | 'shield' | 'octagon' | 'diamond' | 'hexagon'

interface MedalStyle {
  frame: Frame
  /** Feathered wings behind the frame (the two "top" badges). */
  wings?: boolean
  /** Enamel face: light centre and dark edge. */
  enamel: [string, string]
  glyph: (ids: GlyphIds) => ReactNode
}

/** Gradient ids a glyph can use (unique per medal instance). */
interface GlyphIds {
  gold: string
  glow: string
}

/** Shared glyph colours. */
const INK = '#eaf7ff'
const CYAN = '#5ee7ff'
const GOLD = '#ffd36b'

/* ---------------------------------------------------------------- frames */

function regularPolygon(sides: number, radius: number, rotation: number): string {
  return Array.from({ length: sides }, (_, i) => {
    const a = rotation + (i * 2 * Math.PI) / sides
    return `${(64 + radius * Math.cos(a)).toFixed(2)},${(64 + radius * Math.sin(a)).toFixed(2)}`
  }).join(' ')
}

const SHIELD = 'M64 8 L110 22 V60 C110 90 90 110 64 121 C38 110 18 90 18 60 V22 Z'

/** The outline of a frame, filled by the caller. */
/** Paint attributes a frame accepts. */
type FrameProps = Pick<SVGProps<SVGElement>, 'fill' | 'stroke' | 'strokeWidth'>

function FrameShape({ frame, ...props }: { frame: Frame } & FrameProps) {
  switch (frame) {
    case 'circle':
      return <circle cx="64" cy="64" r="54" {...props} />
    case 'shield':
      return <path d={SHIELD} {...props} />
    case 'octagon':
      return <polygon points={regularPolygon(8, 58, Math.PI / 8)} {...props} />
    case 'diamond':
      return <polygon points="64,4 124,64 64,124 4,64" strokeLinejoin="round" {...props} />
    case 'hexagon':
      return <polygon points={regularPolygon(6, 58, -Math.PI / 2)} {...props} />
  }
}

/** Gold feathered wings, drawn behind the frame. */
function Wings({ gold }: { gold: string }) {
  const wing = 'M30 52 C14 44 4 30 2 18 C12 26 20 28 28 28 C18 34 14 42 16 50 C20 46 26 44 32 44 Z'
  return (
    <g fill={`url(#${gold})`} stroke="#8a5a14" strokeWidth="1.2" strokeLinejoin="round">
      <path d={wing} transform="translate(0 22)" />
      <path d={wing} transform="translate(128 22) scale(-1 1)" />
      <path d="M26 70 C14 66 8 58 6 50 C14 56 20 58 28 58 Z" />
      <path d="M102 70 C114 66 120 58 122 50 C114 56 108 58 100 58 Z" />
    </g>
  )
}

/* ---------------------------------------------------------------- glyphs */

const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.45 : r
    return `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`
  }).join(' ')

const STYLES: Record<BadgeId, MedalStyle> = {
  // Milestones: circular medals.
  'first-steps': {
    frame: 'circle',
    enamel: ['#2b8fb0', '#0a2a44'],
    glyph: () => (
      <g>
        {/* Astronaut waving. */}
        <rect x="48" y="66" width="30" height="26" rx="9" fill={INK} />
        <rect x="55" y="74" width="12" height="8" rx="2" fill="#7fb6d6" />
        <path
          d="M76 72 C84 66 86 58 88 48"
          stroke={INK}
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="88" cy="45" r="5" fill={INK} />
        <circle cx="63" cy="52" r="17" fill={INK} />
        <rect x="52" y="44" width="22" height="15" rx="7" fill="#123a5c" />
        <path
          d="M56 49 q4 -3 9 -2"
          stroke={CYAN}
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    ),
  },
  'first-clear': {
    frame: 'circle',
    enamel: ['#1f9e9a', '#08303b'],
    glyph: ({ glow }) => (
      <g>
        <path
          d="M40 60 L56 76 L88 42"
          stroke={CYAN}
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          filter={`url(#${glow})`}
        />
        {/* Nautilus shell. */}
        <circle cx="74" cy="84" r="11" fill="#f3e6cf" />
        <path
          d="M74 84 m0 -7 a7 7 0 1 1 -7 7 a4.5 4.5 0 1 1 4.5 -4.5 a2.5 2.5 0 1 1 -2.5 2.5"
          stroke="#b38a5a"
          strokeWidth="1.6"
          fill="none"
        />
      </g>
    ),
  },
  century: {
    frame: 'circle',
    enamel: ['#2a64b0', '#0b1f45'],
    glyph: ({ gold }) => (
      <g>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i * Math.PI) / 3 + Math.PI / 6
          return (
            <polygon
              key={i}
              points={regularPolygon(6, 5, 0)}
              transform={`translate(${(36 * Math.cos(a)).toFixed(1)} ${(36 * Math.sin(a)).toFixed(1)})`}
              fill="none"
              stroke={CYAN}
              strokeWidth="1.8"
            />
          )
        })}
        <path d="M52 40 L56 30 L64 37 L72 30 L76 40 Z" fill={`url(#${gold})`} />
        <text
          x="64"
          y="76"
          textAnchor="middle"
          fontSize="30"
          fontWeight="800"
          style={{ fontFamily: 'var(--font-sans)' }}
          fill={`url(#${gold})`}
          stroke="#7a4e10"
          strokeWidth="0.8"
        >
          100
        </text>
      </g>
    ),
  },
  'control-plane': {
    frame: 'circle',
    wings: true,
    enamel: ['#2c5fa8', '#0a1a3c'],
    glyph: ({ gold }) => (
      <g fill="none" strokeWidth="3.5">
        {/* A gyroscope orb: the control plane keeping everything in orbit. */}
        <circle cx="64" cy="64" r="20" stroke={`url(#${gold})`} />
        <ellipse cx="64" cy="64" rx="20" ry="8" stroke={CYAN} />
        <ellipse cx="64" cy="64" rx="8" ry="20" stroke={CYAN} />
        <circle cx="64" cy="64" r="4.5" fill={GOLD} stroke="none" />
        <polygon points={star(64, 30, 6)} fill={GOLD} stroke="none" />
      </g>
    ),
  },

  // Campaign and bosses: shields.
  'first-boss': {
    frame: 'shield',
    enamel: ['#1d7f8e', '#072a36'],
    glyph: ({ gold }) => (
      <g>
        {/* The kraken, beaten. */}
        <g stroke={`url(#${gold})`} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M54 66 C46 76 38 76 34 70" />
          <path d="M58 70 C54 84 46 90 40 88" />
          <path d="M64 72 V94" />
          <path d="M70 70 C74 84 82 90 88 88" />
          <path d="M74 66 C82 76 90 76 94 70" />
        </g>
        <path
          d="M64 30 C78 30 84 42 82 56 C80 66 72 70 64 70 C56 70 48 66 46 56 C44 42 50 30 64 30 Z"
          fill={`url(#${gold})`}
        />
        <circle cx="57" cy="54" r="3" fill="#3a2406" />
        <circle cx="71" cy="54" r="3" fill="#3a2406" />
        {/* A trident across it. */}
        <path
          d="M64 18 V40 M56 22 V30 Q64 36 72 30 V22"
          stroke={CYAN}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    ),
  },
  'no-hint-boss': {
    frame: 'shield',
    enamel: ['#2a4d9c', '#0a1536'],
    glyph: () => (
      <g>
        {/* A glowing brain: no hints needed. */}
        <path
          d="M63 40 C54 34 40 38 40 50 C32 54 34 68 42 70 C42 80 54 84 63 78 Z"
          fill="#b07cff"
        />
        <path
          d="M65 40 C74 34 88 38 88 50 C96 54 94 68 86 70 C86 80 74 84 65 78 Z"
          fill="#ff8ad8"
        />
        <g stroke="#2b1050" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7">
          <path d="M48 50 q6 2 8 8 M46 64 q6 -2 10 2 M55 72 q2 -4 6 -4" />
          <path d="M80 50 q-6 2 -8 8 M82 64 q-6 -2 -10 2 M73 72 q-2 -4 -6 -4" />
        </g>
        <polygon points={star(64, 98, 5)} fill={CYAN} />
      </g>
    ),
  },
  'all-bosses': {
    frame: 'shield',
    wings: true,
    enamel: ['#1f4f8f', '#08163a'],
    glyph: ({ gold }) => (
      <g>
        <path
          d="M38 80 L34 48 L50 62 L64 40 L78 62 L94 48 L90 80 Z"
          fill={`url(#${gold})`}
          stroke="#7a4e10"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <rect x="38" y="80" width="52" height="8" rx="2" fill={`url(#${gold})`} />
        <circle cx="64" cy="70" r="5" fill={CYAN} />
        <circle cx="50" cy="74" r="3" fill="#ff8ad8" />
        <circle cx="78" cy="74" r="3" fill="#ff8ad8" />
        {[40, 52, 64, 76, 88].map((x, i) => (
          <polygon key={x} points={star(x, i % 2 ? 30 : 26, 4)} fill={GOLD} />
        ))}
      </g>
    ),
  },

  // Skill: octagons.
  'perfect-level': {
    frame: 'octagon',
    enamel: ['#1c8a96', '#06283a'],
    glyph: ({ glow }) => (
      <g>
        <circle
          cx="64"
          cy="58"
          r="30"
          stroke={CYAN}
          strokeOpacity="0.35"
          strokeWidth="1.5"
          fill="none"
        />
        <path d="M34 58 H94 M64 28 V88" stroke={CYAN} strokeOpacity="0.25" strokeWidth="1.5" />
        <path
          d="M64 58 C56 46 40 46 40 58 C40 70 56 70 64 58 C72 46 88 46 88 58 C88 70 72 70 64 58 Z"
          stroke={CYAN}
          strokeWidth="6"
          fill="none"
          filter={`url(#${glow})`}
        />
        <text
          x="64"
          y="96"
          textAnchor="middle"
          fontSize="13"
          fontWeight="800"
          style={{ fontFamily: 'var(--font-sans)' }}
          fill={GOLD}
        >
          100%
        </text>
      </g>
    ),
  },
  'three-stars': {
    frame: 'octagon',
    enamel: ['#1b7f8c', '#072838'],
    glyph: ({ gold }) => (
      <g>
        <polygon
          points={star(64, 44, 14)}
          fill={`url(#${gold})`}
          stroke="#7a4e10"
          strokeWidth="1"
        />
        <polygon
          points={star(46, 70, 12)}
          fill={`url(#${gold})`}
          stroke="#7a4e10"
          strokeWidth="1"
        />
        <polygon
          points={star(82, 70, 12)}
          fill={`url(#${gold})`}
          stroke="#7a4e10"
          strokeWidth="1"
        />
        <text
          x="64"
          y="98"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="700"
          style={{ fontFamily: 'var(--font-mono)' }}
          fill={INK}
        >
          replicas: 3
        </text>
      </g>
    ),
  },
  'combo-10': {
    frame: 'octagon',
    enamel: ['#2560b8', '#0a1a40'],
    glyph: ({ glow }) => (
      <g>
        {/* A rolling swirl ringed by ten replicas. */}
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i * Math.PI) / 5
          return (
            <circle
              key={i}
              cx={(64 + 34 * Math.cos(a)).toFixed(2)}
              cy={(64 + 34 * Math.sin(a)).toFixed(2)}
              r="3.6"
              fill={i % 2 ? CYAN : GOLD}
            />
          )
        })}
        <g stroke={CYAN} strokeWidth="4" strokeLinecap="round" fill="none" filter={`url(#${glow})`}>
          <path d="M64 64 m0 -20 a20 20 0 0 1 18 26" />
          <path d="M64 64 m0 20 a20 20 0 0 1 -18 -26" />
          <path d="M64 64 m-12 -4 a12 12 0 0 1 20 -4" stroke="#b07cff" />
          <path d="M64 64 m12 4 a12 12 0 0 1 -20 4" stroke="#b07cff" />
        </g>
        <circle cx="64" cy="64" r="4" fill={INK} />
      </g>
    ),
  },
  'terminal-native': {
    frame: 'octagon',
    enamel: ['#177c86', '#062634'],
    glyph: ({ glow }) => (
      <g>
        <rect
          x="32"
          y="38"
          width="64"
          height="46"
          rx="6"
          fill="#0a1828"
          stroke={CYAN}
          strokeWidth="2.5"
        />
        <path d="M32 47 H96" stroke={CYAN} strokeWidth="2" />
        <circle cx="38" cy="42.5" r="1.6" fill="#ff6b7a" />
        <circle cx="43" cy="42.5" r="1.6" fill={GOLD} />
        <circle cx="48" cy="42.5" r="1.6" fill="#3ddc97" />
        <path
          d="M42 58 L50 65 L42 72 M56 74 H70"
          stroke={CYAN}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          filter={`url(#${glow})`}
        />
        <circle cx="86" cy="86" r="9" fill="#f3e6cf" />
        <path
          d="M86 86 m0 -5.5 a5.5 5.5 0 1 1 -5.5 5.5 a3.4 3.4 0 1 1 3.4 -3.4"
          stroke="#b38a5a"
          strokeWidth="1.4"
          fill="none"
        />
      </g>
    ),
  },

  // Habit: diamonds.
  'streak-3': {
    frame: 'diamond',
    enamel: ['#1c8a8c', '#062a36'],
    glyph: ({ glow }) => (
      <g>
        <rect
          x="38"
          y="52"
          width="52"
          height="24"
          rx="12"
          fill="none"
          stroke={CYAN}
          strokeOpacity="0.4"
          strokeWidth="2"
        />
        <path
          d="M30 64 H48 L54 50 L62 80 L70 56 L75 64 H98"
          stroke={GOLD}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          filter={`url(#${glow})`}
        />
      </g>
    ),
  },
  'streak-7': {
    frame: 'diamond',
    enamel: ['#1a7c8f', '#062636'],
    glyph: ({ glow }) => (
      <g>
        <circle
          cx="64"
          cy="64"
          r="22"
          fill="none"
          stroke={CYAN}
          strokeOpacity="0.5"
          strokeWidth="2"
        />
        <path
          d="M36 64 H50 L55 52 L62 78 L69 56 L74 64 H92"
          stroke={CYAN}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          filter={`url(#${glow})`}
        />
        {Array.from({ length: 7 }, (_, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7
          return (
            <polygon
              key={i}
              points={star(64 + 36 * Math.cos(a), 64 + 36 * Math.sin(a), 5)}
              fill={GOLD}
            />
          )
        })}
      </g>
    ),
  },
  reviewer: {
    frame: 'diamond',
    enamel: ['#2a68b5', '#0a1c40'],
    glyph: ({ gold }) => (
      <g fill="none" strokeWidth="6" strokeLinecap="round">
        {/* Reconcile loop: desired state chasing actual state. */}
        <path d="M44 56 A22 22 0 0 1 82 48" stroke={`url(#${gold})`} />
        <path d="M84 72 A22 22 0 0 1 46 80" stroke={CYAN} />
        <path d="M80 36 L84 50 L70 52" stroke={`url(#${gold})`} strokeLinejoin="round" />
        <path d="M48 92 L44 78 L58 76" stroke={CYAN} strokeLinejoin="round" />
      </g>
    ),
  },

  // Mastery: hexagons.
  'night-shift': {
    frame: 'hexagon',
    enamel: ['#24408c', '#0a1230'],
    glyph: () => (
      <g>
        <path d="M60 32 A20 20 0 1 0 82 58 A15 15 0 1 1 60 32 Z" fill={GOLD} />
        <polygon points={star(84, 36, 4)} fill={INK} />
        <polygon points={star(44, 46, 3)} fill={INK} />
        {/* Lantern. */}
        <path d="M78 62 h8 M82 58 v4" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
        <rect
          x="76"
          y="62"
          width="12"
          height="16"
          rx="3"
          fill="#ffb44f"
          stroke="#7a4e10"
          strokeWidth="1.5"
        />
        <circle cx="82" cy="70" r="3" fill="#fff3c4" />
        <path
          d="M30 88 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0"
          stroke={CYAN}
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M36 98 q8 -6 16 0 t16 0 t16 0 t16 0"
          stroke="#3d8ef0"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    ),
  },
  'etcd-survivor': {
    frame: 'hexagon',
    enamel: ['#2a6cc0', '#0a1a42'],
    glyph: ({ glow }) => (
      <g filter={`url(#${glow})`}>
        {/* The etcd data cube, safely backed up. */}
        <polygon points="64,34 92,48 64,62 36,48" fill="#bff4ff" />
        <polygon points="36,48 64,62 64,94 36,80" fill={CYAN} />
        <polygon points="92,48 64,62 64,94 92,80" fill="#2a8fd6" />
        <path d="M64 62 V94 M36 48 L64 62 L92 48" stroke={INK} strokeWidth="1.5" fill="none" />
      </g>
    ),
  },
}

/* ---------------------------------------------------------------- component */

interface BadgeMedalProps {
  id: BadgeId
  earned: boolean
  /** Rendered size in px. */
  size?: number
  className?: string
}

export function BadgeMedal({ id, earned, size = 64, className = '' }: BadgeMedalProps) {
  const uid = useId().replace(/:/g, '')
  const ids = { gold: `${uid}-gold`, glow: `${uid}-glow` }
  const enamelId = `${uid}-enamel`
  const style = STYLES[id]

  return (
    <svg
      viewBox="0 0 128 128"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{
        overflow: 'visible',
        filter: earned
          ? `drop-shadow(0 0 ${size / 12}px ${style.enamel[0]}aa)`
          : 'grayscale(1) brightness(0.62) contrast(0.95)',
        opacity: earned ? 1 : 0.85,
      }}
    >
      <defs>
        <linearGradient id={ids.gold} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff2c2" />
          <stop offset="0.45" stopColor="#f2c14e" />
          <stop offset="1" stopColor="#a8701a" />
        </linearGradient>
        <radialGradient id={enamelId} cx="0.5" cy="0.38" r="0.7">
          <stop offset="0" stopColor={style.enamel[0]} />
          <stop offset="1" stopColor={style.enamel[1]} />
        </radialGradient>
        <filter id={ids.glow} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {style.wings && <Wings gold={ids.gold} />}

      {/* Gold rim, then the enamel face inset inside it, then a fine inner gold line. */}
      <FrameShape
        frame={style.frame}
        fill={`url(#${ids.gold})`}
        stroke="#7a4e10"
        strokeWidth="1.5"
      />
      <g transform="translate(64 64) scale(0.84) translate(-64 -64)">
        <FrameShape
          frame={style.frame}
          fill={`url(#${enamelId})`}
          stroke="#ffe7a3"
          strokeWidth="1.8"
        />
      </g>
      {/* A soft highlight across the top, like light on glass. */}
      <g transform="translate(64 64) scale(0.84) translate(-64 -64)" opacity="0.18">
        <clipPath id={`${uid}-clip`}>
          <FrameShape frame={style.frame} />
        </clipPath>
        <ellipse cx="64" cy="26" rx="56" ry="28" fill="#ffffff" clipPath={`url(#${uid}-clip)`} />
      </g>

      {style.glyph(ids)}
    </svg>
  )
}
