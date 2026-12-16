/**
 * Plays today's review queue. Retry rebuilds the queue, which by then holds
 * only the questions that are still due (the ones just missed).
 */
import { useState } from 'react'
import { Link } from 'react-router'
import { toDay } from '@/engine/dates'
import { useProgress } from '@/store/progressStore'
import { Panel } from '@/ui/Panel'
import { SessionRunner } from '../level/SessionRunner'
import { buildReviewSession } from './sessions'

export function ReviewPlayPage() {
  const [attempt, setAttempt] = useState(0)
  return <ReviewAttempt key={attempt} onRetry={() => setAttempt((a) => a + 1)} />
}

function ReviewAttempt({ onRetry }: { onRetry: () => void }) {
  // Snapshot the queue at start; answering changes what's due.
  const [session] = useState(() => buildReviewSession(useProgress.getState().save.items, toDay()))

  if (!session) {
    return (
      <Panel className="mx-auto max-w-lg text-center">
        <p className="text-lg font-semibold">All caught up</p>
        <p className="text-muted mt-1">Nothing is due for review right now.</p>
        <Link to="/review" className="text-accent mt-4 inline-block hover:underline">
          Back to review
        </Link>
      </Panel>
    )
  }
  return <SessionRunner session={session} onRetry={onRetry} exitTo="/review" exitLabel="Review" />
}
