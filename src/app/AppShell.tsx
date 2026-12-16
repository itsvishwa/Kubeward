/**
 * AppShell: the persistent frame around every screen.
 *
 * - Top bar: logo, main navigation (with a count of reviews due), rank chip,
 *   sound and theme toggles.
 *   Large screens only: ScreenSizeGate blocks small screens, so there is no mobile nav.
 * - A "skip to content" link for keyboard and screen-reader users.
 * - Animates page changes (Motion honours "reduce motion" through MotionConfig in main.tsx).
 */
import { motion } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { QUESTIONS } from '@/content/bank'
import { toDay } from '@/engine/dates'
import { reviewQueue } from '@/engine/leitner'
import { startMusic, stopMusic, unlockAudioOnGesture } from '@/lib/audio'
import { applyTheme } from '@/lib/theme'
import { useProgress } from '@/store/progressStore'
import { useSettings } from '@/store/settingsStore'
import { IconButton } from '@/ui/Button'
import {
  AnchorIcon,
  ChartIcon,
  MapIcon,
  MoonIcon,
  MuteIcon,
  RepeatIcon,
  SunIcon,
  TargetIcon,
  UserIcon,
  VolumeIcon,
} from '@/ui/icons'
import { Logo } from '@/ui/Logo'
import { RankBadge } from '@/ui/RankBadge'

interface NavItem {
  to: string
  label: string
  icon: ReactNode
}

/** Main destinations, in nav-bar order. */
const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Map', icon: <MapIcon /> },
  { to: '/practice', label: 'Practice', icon: <TargetIcon /> },
  { to: '/review', label: 'Review', icon: <RepeatIcon /> },
  { to: '/stats', label: 'Stats', icon: <ChartIcon /> },
  { to: '/profile', label: 'Profile', icon: <UserIcon /> },
]

export function AppShell() {
  const location = useLocation()
  const theme = useSettings((s) => s.theme)
  const toggleTheme = useSettings((s) => s.toggleTheme)
  const soundEnabled = useSettings((s) => s.soundEnabled)
  const setSoundEnabled = useSettings((s) => s.setSoundEnabled)

  const xp = useProgress((s) => s.save.xp)
  const items = useProgress((s) => s.save.items)
  const known = new Set(QUESTIONS.map((q) => q.id))
  const due = reviewQueue(items, toDay(), Infinity).filter((id) => known.has(id)).length

  // Keep <html data-theme> in sync with the stored setting.
  useEffect(() => applyTheme(theme), [theme])

  // Ambient music follows its setting; audio unlocks on the first gesture.
  const musicEnabled = useSettings((s) => s.musicEnabled)
  useEffect(() => unlockAudioOnGesture(), [])
  useEffect(() => {
    if (musicEnabled) startMusic()
    else stopMusic()
  }, [musicEnabled])

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="starfield" aria-hidden="true" />

      <a
        href="#main"
        className="bg-accent text-bg sr-only z-50 rounded-lg px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <header className="border-line/60 bg-bg-raised/75 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-[90rem] items-stretch gap-4 px-8 xl:gap-8">
          <NavLink to="/" aria-label="Kubeward home" className="self-center rounded-lg">
            <Logo size="lg" wordmarkClassName="hidden xl:inline" />
          </NavLink>

          <nav aria-label="Main" className="flex-1">
            <ul className="flex h-full">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `relative flex h-full items-center gap-2.5 px-3 text-[15px] whitespace-nowrap transition 2xl:px-5 ${
                        isActive
                          ? 'from-accent/0 to-accent/12 text-text bg-gradient-to-b'
                          : 'text-muted hover:text-text'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="text-lg">{item.icon}</span>
                        {item.label}
                        {item.to === '/review' && due > 0 && (
                          <span className="bg-danger text-bg rounded-full px-2 py-0.5 font-mono text-xs font-bold">
                            {due}
                            <span className="sr-only"> due</span>
                          </span>
                        )}
                        {/* Active tab: a glowing underline with an anchor hanging from it. */}
                        {isActive && (
                          <>
                            <span className="bg-accent absolute inset-x-3 bottom-0 h-0.5 shadow-[0_0_12px_var(--accent)]" />
                            <span className="border-accent/70 bg-bg-raised text-accent absolute -bottom-3.5 left-1/2 grid size-7 -translate-x-1/2 place-items-center rounded-full border text-sm">
                              <AnchorIcon />
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <NavLink to="/profile" className="rounded-2xl">
              <RankBadge xp={xp} compact />
            </NavLink>
            <span className="bg-line h-8 w-px" aria-hidden="true" />
            <IconButton
              label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
              aria-pressed={!soundEnabled}
              icon={soundEnabled ? <VolumeIcon /> : <MuteIcon />}
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="border-line bg-surface-2/70 h-11 w-11 border"
            />
            <IconButton
              label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              icon={theme === 'dark' ? <MoonIcon /> : <SunIcon />}
              onClick={toggleTheme}
              className="border-line bg-surface-2/70 h-11 w-11 border"
            />
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex-1 px-8 pt-10 pb-16 outline-none">
        <motion.div
          // Re-keying on the path replays the entrance animation for every screen.
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="mx-auto max-w-[90rem]"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}
