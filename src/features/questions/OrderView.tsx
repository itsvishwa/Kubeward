/**
 * Order the steps: pick steps from the shuffled pool to build the sequence.
 * Clicking a placed step (or pressing Backspace) puts it back.
 *
 * A click-to-place design rather than drag-and-drop: it is faster, works with
 * the keyboard (keys 1–8 pick from the pool), and needs no drag library.
 */
import { useEffect, useState } from 'react'
import type { OrderQuestion } from '@/content/schema'
import { shuffleChanged } from '@/lib/shuffle'
import { Button } from '@/ui/Button'
import { isTypingTarget, type QuestionViewProps } from './types'

export function OrderView({ question, result, onSubmit }: QuestionViewProps<OrderQuestion>) {
  const steps = question.data.steps
  const [pool] = useState(() => shuffleChanged(steps))
  const [placed, setPlaced] = useState<string[]>([])
  const locked = result !== undefined
  const remaining = pool.filter((s) => !placed.includes(s))
  const marks = result?.format === 'order' ? result.stepsCorrect : undefined

  const place = (step: string) => !locked && setPlaced((p) => [...p, step])
  const unplace = (step: string) => !locked && setPlaced((p) => p.filter((s) => s !== step))
  const submit = () => {
    if (!locked && placed.length === steps.length) onSubmit({ format: 'order', steps: placed })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked || isTypingTarget(e.target) || e.altKey || e.ctrlKey || e.metaKey) return
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= remaining.length) {
        e.preventDefault()
        place(remaining[n - 1]!)
      } else if (e.key === 'Backspace' && placed.length > 0) {
        e.preventDefault()
        unplace(placed.at(-1)!)
      } else if (e.key === 'Enter') {
        // Enter always submits, even when focus is on a step button or the page.
        e.preventDefault()
        submit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="grid grid-cols-2 gap-6"
    >
      {/* After checking, the empty pool gives way to the correct order. */}
      {locked && marks && !result?.correct ? (
        <section aria-labelledby="correct-heading">
          <h2
            id="correct-heading"
            className="text-muted mb-3 text-xs font-semibold tracking-widest uppercase"
          >
            Correct order
          </h2>
          <ol className="grid gap-2">
            {steps.map((s, i) => (
              <li
                key={s}
                className="border-success/50 bg-success/5 flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm"
              >
                <span className="text-success w-5 shrink-0 font-mono text-xs">{i + 1}.</span>
                {s}
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <section aria-labelledby="pool-heading">
          <h2
            id="pool-heading"
            className="text-muted mb-3 text-xs font-semibold tracking-widest uppercase"
          >
            Steps
          </h2>
          <ul className="grid gap-2">
            {remaining.map((step, i) => (
              <li key={step}>
                <button
                  type="button"
                  onClick={() => place(step)}
                  disabled={locked}
                  className="border-line hover:border-accent/60 hover:bg-surface-2 flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition"
                >
                  <kbd className="border-line text-muted flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs">
                    {i + 1}
                  </kbd>
                  {step}
                </button>
              </li>
            ))}
            {remaining.length === 0 && !locked && (
              <li className="text-muted text-sm">All steps placed. Submit when ready.</li>
            )}
          </ul>
        </section>
      )}

      <section aria-labelledby="order-heading">
        <h2
          id="order-heading"
          className="text-muted mb-3 text-xs font-semibold tracking-widest uppercase"
        >
          Your order
        </h2>
        <ol className="grid gap-2">
          {placed.map((step, i) => {
            const mark = marks?.[i]
            const tone =
              mark === undefined
                ? 'border-accent/50 bg-accent/5'
                : mark
                  ? 'border-success bg-success/10'
                  : 'border-danger bg-danger/10'
            return (
              <li key={step}>
                <button
                  type="button"
                  onClick={() => unplace(step)}
                  disabled={locked}
                  aria-label={`Step ${i + 1}: ${step}. ${locked ? '' : 'Click to remove.'}`}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition ${tone}`}
                >
                  <span className="text-accent w-5 shrink-0 font-mono text-xs">{i + 1}.</span>
                  {step}
                </button>
              </li>
            )
          })}
          {/* Empty slots show how many steps are still to place. */}
          {Array.from({ length: steps.length - placed.length }, (_, i) => (
            <li
              key={`slot-${i}`}
              aria-hidden="true"
              className="border-line h-11 rounded-xl border border-dashed"
            />
          ))}
        </ol>
      </section>

      {!locked && (
        <div className="col-span-2 flex items-center justify-between gap-4">
          <p className="text-muted text-xs">Keys 1–8 pick a step. Backspace undoes the last one.</p>
          <Button type="submit" disabled={placed.length !== steps.length}>
            Submit <kbd className="font-mono text-xs opacity-70">↵</kbd>
          </Button>
        </div>
      )}
    </form>
  )
}
