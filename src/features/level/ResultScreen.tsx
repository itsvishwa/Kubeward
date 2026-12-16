/**
 * End-of-level summary: outcome, stars, accuracy, XP, time against par, best
 * combo, and a per-question recap. Offers Retry and Back to map.
 */
import { motion } from 'motion/react'
import { Link } from 'react-router'
import type { Region } from '@/content/regions'
import { levelResult, parSecondsFor } from '@/engine/scoring'
import { formatClock } from '@/lib/useActiveTimer'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { correctCount, type LevelState, type Outcome } from './levelReducer'

const HEADLINES: Record<Outcome, { title: string; sub: string; good: boolean }> = {
  cleared: { title: 'Level cleared', sub: 'The cluster is a little healthier.', good: true },
  failed: {
    title: 'Not cleared yet',
    sub: 'You need 70% to clear a level. Try again.',
    good: false,
  },
  victory: { title: 'Incident resolved', sub: 'The boss is defeated.', good: true },
  defeated: { title: 'Out of hearts', sub: 'The incident got away this time.', good: false },
  timeout: { title: "Time's up", sub: 'The incident escalated before you finished.', good: false },
}

interface ResultScreenProps {
  region: Region
  state: LevelState
  elapsedSeconds: number
  onRetry: () => void
}

export function ResultScreen({ region, state, elapsedSeconds, onRetry }: ResultScreenProps) {
  const outcome = state.outcome ?? 'failed'
  const headline = HEADLINES[outcome]
  const total = state.level.questions.length
  const correct = correctCount(state)
  const par = parSecondsFor(state.level.questions.map((q) => q.format))
  const { accuracy, stars } = levelResult({
    correctCount: correct,
    total,
    elapsedSeconds,
    parSeconds: par,
  })
  // A lost boss fight earns no stars even if the answers so far were accurate.
  const shownStars = outcome === 'defeated' || outcome === 'timeout' ? 0 : stars

  return (
    <div className="mx-auto max-w-3xl">
      <Panel className="text-center">
        <p className="text-muted text-sm">
          {region.name} · {state.level.title}
        </p>
        <h1
          className={`mt-2 text-4xl font-semibold tracking-tight ${headline.good ? 'text-success' : 'text-danger'}`}
        >
          {headline.title}
        </h1>
        <p className="text-muted mt-2">{headline.sub}</p>

        <div
          className="mt-6 flex justify-center gap-3 text-4xl"
          aria-label={`${shownStars} of 3 stars`}
        >
          {[1, 2, 3].map((n) => (
            <motion.span
              key={n}
              aria-hidden="true"
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.15 * n, type: 'spring', stiffness: 260, damping: 14 }}
              className={n <= shownStars ? 'text-warning' : 'text-line'}
            >
              ★
            </motion.span>
          ))}
        </div>

        <dl className="mt-8 grid grid-cols-4 gap-4">
          <Stat
            label="Accuracy"
            value={`${Math.round(accuracy * 100)}%`}
            detail={`${correct}/${total}`}
          />
          <Stat label="XP earned" value={String(state.xp)} />
          <Stat
            label="Time"
            value={formatClock(elapsedSeconds)}
            detail={`par ${formatClock(par)}`}
          />
          <Stat label="Best combo" value={`×${state.bestCombo}`} />
        </dl>

        <p className="text-muted mt-6 text-xs">
          Stars: 1 for clearing (70%), 2 for 90% accuracy, 3 for 90% within par time.
        </p>

        <div className="mt-8 flex justify-center gap-3">
          <Button variant="ghost" onClick={onRetry} autoFocus>
            Retry
          </Button>
          <Link
            to="/"
            className="bg-accent text-bg inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold"
          >
            Back to map
          </Link>
        </div>
      </Panel>

      <Panel as="section" className="mt-6" aria-labelledby="recap-heading">
        <h2 id="recap-heading" className="font-semibold">
          Recap
        </h2>
        <ol className="divide-line mt-3 divide-y">
          {state.level.questions.map((q, i) => {
            const record = state.records[i]
            return (
              <li key={q.id} className="flex items-start gap-3 py-3 text-sm">
                <span
                  className={
                    record ? (record.correct ? 'text-success' : 'text-danger') : 'text-muted'
                  }
                >
                  {record ? (record.correct ? '✓' : '✗') : '–'}
                  <span className="sr-only">
                    {record ? (record.correct ? 'Correct' : 'Wrong') : 'Not answered'}
                  </span>
                </span>
                <span className="flex-1">{q.prompt}</span>
                <a
                  href={q.docs}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent shrink-0 text-xs hover:underline"
                >
                  Docs ↗
                </a>
              </li>
            )
          })}
        </ol>
      </Panel>
    </div>
  )
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="bg-surface-2/60 rounded-xl p-3">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="mt-1 font-mono text-xl font-semibold">{value}</dd>
      {detail && <dd className="text-muted text-xs">{detail}</dd>}
    </div>
  )
}
