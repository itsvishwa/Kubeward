/**
 * Ring: a circular progress meter with content in the middle, used for
 * mastery on the map and in the region panel.
 *
 * Decorative by default: the caller provides the accessible text (the value is
 * usually written next to it or in a label).
 */
import type { ReactNode } from 'react'

interface RingProps {
  /** Filled fraction, 0–1. */
  value: number
  /** Outer size in px. */
  size?: number
  /** Stroke width in px. */
  thickness?: number
  /** Colour of the filled arc (any CSS colour). */
  color?: string
  children?: ReactNode
  className?: string
}

export function Ring({
  value,
  size = 64,
  thickness = 5,
  color = 'var(--accent)',
  children,
  className = '',
}: RingProps) {
  const r = (size - thickness) / 2
  const circumference = 2 * Math.PI * r
  const filled = Math.min(1, Math.max(0, value)) * circumference

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth={thickness}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          style={{ filter: `drop-shadow(0 0 4px ${color})` }}
        />
      </svg>
      <span className="relative flex flex-col items-center leading-none">{children}</span>
    </span>
  )
}
