/**
 * Route table. Every screen renders inside AppShell.
 *
 * The router is created once at module load (not inside the component) so it
 * survives re-renders. Unknown paths fall through to NotFound; on Vercel,
 * vercel.json rewrites every path to index.html so deep links work.
 *
 * The map is the landing page and loads with the app. Every other screen is
 * loaded on demand (`lazy`), so the first visit downloads less.
 */
import { createBrowserRouter, RouterProvider } from 'react-router'
import { MapPage } from '@/features/map/MapPage'
import { AppShell } from './AppShell'
import { NotFound } from './NotFound'

const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <NotFound />,
    children: [
      { path: '/', element: <MapPage /> },
      {
        path: '/play/:domain/:level',
        lazy: () => import('@/features/level/LevelPage').then((m) => ({ Component: m.LevelPage })),
      },
      {
        path: '/practice',
        lazy: () =>
          import('@/features/practice/PracticePage').then((m) => ({ Component: m.PracticePage })),
      },
      {
        path: '/practice/play',
        lazy: () =>
          import('@/features/practice/PracticePlayPage').then((m) => ({
            Component: m.PracticePlayPage,
          })),
      },
      {
        path: '/review',
        lazy: () =>
          import('@/features/practice/ReviewPage').then((m) => ({ Component: m.ReviewPage })),
      },
      {
        path: '/review/play',
        lazy: () =>
          import('@/features/practice/ReviewPlayPage').then((m) => ({
            Component: m.ReviewPlayPage,
          })),
      },
      {
        path: '/stats',
        lazy: () => import('@/features/stats/StatsPage').then((m) => ({ Component: m.StatsPage })),
      },
      {
        path: '/profile',
        lazy: () =>
          import('@/features/profile/ProfilePage').then((m) => ({ Component: m.ProfilePage })),
      },
      {
        path: '/leaderboard',
        lazy: () =>
          import('@/features/account/LeaderboardPage').then((m) => ({
            Component: m.LeaderboardPage,
          })),
      },
      {
        path: '/account',
        lazy: () =>
          import('@/features/account/AccountPage').then((m) => ({ Component: m.AccountPage })),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
