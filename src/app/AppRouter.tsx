/**
 * Route table. Every screen renders inside AppShell.
 *
 * The router is created once at module load (not inside the component) so it
 * survives re-renders. Unknown paths fall through to NotFound; on Vercel,
 * vercel.json rewrites every path to index.html so deep links work.
 */
import { createBrowserRouter, RouterProvider } from 'react-router'
import { LevelPage } from '@/features/level/LevelPage'
import { MapPage } from '@/features/map/MapPage'
import { PracticePage } from '@/features/practice/PracticePage'
import { PracticePlayPage } from '@/features/practice/PracticePlayPage'
import { ReviewPage } from '@/features/practice/ReviewPage'
import { ReviewPlayPage } from '@/features/practice/ReviewPlayPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { StatsPage } from '@/features/stats/StatsPage'
import { AppShell } from './AppShell'
import { NotFound } from './NotFound'

const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <NotFound />,
    children: [
      { path: '/', element: <MapPage /> },
      { path: '/play/:domain/:level', element: <LevelPage /> },
      { path: '/practice', element: <PracticePage /> },
      { path: '/practice/play', element: <PracticePlayPage /> },
      { path: '/review', element: <ReviewPage /> },
      { path: '/review/play', element: <ReviewPlayPage /> },
      { path: '/stats', element: <StatsPage /> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
