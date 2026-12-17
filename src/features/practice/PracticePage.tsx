/**
 * Practice setup: choose a region, topic, question format and length, then
 * start. Settings go into the URL (/practice/play?...), so Retry and the back
 * button behave as expected.
 */
import { useNavigate } from 'react-router'
import { topicName } from '@/content/topics'
import { useState, type ReactNode } from 'react'
import { REGIONS } from '@/content/regions'
import type { QuestionFormat } from '@/content/schema'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { FORMAT_LABELS } from '../questions/types'
import {
  DEFAULT_FILTER,
  filterToParams,
  matchingQuestions,
  PRACTICE_COUNTS,
  topicsFor,
  type PracticeFilter,
} from './sessions'

const FORMATS = Object.keys(FORMAT_LABELS) as QuestionFormat[]

export function PracticePage() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<PracticeFilter>(DEFAULT_FILTER)
  const available = matchingQuestions(filter).length
  const topics = topicsFor(filter.domain)

  const update = (patch: Partial<PracticeFilter>) => setFilter((f) => ({ ...f, ...patch }))

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Practice</h1>
      <p className="text-muted mt-2">
        Drill anything, with no hearts and no timer. Questions you know least come first, and every
        answer updates your review schedule.
      </p>

      <Panel as="section" className="mt-8 space-y-6" aria-label="Practice settings">
        <Field label="Region">
          <Choice
            selected={filter.domain === 'all'}
            onClick={() => update({ domain: 'all', topic: 'all' })}
          >
            All regions
          </Choice>
          {REGIONS.map((r) => (
            <Choice
              key={r.id}
              selected={filter.domain === r.id}
              onClick={() => update({ domain: r.id, topic: 'all' })}
            >
              {r.name}
            </Choice>
          ))}
        </Field>

        <Field label="Topic">
          <Choice selected={filter.topic === 'all'} onClick={() => update({ topic: 'all' })}>
            All topics
          </Choice>
          {topics.map((t) => (
            <Choice key={t} selected={filter.topic === t} onClick={() => update({ topic: t })}>
              {topicName(t)}
            </Choice>
          ))}
        </Field>

        <Field label="Format">
          <Choice selected={filter.format === 'all'} onClick={() => update({ format: 'all' })}>
            Any format
          </Choice>
          {FORMATS.map((f) => (
            <Choice key={f} selected={filter.format === f} onClick={() => update({ format: f })}>
              {FORMAT_LABELS[f]}
            </Choice>
          ))}
        </Field>

        <Field label="Questions">
          {PRACTICE_COUNTS.map((n) => (
            <Choice key={n} selected={filter.count === n} onClick={() => update({ count: n })}>
              {n}
            </Choice>
          ))}
        </Field>

        <div className="border-line flex items-center justify-between gap-4 border-t pt-5">
          <p className="text-muted text-sm" aria-live="polite">
            {available === 0
              ? 'No questions match these settings yet.'
              : `${Math.min(available, filter.count)} of ${available} matching questions.`}
          </p>
          <Button
            disabled={available === 0}
            onClick={() => navigate(`/practice/play?${filterToParams(filter)}`)}
          >
            Start practice
          </Button>
        </div>
      </Panel>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="text-muted mb-2 text-xs font-semibold tracking-widest uppercase">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

/** A toggle-style option button; exactly one per Field is selected. */
function Choice({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-lg border px-3 py-1.5 text-sm transition ${
        selected
          ? 'border-accent bg-accent/15 text-text'
          : 'border-line text-muted hover:text-text hover:bg-surface-2'
      }`}
    >
      {children}
    </button>
  )
}
