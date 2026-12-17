/**
 * Multiple choice. Single-answer questions behave like radio buttons;
 * questions with several correct answers say "Select all that apply" and
 * behave like checkboxes. Keys 1–6 toggle choices, Enter submits from anywhere.
 */
import { useEffect, useState } from 'react'
import type { McqQuestion } from '@/content/schema'
import { shuffle } from '@/lib/shuffle'
import { Button } from '@/ui/Button'
import { isTypingTarget, type QuestionViewProps } from './types'

export function McqView({ question, result, onSubmit }: QuestionViewProps<McqQuestion>) {
  const { choices, answer, shuffle: shouldShuffle = true } = question.data
  const multi = answer.length > 1

  // Display order → original choice index. Computed once per question.
  const [order] = useState(() => {
    const indexes = choices.map((_, i) => i)
    return shouldShuffle ? shuffle(indexes) : indexes
  })
  const [selected, setSelected] = useState<number[]>([])
  const locked = result !== undefined

  const toggle = (choice: number) => {
    if (locked) return
    setSelected((prev) => {
      if (!multi) return [choice]
      return prev.includes(choice) ? prev.filter((c) => c !== choice) : [...prev, choice]
    })
  }

  const submit = () => {
    if (!locked && selected.length > 0) onSubmit({ format: 'mcq', selected })
  }

  // Number keys pick the n-th displayed choice; Enter submits.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked || isTypingTarget(e.target) || e.altKey || e.ctrlKey || e.metaKey) return
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= order.length) {
        e.preventDefault()
        toggle(order[n - 1]!)
      } else if (e.key === 'Enter') {
        // Enter always submits, even when focus is on a choice button or the page.
        e.preventDefault()
        submit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const correctSet = result?.format === 'mcq' ? new Set(result.correctIndexes) : undefined

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      {multi && <p className="text-accent mb-3 text-sm font-medium">Select all that apply.</p>}

      <div role={multi ? 'group' : 'radiogroup'} aria-label="Choices" className="grid gap-3">
        {order.map((choice, displayIndex) => {
          const isSelected = selected.includes(choice)
          const isCorrect = correctSet?.has(choice)
          let tone = isSelected
            ? 'border-accent bg-accent/10'
            : 'border-line hover:border-accent/50 hover:bg-surface-2'
          if (correctSet) {
            if (isCorrect) tone = 'border-success bg-success/10'
            else if (isSelected) tone = 'border-danger bg-danger/10'
            else tone = 'border-line opacity-60'
          }

          return (
            <button
              key={choice}
              type="button"
              role={multi ? 'checkbox' : 'radio'}
              aria-checked={isSelected}
              disabled={locked}
              onClick={() => toggle(choice)}
              className={`flex items-center gap-4 rounded-xl border px-4 py-3 text-left transition ${tone}`}
            >
              <kbd className="border-line text-muted flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs">
                {displayIndex + 1}
              </kbd>
              <span className="text-[15px] leading-snug">{choices[choice]}</span>
              {correctSet && isCorrect && (
                <span className="text-success ml-auto text-sm">✓ correct</span>
              )}
              {correctSet && isSelected && !isCorrect && (
                <span className="text-danger ml-auto text-sm">✗ your pick</span>
              )}
            </button>
          )
        })}
      </div>

      {!locked && (
        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={selected.length === 0}>
            Submit <kbd className="font-mono text-xs opacity-70">↵</kbd>
          </Button>
        </div>
      )}
    </form>
  )
}
