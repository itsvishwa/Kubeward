/**
 * AppShell: the persistent frame around every screen.
 *
 * - Top bar: logo, main navigation (desktop), sound and theme toggles.
 * - Bottom tab bar on small screens, because thumbs reach the bottom more easily.
 * - A "skip to content" link for keyboard and screen-reader users.
 * - Animates page changes (Motion honours "reduce motion" through MotionConfig in main.tsx).
 */
import { motion } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { applyTheme } from '@/lib/theme'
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

interface NavItem {
  to: string
  label: string
  icon: ReactNode
}

/** Main destinations. Order here is the order shown in both nav bars. */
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

  // Keep <html data-theme> in sync with the stored setting.
  useEffect(() => applyTheme(theme), [theme])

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
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <NavLink to="/" aria-label="Kubeward home" className="rounded-lg">
            <Logo />
          </NavLink>

          <nav aria-label="Main" className="hidden flex-1 md:block">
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
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1">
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

      {/* Bottom padding on mobile leaves room for the fixed tab bar. */}
      <main id="main" tabIndex={-1} className="flex-1 px-4 pt-8 pb-28 outline-none md:pb-12">
        <motion.div
          // Re-keying on the path replays the entrance animation for every screen.
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="mx-auto max-w-6xl"
        >
          <Outlet />
        </motion.div>
      </main>

      <nav
        aria-label="Main"
        className="border-line/60 bg-bg-raised/90 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-[11px] ${
                    isActive ? 'text-accent' : 'text-muted'
                  }`
                }
              >
                {item.icon}
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
