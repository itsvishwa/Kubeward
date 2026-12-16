/**
 * Command question: a realistic terminal where the player types the command.
 *
 * Optional `context` is printed as earlier terminal output to set the scene.
 * After submitting, the typed command stays visible as the last line and the
 * feedback panel (outside this view) explains any differences.
 */
import { useState } from 'react'
import type { CommandQuestion } from '@/content/schema'
import { Button } from '@/ui/Button'
import { Terminal, TerminalPrompt } from '@/ui/Terminal'
import type { QuestionViewProps } from './types'

export function CommandView({ question, result, onSubmit }: QuestionViewProps<CommandQuestion>) {
  const [input, setInput] = useState('')
  const locked = result !== undefined

  const submit = () => {
    if (!locked && input.trim()) onSubmit({ format: 'command', input })
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <Terminal title="controlplane — bash">
        {question.data.context && (
          <pre className="mb-2 whitespace-pre-wrap text-slate-400">{question.data.context}</pre>
        )}
        <label className="flex items-center gap-2">
          <TerminalPrompt />
          <span className="sr-only">Command</span>
          <input
            // Autofocus so the player can start typing immediately, like a real shell.
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            readOnly={locked}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            aria-describedby="command-help"
            className={`flex-1 bg-transparent font-mono caret-cyan-300 outline-none ${
              result ? (result.correct ? 'text-emerald-300' : 'text-rose-300') : 'text-slate-100'
            }`}
          />
        </label>
      </Terminal>

      {!locked && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <p id="command-help" className="text-muted text-xs">
            Nothing is executed. <code className="font-mono">k</code> works for kubectl, and flag
            order doesn't matter.
          </p>
          <Button type="submit" disabled={!input.trim()}>
            Run <kbd className="font-mono text-xs opacity-70">↵</kbd>
          </Button>
        </div>
      )}
    </form>
  )
}
