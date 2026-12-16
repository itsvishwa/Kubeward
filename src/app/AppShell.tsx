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

      <header className="border-line/60 bg-bg-raised/70 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-8">
          <NavLink to="/" aria-label="Kubeward home" className="rounded-lg">
            <Logo />
          </NavLink>

          <nav aria-label="Main" className="flex-1">
            <ul className="flex gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${
                        isActive
                          ? 'bg-surface-2 text-text'
                          : 'text-muted hover:text-text hover:bg-surface-2/60'
                      }`
                    }
                  >
                    {item.icon}
                    {item.label}
                    {item.to === '/review' && due > 0 && (
                      <span className="bg-accent text-bg rounded-full px-1.5 font-mono text-[11px] font-semibold">
                        {due}
                        <span className="sr-only"> due</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <NavLink to="/profile" className="mr-2 rounded-xl">
              <RankBadge xp={xp} compact />
            </NavLink>
            <IconButton
              label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
              aria-pressed={!soundEnabled}
              icon={soundEnabled ? <VolumeIcon /> : <MuteIcon />}
              onClick={() => setSoundEnabled(!soundEnabled)}
            />
            <IconButton
              label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              icon={theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              onClick={toggleTheme}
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
          className="mx-auto max-w-7xl"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}
