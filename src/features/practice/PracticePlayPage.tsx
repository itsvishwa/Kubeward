/**
 * Plays a practice session described by the URL (`/practice/play?domain=…`).
 * Retry draws a new sample with the same settings.
 */
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useProgress } from '@/store/progressStore'
import { Panel } from '@/ui/Panel'
import { SessionRunner } from '../level/SessionRunner'
import { buildPracticeSession, filterFromParams } from './sessions'

export function PracticePlayPage() {
  const [params] = useSearchParams()
  const [attempt, setAttempt] = useState(0)
  return (
    <PracticeAttempt
      key={`${params.toString()}-${attempt}`}
      params={params}
      onRetry={() => setAttempt((a) => a + 1)}
    />
  )
}

function PracticeAttempt({ params, onRetry }: { params: URLSearchParams; onRetry: () => void }) {
  // Read progress once: the sample must not change while it's being played.
  const [session] = useState(() =>
    buildPracticeSession(filterFromParams(params), useProgress.getState().save.items),
  )

  if (!session) {
    return (
      <Panel className="mx-auto max-w-lg text-center">
        <p>No questions match these practice settings.</p>
        <Link to="/practice" className="text-accent mt-4 inline-block hover:underline">
          Change settings
        </Link>
      </Panel>
    )
  }
  return (
    <SessionRunner session={session} onRetry={onRetry} exitTo="/practice" exitLabel="Practice" />
  )
}
