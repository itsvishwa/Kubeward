/**
 * ScreenSizeGate: Kubeward is designed for large screens only (decision of
 * 2026-12-16, replacing the original "playable on mobile" requirement).
 *
 * Below Tailwind's `lg` breakpoint (1024px wide) the game is hidden and a
 * friendly message is shown instead. This uses pure CSS media queries rather
 * than a resize listener: there is no flash on load, and resizing the window
 * switches instantly. The hidden game uses `display: none`, so it is also
 * removed from keyboard focus and from screen readers.
 */
import type { ReactNode } from 'react'
import { Logo } from '@/ui/Logo'

/** Smallest supported viewport width in px. Must match the `lg` breakpoint used below. */
export const MIN_SCREEN_WIDTH = 1024

export function ScreenSizeGate({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="hidden lg:contents">{children}</div>

      <div className="flex min-h-dvh flex-col items-center justify-center p-8 text-center lg:hidden">
        <div className="starfield" aria-hidden="true" />
        <Logo height={36} />
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Your screen is too small</h1>
        <p className="text-muted mt-3 max-w-sm">
          Kubeward is made for typing kubectl commands on a laptop or desktop. Open it on a screen
          at least {MIN_SCREEN_WIDTH}px wide, or make this window wider.
        </p>
        <p className="text-accent mt-6 font-mono text-xs">
          0/1 nodes are available: 1 node(s) had insufficient width.
        </p>
      </div>
    </>
  )
}
