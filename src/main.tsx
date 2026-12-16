/**
 * App entry point: loads global styles and mounts the router.
 *
 * ScreenSizeGate shows a "use a larger screen" message below 1024px wide.
 * MotionConfig reducedMotion="user" makes every Motion animation respect the
 * operating system's "reduce motion" setting.
 */
import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppRouter } from '@/app/AppRouter'
import { ScreenSizeGate } from '@/app/ScreenSizeGate'
import '@/styles/index.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing #root element in index.html')

createRoot(rootElement).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ScreenSizeGate>
        <AppRouter />
      </ScreenSizeGate>
    </MotionConfig>
  </StrictMode>,
)
