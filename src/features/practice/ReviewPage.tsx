/**
 * Review hub: how many questions are due today, a start button, and how the
 * player's questions are spread across the Leitner boxes.
 */
import { Link } from 'react-router'
import { QUESTIONS } from '@/content/bank'
import { addDays, toDay } from '@/engine/dates'
import { BOX_INTERVAL_DAYS, MAX_BOX, reviewQueue } from '@/engine/leitner'
import { useProgress } from '@/store/progressStore'
import { Panel } from '@/ui/Panel'
import { REVIEW_LIMIT } from './sessions'

const BOX_NAMES = ['Learning', 'Box 1', 'Box 2', 'Box 3', 'Box 4', 'Mastered']

export function ReviewPage() {
  const items = useProgress((s) => s.save.items)
  const today = toDay()
  const known = new Set(QUESTIONS.map((q) => q.id))
  const due = reviewQueue(items, today, Infinity).filter((id) => known.has(id)).length

  const seen = Object.entries(items).filter(([id]) => known.has(id))
  const perBox = Array.from(
    { length: MAX_BOX + 1 },
    (_, box) => seen.filter(([, p]) => p.box === box).length,
  )
  const nextDue = seen
    .map(([, p]) => p.due)
    .filter((d) => d > today)
    .sort()[0]

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Review</h1>
      <p className="text-muted mt-2">
        Questions come back just before you'd forget them. A right answer sends a question to the
        next box and a longer wait; a wrong one starts it over.
      </p>

      <Panel as="section" className="mt-8 flex items-center justify-between gap-6">
        <div>
          <p className="font-mono text-4xl font-semibold">{due}</p>
          <p className="text-muted text-sm">
            {due === 0
              ? seen.length === 0
                ? 'Nothing to review yet. Attack a region first.'
                : `All caught up.${nextDue ? ` Next review on ${nextDue}.` : ''}`
              : `question${due === 1 ? '' : 's'} due today${due > REVIEW_LIMIT ? ` (up to ${REVIEW_LIMIT} per session)` : ''}`}
          </p>
        </div>
        {due > 0 ? (
          <Link
            to="/review/play"
            className="bg-accent text-bg rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            Start review
          </Link>
        ) : (
          <Link
            to="/practice"
            className="border-line hover:bg-surface-2 rounded-xl border px-5 py-2.5 text-sm"
          >
            Practice instead
          </Link>
        )}
      </Panel>

      <Panel as="section" className="mt-6" aria-labelledby="boxes-heading">
        <h2 id="boxes-heading" className="font-semibold">
          Your boxes
        </h2>
        <p className="text-muted mt-1 text-sm">
          {seen.length} of {QUESTIONS.length} questions seen.
        </p>
        <ol className="mt-5 grid grid-cols-6 gap-3">
          {perBox.map((count, box) => (
            <li key={box} className="bg-surface-2/60 rounded-xl p-3 text-center">
              <p className="font-mono text-2xl font-semibold">{count}</p>
              <p className="text-xs">{BOX_NAMES[box]}</p>
              <p className="text-muted mt-1 text-[11px]">
                {box === 0 ? 'same day' : `every ${BOX_INTERVAL_DAYS[box]}d`}
              </p>
            </li>
          ))}
        </ol>
        <p className="text-muted mt-4 text-xs">
          For example, a question you answer correctly today from box 3 comes back on{' '}
          {new Date(addDays(today, BOX_INTERVAL_DAYS[4]) + 'T00:00:00').toLocaleDateString(
            'en-GB',
            {
              day: 'numeric',
              month: 'long',
            },
          )}
          .
        </p>
      </Panel>
    </div>
  )
}
