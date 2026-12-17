/**
 * AppShell: the persistent frame around every screen.
 *
 * - Top bar: logo, main navigation (with a count of reviews due), account
 *   (sign in, or the signed-in name), rank chip, sound toggle.
 * - Checks the account once at start-up, which also starts cloud sync.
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
import { useAccount } from '@/store/accountStore'
import { useProgress } from '@/store/progressStore'
import { useSettings } from '@/store/settingsStore'
import { IconButton } from '@/ui/Button'
import {
  ChartIcon,
  MapIcon,
  MuteIcon,
  RepeatIcon,
  TargetIcon,
  TrophyIcon,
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
  { to: '/leaderboard', label: 'Leaderboard', icon: <TrophyIcon /> },
  { to: '/profile', label: 'Profile', icon: <UserIcon /> },
]

export function AppShell() {
  const location = useLocation()
  const soundEnabled = useSettings((s) => s.soundEnabled)
  const setSoundEnabled = useSettings((s) => s.setSoundEnabled)

  const account = useAccount((s) => s.account)
  const accountStatus = useAccount((s) => s.status)
  useEffect(() => {
    void useAccount.getState().init()
  }, [])

  const xp = useProgress((s) => s.save.xp)
  const items = useProgress((s) => s.save.items)
  const known = new Set(QUESTIONS.map((q) => q.id))
  const due = reviewQueue(items, toDay(), Infinity).filter((id) => known.has(id)).length

  // Ambient music follows its setting; audio unlocks on the first gesture.
  const musicEnabled = useSettings((s) => s.musicEnabled)
  useEffect(() => unlockAudioOnGesture(), [])
  useEffect(() => {
    if (musicEnabled) startMusic()
    else stopMusic()
  }, [musicEnabled])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="bg-accent text-bg sr-only z-50 rounded-lg px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {/* The top bar is styled as a game HUD (.hud-bar, .game-plate in index.css). */}
      <header className="hud-bar">
        <div className="mx-auto flex h-20 max-w-[90rem] items-center gap-3 px-6 xl:gap-8 xl:px-8">
          <NavLink to="/" aria-label="Kubeward home" className="self-center rounded-lg">
            <Logo compactBelowXl />
          </NavLink>

          <nav aria-label="Main" className="flex-1">
            <ul className="flex items-center gap-1.5 xl:gap-3">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    title={item.label}
                    // Each tab is a game button; the current one is a lit gold plate.
                    className={({ isActive }) =>
                      `game-plate relative flex h-12 items-center gap-1.5 rounded-xl px-2.5 text-sm font-bold tracking-wide whitespace-nowrap uppercase xl:gap-2 xl:px-3.5 xl:tracking-wider 2xl:px-5 ${
                        isActive ? 'game-plate-active' : 'text-muted hover:text-text'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="text-lg">{item.icon}</span>
                        {/* Below 1800px, only the current tab shows its label, so the bar fits. */}
                        <span className={isActive ? '' : 'sr-only min-[1800px]:not-sr-only'}>
                          {item.label}
                        </span>
                        {/* Reviews due: a red notification bubble on the tab's corner. */}
                        {item.to === '/review' && due > 0 && (
                          <span className="bg-danger text-bg ring-bg-raised absolute -top-2 -right-2 grid h-6 min-w-6 place-items-center rounded-full px-1.5 font-mono text-xs font-bold tracking-normal ring-2">
                            {due}
                            <span className="sr-only"> due</span>
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-3">
            {accountStatus !== 'checking' && (
              <NavLink
                to="/account"
                aria-label={account ? `Account: ${account.username}` : 'Sign in'}
                className={({ isActive }) =>
                  `game-plate flex h-12 items-center gap-2 rounded-xl px-3 text-sm font-bold whitespace-nowrap ${
                    isActive ? 'game-plate-active' : 'text-muted hover:text-text'
                  }`
                }
              >
                <UserIcon className="text-lg" />
                {account ? (
                  <span className="hidden max-w-28 truncate font-mono xl:inline">
                    {account.username}
                  </span>
                ) : (
                  <span className="hidden tracking-wide uppercase xl:inline">Sign in</span>
                )}
              </NavLink>
            )}
            <NavLink to="/profile" className="rounded-xl">
              <RankBadge xp={xp} compact />
            </NavLink>
            <IconButton
              label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
              aria-pressed={!soundEnabled}
              icon={soundEnabled ? <VolumeIcon /> : <MuteIcon />}
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="game-plate h-12 w-12 hover:bg-transparent"
            />
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        // The map screen is a full-bleed sea that fits the window exactly (no
        // scrolling, no padding); other screens are padded and centred.
        className={`flex-1 outline-none ${location.pathname === '/' ? 'overflow-clip' : 'px-8 pt-10 pb-16'}`}
      >
        <motion.div
          // Re-keying on the path replays the entrance animation for every screen.
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className={location.pathname === '/' ? '' : 'mx-auto max-w-[90rem]'}
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}
