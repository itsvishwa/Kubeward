/**
 * End-of-session summary: outcome, stars (campaign only), accuracy, XP, time,
 * best combo, and what was earned (badges, rank-up, unlocked regions), plus a
 * per-question recap. Offers Retry and a way back.
 */
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { getRegion } from '@/content/regions'
import { getBadge } from '@/engine/badges'
import type { Outcome, SessionRewards, SessionSummary } from '@/engine/progress'
import { parSecondsFor } from '@/engine/scoring'
import { formatClock } from '@/lib/useActiveTimer'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { correctCount, type LevelState } from './levelReducer'

const HEADLINES: Record<Outcome, { title: string; sub: string; good: boolean }> = {
  cleared: { title: 'Level cleared', sub: 'The cluster is a little healthier.', good: true },
  failed: {
    title: 'Not cleared yet',
    sub: 'You need 70% to clear a level. Try again.',
    good: false,
  },
  victory: { title: 'Incident resolved', sub: 'The boss is defeated.', good: true },
  defeated: { title: 'Out of hearts', sub: 'The incident got away this time.', good: false },
  timeout: {
    title: "Time's up",
    sub: 'The incident escalated before you finished.',
    good: false,
  },
}

/** Practice and review aren't pass/fail, so they get a neutral headline. */
function headlineFor(summary: SessionSummary) {
  if (summary.kind === 'campaign') return HEADLINES[summary.outcome]
  return {
    title: summary.kind === 'review' ? 'Review complete' : 'Practice complete',
    sub: 'Your answers have updated your review schedule.',
    // Not pass/fail, so never shown in "failure" red.
    good: true,
  }
}

interface ResultScreenProps {
  summary: SessionSummary
  state: LevelState
  /** Undefined until saved, or if nothing was answered. */
  rewards: SessionRewards | undefined
  onRetry: () => void
  exitTo: string
  exitLabel: string
}

export function ResultScreen({
  summary,
  state,
  rewards,
  onRetry,
  exitTo,
  exitLabel,
}: ResultScreenProps) {
  const headline = headlineFor(summary)
  const { level } = state
  const total = level.questions.length
  const correct = correctCount(state)
  const par = parSecondsFor(level.questions.map((q) => q.format))
  const isCampaign = summary.kind === 'campaign'

  return (
    <div className="mx-auto max-w-3xl">
      <Panel className="text-center">
        <p className="text-muted text-sm">
          {level.subtitle} · {level.title}
        </p>
        <div className="relative">
          {headline.good && <Burst />}
          <h1
            className={`relative mt-2 text-4xl font-semibold tracking-tight ${headline.good ? 'text-success' : 'text-danger'}`}
          >
            {headline.title}
          </h1>
        </div>
        <p className="text-muted mt-2">{headline.sub}</p>

        {isCampaign && (
          <div
            className="mt-6 flex justify-center gap-3 text-4xl"
            aria-label={`${summary.stars} of 3 stars`}
          >
            {[1, 2, 3].map((n) => (
              <motion.span
                key={n}
                aria-hidden="true"
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.15 * n, type: 'spring', stiffness: 260, damping: 14 }}
                className={n <= summary.stars ? 'text-warning' : 'text-line'}
              >
                ★
              </motion.span>
            ))}
          </div>
        )}

        <dl className="mt-8 grid grid-cols-4 gap-4">
          <Stat
            label="Accuracy"
            value={`${Math.round(summary.accuracy * 100)}%`}
            detail={`${correct}/${total}`}
          />
          <Stat label="XP earned" value={String(state.xp)} />
          <Stat
            label="Time"
            value={formatClock(summary.elapsedSeconds)}
            detail={`par ${formatClock(par)}`}
          />
          <Stat label="Best combo" value={`×${state.bestCombo}`} />
        </dl>

        {rewards && <Rewards rewards={rewards} />}

        {isCampaign && (
          <p className="text-muted mt-6 text-xs">
            Stars: 1 for clearing (70%), 2 for 90% accuracy, 3 for 90% within par time.
          </p>
        )}

        <div className="mt-8 flex justify-center gap-3">
          <Button variant="ghost" onClick={onRetry} autoFocus>
            Retry
          </Button>
          <Link
            to={exitTo}
            className="bg-accent text-bg inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold"
          >
            Back to {exitLabel.toLowerCase()}
          </Link>
        </div>
      </Panel>

      <Panel as="section" className="mt-6" aria-labelledby="recap-heading">
        <h2 id="recap-heading" className="font-semibold">
          Recap
        </h2>
        <ol className="divide-line mt-3 divide-y">
          {level.questions.map((q, i) => {
            const record = state.records[i]
            return (
              <li key={`${i}-${q.id}`} className="flex items-start gap-3 py-3 text-sm">
                <span
                  className={`w-4 shrink-0 ${
                    record ? (record.correct ? 'text-success' : 'text-danger') : 'text-muted'
                  }`}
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

/** Celebrates what this session earned: rank-up, unlocked regions, new badges. */
function Rewards({ rewards }: { rewards: SessionRewards }) {
  const items: { icon: string; text: string }[] = []
  if (rewards.rankUp) items.push({ icon: '🎖️', text: `Promoted to ${rewards.rankUp}` })
  for (const id of rewards.unlockedRegions) {
    items.push({ icon: '🗺️', text: `${getRegion(id).name} unlocked` })
  }
  for (const id of rewards.newBadges) {
    const badge = getBadge(id)
    items.push({ icon: badge.icon, text: `Badge: ${badge.name}` })
  }
  if (items.length === 0) return null

  return (
    <ul className="mt-6 flex flex-wrap justify-center gap-2" aria-label="Rewards">
      {items.map((item, i) => (
        <motion.li
          key={item.text}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 + 0.1 * i }}
          className="border-accent/40 bg-accent/10 rounded-full border px-3 py-1.5 text-sm"
        >
          <span aria-hidden="true">{item.icon}</span> {item.text}
        </motion.li>
      ))}
    </ul>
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

const SPARKS = 18

/**
 * A one-shot burst of sparks behind the headline for a win. Purely decorative,
 * and reduced to a fade when the system asks for reduced motion.
 */
function Burst() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2">
      {Array.from({ length: SPARKS }, (_, i) => {
        const angle = (i / SPARKS) * Math.PI * 2
        const distance = 150 + (i % 3) * 45
        return (
          <motion.span
            key={i}
            className={`absolute -mt-1.5 -ml-1.5 size-3 rounded-full ${i % 2 ? 'bg-accent' : 'bg-warning'}`}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1.3 }}
            animate={{
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance * 0.45,
              opacity: 0,
              scale: 0.4,
            }}
            transition={{ duration: 1.1, ease: 'easeOut', delay: 0.05 }}
          />
        )
      })}
    </div>
  )
}
