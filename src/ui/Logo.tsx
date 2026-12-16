/**
 * Kubeward brand mark: a ward shield holding a compass star, plus the wordmark.
 * The same artwork as public/favicon.svg, drawn inline so it follows the theme.
 */
import { useId } from 'react'

interface LogoProps {
  /** Show the "Kubeward" wordmark next to the shield. */
  withWordmark?: boolean
  /** "lg" is the header size. */
  size?: 'md' | 'lg'
  /** Extra classes for the wordmark, e.g. to hide it on narrow screens. */
  wordmarkClassName?: string
  className?: string
}

export function Logo({
  withWordmark = true,
  size = 'md',
  wordmarkClassName = '',
  className = '',
}: LogoProps) {
  const large = size === 'lg'
  // Unique gradient id: several logos on one page must not share an SVG id.
  const gradientId = useId()

  return (
    <span className={`inline-flex items-center ${large ? 'gap-3' : 'gap-2'} ${className}`}>
      <svg viewBox="0 0 64 64" className={large ? 'h-10 w-10' : 'h-8 w-8'} aria-hidden="true">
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
      {withWordmark && (
        <span
          className={`${large ? 'text-2xl' : 'text-lg'} font-semibold tracking-tight ${wordmarkClassName}`}
        >
          Kubeward
        </span>
      )}
    </span>
  )
}
