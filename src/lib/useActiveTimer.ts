/**
 * A stopwatch that only runs while `running` is true. Used for level time:
 * it pauses during feedback (reading explanations shouldn't cost stars) and
 * while the pause menu is open.
 */
import { useEffect, useState } from 'react'

/** Tick interval. Fine enough for a seconds display; cheap on re-renders. */
const TICK_MS = 250

/** Returns elapsed active time in milliseconds. Remount the caller to reset it. */
export function useActiveTimer(running: boolean): number {
  const [elapsedMs, setElapsedMs] = useState(0)

  useEffect(() => {
    if (!running) return
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      setElapsedMs((ms) => ms + (now - last))
      last = now
    }, TICK_MS)
    return () => window.clearInterval(id)
  }, [running])

  return elapsedMs
}

/** Formats seconds as m:ss. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
