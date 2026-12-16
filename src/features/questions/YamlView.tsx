/**
 * YAML fill-in: the snippet is shown as code with text inputs where the
 * blanks are. Tab moves between blanks, Enter submits.
 */
import { Fragment, useMemo, useState } from 'react'
import type { YamlQuestion } from '@/content/schema'
import { splitYamlTemplate } from '@/engine/answerCheck'
import { Button } from '@/ui/Button'
import type { QuestionViewProps } from './types'

export function YamlView({ question, result, onSubmit }: QuestionViewProps<YamlQuestion>) {
  const { template, blanks } = question.data
  const parts = useMemo(() => splitYamlTemplate(template), [template])
  const [values, setValues] = useState<string[]>(() => blanks.map(() => ''))
  const locked = result !== undefined
  const marks = result?.format === 'yaml' ? result.blanksCorrect : undefined
  const allFilled = values.every((v) => v.trim() !== '')

  const submit = () => {
    if (!locked && allFilled) onSubmit({ format: 'yaml', values })
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <pre className="border-line bg-terminal overflow-x-auto rounded-xl border p-5 font-mono text-sm leading-7 text-slate-100">
        {parts.map((part, i) => {
          if (typeof part === 'string') return <Fragment key={i}>{part}</Fragment>

          const index = part.blank
          const value = values[index] ?? ''
          const mark = marks?.[index]
          const tone =
            mark === undefined
              ? 'border-accent/60 focus:border-accent'
              : mark
                ? 'border-emerald-400 text-emerald-300'
                : 'border-rose-400 text-rose-300'

          return (
            <Fragment key={i}>
              <input
                autoFocus={index === 0}
                aria-label={`Blank ${index + 1}`}
                value={value}
                readOnly={locked}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                onChange={(e) =>
                  setValues((prev) => prev.map((v, j) => (j === index ? e.target.value : v)))
                }
                // Grow with the text so long values stay readable.
                style={{ width: `${Math.max(8, value.length + 2)}ch` }}
                className={`mx-0.5 rounded-md border bg-white/5 px-1.5 font-mono outline-none ${tone}`}
              />
              {mark === false && (
                <span className="ml-2 text-emerald-300">← {blanks[index]!.answers[0]}</span>
              )}
            </Fragment>
          )
        })}
      </pre>

      {!locked && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="text-muted text-xs">
            Tab moves between blanks. Quotes are optional. Case matters.
          </p>
          <Button type="submit" disabled={!allFilled}>
            Submit <kbd className="font-mono text-xs opacity-70">↵</kbd>
          </Button>
        </div>
      )}
    </form>
  )
}
