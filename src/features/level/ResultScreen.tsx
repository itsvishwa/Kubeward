/**
 * End-of-session summary: outcome, stars (campaign only), accuracy, XP, time,
 * best combo, and what was earned (badges, rank-up, unlocked regions), plus a
 * per-question recap. Offers Retry and a way back.
 */
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { getRegion } from '@/content/regions'
import { getBadge } from '@/engine/badges'
import { BadgeMedal } from '@/ui/BadgeMedal'
import type { Outcome, SessionRewards, SessionSummary } from '@/engine/progress'
import { parSecondsFor } from '@/engine/scoring'
import { formatClock } from '@/lib/useActiveTimer'
import { Button } from '@/ui/Button'
import { NovaFace } from '@/features/nova/Nova'
import { Panel } from '@/ui/Panel'
import { correctCount, type LevelState } from './levelReducer'

const HEADLINES: Record<Outcome, { title: string; sub: string; good: boolean }> = {
  cleared: {
    title: 'Stage cleared!',
    sub: 'You pushed the monster back. On to the next stage.',
    good: true,
  },
  failed: {
    title: 'Not this time',
    sub: 'You need 70% to clear a stage. Review what you missed, then attack again.',
    good: false,
  },
  victory: {
    title: 'Region freed!',
    sub: 'You beat the monster and won the region back for the island.',
    good: true,
  },
  defeated: {
    title: 'Out of hearts',
    sub: 'The boss won this round. Come back stronger.',
    good: false,
  },
  timeout: { title: "Time's up", sub: 'The boss got away before you finished.', good: false },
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
        {/* Nova reacts: excited for a win, thinking after a loss, smiling after practice. */}
        <NovaFace
          mood={!isCampaign ? 'smile' : headline.good ? 'excited' : 'thinking'}
          size={96}
          className="mx-auto mb-4"
        />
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
  const pills: { icon: string; text: string }[] = []
  if (rewards.rankUp) pills.push({ icon: '🎖️', text: `Promoted to ${rewards.rankUp}` })
  for (const id of rewards.unlockedRegions) {
    pills.push({ icon: '🗺️', text: `${getRegion(id).name} unlocked` })
  }
  if (pills.length === 0 && rewards.newBadges.length === 0) return null

  return (
    <div className="mt-6 flex flex-col items-center gap-4">
      {pills.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-2" aria-label="Rewards">
          {pills.map((item, i) => (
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
      )}
      {rewards.newBadges.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-3" aria-label="New badges">
          {rewards.newBadges.map((id, i) => {
            const badge = getBadge(id)
            return (
              <motion.li
                key={id}
                // Pops in after the headline, one badge after another.
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + 0.15 * i, type: 'spring', stiffness: 260, damping: 16 }}
                className="border-warning/50 bg-surface-2/80 rounded-2xl border px-5 py-3 text-left shadow-[0_0_24px_-8px_var(--warning)]"
              >
                <p className="text-warning text-center text-xs font-bold tracking-widest uppercase">
                  New badge earned!
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <BadgeMedal id={id} earned size={44} />
                  <div>
                    <p className="font-semibold">{badge.name}</p>
                    <p className="text-muted text-xs">{badge.description}</p>
                  </div>
                </div>
              </motion.li>
            )
          })}
        </ul>
      )}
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
