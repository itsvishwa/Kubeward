/**
 * Knowledge dashboard, "check my knowledge" (design spec §7):
 *  - exam readiness (domain mastery weighted like the exam) and totals,
 *  - mastery per domain with a drill-down per topic,
 *  - questions answered per day over the last 30 days,
 *  - the 10 weakest questions, with a "Review now" session.
 */
import { useState } from 'react'
import { topicName } from '@/content/topics'
import { Link } from 'react-router'
import { getQuestion, QUESTIONS, questionsInDomain } from '@/content/bank'
import { getRegion, REGIONS, type DomainId } from '@/content/regions'
import { toDay } from '@/engine/dates'
import { MAX_BOX } from '@/engine/leitner'
import { domainMastery, readiness, topicMastery, weakestItems } from '@/engine/mastery'
import { accuracyOf, coverage, dailyActivity } from '@/engine/stats'
import { displayedStreak } from '@/engine/streak'
import { useProgress } from '@/store/progressStore'
import { Panel } from '@/ui/Panel'
import { ActivityChart } from './ActivityChart'

const pct = (x: number) => `${Math.round(x * 100)}%`

export function StatsPage() {
  const save = useProgress((s) => s.save)
  const today = toDay()
  const items = save.items
  const ready = readiness(QUESTIONS, items)
  const cov = coverage(QUESTIONS, items)
  const activity = dailyActivity(save.stats.history, today)
  const recent = accuracyOf(activity)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Stats</h1>
        <p className="text-muted mt-2">
          How ready you are for the CKA, based on how well you remember each question.
        </p>
      </div>

      <div className="grid grid-cols-[340px_1fr] gap-6">
        <Panel as="section" aria-labelledby="readiness-heading" className="flex flex-col">
          <h2 id="readiness-heading" className="text-muted text-sm font-medium">
            Exam readiness
          </h2>
          <p className="mt-2 font-mono text-6xl font-semibold tracking-tight">{pct(ready)}</p>
          <p className="text-muted mt-3 text-sm">
            Average mastery per region, weighted like the exam (Troubleshooting counts 30%). A
            question is mastered once it reaches the last review box.
          </p>
          <dl className="mt-auto grid grid-cols-2 gap-3 pt-6">
            <Total label="Seen" value={`${cov.seen}/${cov.total}`} />
            <Total label="Mastered" value={String(cov.mastered)} />
            <Total label="Accuracy, 30 days" value={recent === undefined ? '–' : pct(recent)} />
            <Total label="Streak" value={`${displayedStreak(save.streak, today)}d`} />
          </dl>
        </Panel>

        <DomainPanel items={items} />
      </div>

      <Panel as="section" aria-labelledby="activity-heading">
        <h2 id="activity-heading" className="font-semibold">
          Questions answered per day, last 30 days
        </h2>
        <ActivityChart days={activity} />
      </Panel>

      <WeakestPanel items={items} />
    </div>
  )
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-2/60 rounded-xl p-3">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="mt-1 font-mono text-xl font-semibold">{value}</dd>
    </div>
  )
}

type Items = ReturnType<typeof useProgress.getState>['save']['items']

/** Mastery per region as horizontal bars; a row expands to its topics. */
function DomainPanel({ items }: { items: Items }) {
  const [open, setOpen] = useState<DomainId | undefined>()

  return (
    <Panel as="section" aria-labelledby="mastery-heading">
      <h2 id="mastery-heading" className="font-semibold">
        Mastery by region
      </h2>
      <p className="text-muted mt-1 text-sm">Select a region to see its topics.</p>
      <ul className="mt-4 space-y-1">
        {REGIONS.map((r) => {
          const expanded = open === r.id
          return (
            <li key={r.id}>
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? undefined : r.id)}
                className="hover:bg-surface-2/60 grid w-full grid-cols-[180px_1fr] items-center gap-4 rounded-lg px-2 py-2 text-left"
              >
                <span>
                  <span className="block text-sm font-medium">{r.name}</span>
                  <span className="text-muted text-xs">{r.weight}% of the exam</span>
                </span>
                <Bar value={domainMastery(QUESTIONS, r.id, items)} domain={r.id} />
              </button>
              {expanded && <TopicList domain={r.id} items={items} />}
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

/** One horizontal bar with its value at the tip. Colour carries region identity only. */
function Bar({ value, domain, thin }: { value: number; domain: DomainId; thin?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span
        className={`bg-surface-2 relative flex-1 overflow-hidden rounded-r ${thin ? 'h-2' : 'h-3'}`}
        aria-hidden="true"
      >
        <span
          className="absolute inset-y-0 left-0 rounded-r transition-[width] duration-500"
          style={{ width: `${value * 100}%`, background: `var(--chart-${domain})` }}
        />
      </span>
      <span className="w-10 text-right font-mono text-sm">{pct(value)}</span>
    </span>
  )
}

function TopicList({ domain, items }: { domain: DomainId; items: Items }) {
  const questions = questionsInDomain(domain)
  const mastery = topicMastery(questions, items)
  const topics = [...mastery.entries()].sort((a, b) => a[1] - b[1])

  return (
    <ul className="border-line mt-1 mb-3 ml-2 space-y-1 border-l pl-4">
      {topics.map(([topic, value]) => {
        const inTopic = questions.filter((q) => q.topic === topic)
        const seen = inTopic.filter((q) => (items[q.id]?.seen ?? 0) > 0).length
        const params = new URLSearchParams({ domain, topic, format: 'all', count: '10' })
        return (
          <li key={topic} className="grid grid-cols-[164px_1fr_90px] items-center gap-4 py-1">
            <span>
              <span className="block text-xs">{topicName(topic)}</span>
              <span className="text-muted text-[11px]">
                {seen}/{inTopic.length} seen
              </span>
            </span>
            <Bar value={value} domain={domain} thin />
            <Link
              to={`/practice/play?${params}`}
              className="text-accent text-right text-xs hover:underline"
            >
              Practice
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** The questions missed most often, with a one-click practice session. */
function WeakestPanel({ items }: { items: Items }) {
  const weak = weakestItems(items, 10).filter((w) => w.missRate > 0 && getQuestion(w.id))
  const ids = weak.map((w) => w.id).join(',')

  return (
    <Panel as="section" aria-labelledby="weak-heading" className="flex flex-col">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="weak-heading" className="font-semibold">
          Weakest questions
        </h2>
        {weak.length > 0 && (
          <Link
            to={`/practice/play?ids=${ids}`}
            className="bg-accent text-bg rounded-lg px-3 py-1.5 text-sm font-semibold"
          >
            Review now
          </Link>
        )}
      </div>
      {weak.length === 0 ? (
        <p className="text-muted mt-4 text-sm">
          Nothing missed yet. Questions you get wrong will show up here.
        </p>
      ) : (
        <ol className="mt-3 grid grid-cols-2 gap-x-8">
          {weak.map((w) => {
            const q = getQuestion(w.id)!
            const region = getRegion(q.domain)
            const p = items[w.id]!
            return (
              <li key={w.id} className="border-line border-t py-2.5">
                <p className="line-clamp-2 text-sm">{q.prompt}</p>
                <p className="text-muted mt-1 text-xs">
                  {region.name} · {topicName(q.topic)} · missed {p.seen - p.correct} of {p.seen} ·
                  box {p.box}/{MAX_BOX}
                </p>
              </li>
            )
          })}
        </ol>
      )}
    </Panel>
  )
}
