/**
 * Kubeward brand.
 *
 * - `Logo`: the KUBEWARD wordmark artwork (src/assets/logo), light letters for
 *   the game's dark theme.
 * - `compactBelowXl`: below the xl breakpoint (1280px) the wordmark is too
 *   wide for the header, so the small shield mark (`LogoMark`) shows instead.
 * - `LogoMark`: a ward shield holding a compass star, the same artwork as
 *   public/favicon.svg, drawn inline so it uses the theme colours.
 */
import { useId } from 'react'
import wordmarkDark from '@/assets/logo/wordmark-dark.webp'

/** Width ÷ height of the wordmark artwork. */
const WORDMARK_RATIO = 771 / 96

interface LogoProps {
  /** Height of the wordmark in pixels. */
  height?: number
  /** Show only the shield mark below 1280px wide, where the wordmark won't fit. */
  compactBelowXl?: boolean
  className?: string
}

export function Logo({ height = 28, compactBelowXl = false, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      {compactBelowXl && <LogoMark className="h-10 w-10 xl:hidden" />}
      <img
        src={wordmarkDark}
        alt="Kubeward"
        width={Math.round(height * WORDMARK_RATIO)}
        height={height}
        draggable={false}
        className={`select-none ${compactBelowXl ? 'hidden xl:block' : 'block'}`}
        style={{ height, width: 'auto' }}
      />
    </span>
  )
}

/** The shield-and-star mark on its own (decorative). */
export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  // Unique gradient id: several marks on one page must not share an SVG id.
  const gradientId = useId()
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <path
        d="M32 4 54 12v18c0 14-9.5 24.5-22 30C19.5 54.5 10 44 10 30V12Z"
        fill="var(--surface)"
        stroke={`url(#${gradientId})`}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M32 17 35.5 28.5 47 32 35.5 35.5 32 47 28.5 35.5 17 32 28.5 28.5Z"
        fill={`url(#${gradientId})`}
      />
    </svg>
  )
}
