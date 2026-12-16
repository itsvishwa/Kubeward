/**
 * Kubeward brand.
 *
 * - `Logo`: the name KUBEWARD set as text: white capitals in Audiowide, a
 *   rounded, wide techy typeface (--font-display), like a game's title.
 *   It is real text, so it stays sharp at any size and screen readers read it.
 * - `compactBelowXl`: below the xl breakpoint (1280px) the header is tight,
 *   so the title gets a little smaller there.
 */
interface LogoProps {
  /** Height of the capitals' font size, in pixels. */
  height?: number
  /** Use a smaller title below 1280px wide, where the header is tight. */
  compactBelowXl?: boolean
  className?: string
}

export function Logo({ height = 20, compactBelowXl = false, className = '' }: LogoProps) {
  return (
    <span
      className={`font-display inline-block leading-none tracking-[0.1em] whitespace-nowrap text-white uppercase select-none ${
        compactBelowXl ? 'text-[length:var(--logo-sm)] xl:text-[length:var(--logo-lg)]' : ''
      } ${className}`}
      style={{
        fontSize: compactBelowXl ? undefined : height,
        ['--logo-lg' as string]: `${height}px`,
        ['--logo-sm' as string]: `${Math.round(height * 0.85)}px`,
      }}
    >
      Kubeward
    </span>
  )
}
