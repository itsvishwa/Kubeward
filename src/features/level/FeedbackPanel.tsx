/**
 * Shown after every answer: right or wrong, XP earned, what the expected
 * answer was (with a token diff for commands), the explanation, and a link to
 * the official docs. Enter (the focused Continue button) moves on.
 */
import { motion } from 'motion/react'
import type { Question } from '@/content/schema'
import type { CheckResult } from '@/engine/answerCheck'
import { Button } from '@/ui/Button'

interface FeedbackPanelProps {
  question: Question
  result: CheckResult
  xp: number
  /** XP lost to hints on this answer; shown next to the XP earned. */
  hintCost: number
  isLast: boolean
  onContinue: () => void
}

export function FeedbackPanel({
  question,
  result,
  xp,
  hintCost,
  isLast,
  onContinue,
}: FeedbackPanelProps) {
  const correct = result.correct

  return (
    <motion.section
      aria-live="polite"
      aria-label="Feedback"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`mt-6 rounded-2xl border p-5 ${
        correct ? 'border-success/50 bg-success/5' : 'border-danger/50 bg-danger/5'
      }`}
    >
      <div className="flex items-center justify-between gap-4">
        <p className={`text-lg font-semibold ${correct ? 'text-success' : 'text-danger'}`}>
          {correct ? '✓ Correct' : '✗ Not quite'}
        </p>
        {xp > 0 && (
          <motion.span
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 15 }}
            className="flex items-baseline gap-2 font-mono"
          >
            <span className="text-accent font-semibold">+{xp} XP</span>
            {hintCost > 0 && <span className="text-warning text-sm">−{hintCost} XP for hints</span>}
          </motion.span>
        )}
      </div>

      {result.format === 'command' && <CommandFeedback question={question} result={result} />}

      <p className="mt-3 leading-relaxed">{question.explanation}</p>

      <div className="mt-5 flex items-center justify-between gap-4">
        <a
          href={question.docs}
          target="_blank"
          rel="noreferrer"
          className="text-accent text-sm underline-offset-4 hover:underline"
        >
          Read the docs ↗
        </a>
        <Button autoFocus onClick={onContinue}>
          {isLast ? 'See results' : 'Continue'}{' '}
          <kbd className="font-mono text-xs opacity-70">↵</kbd>
        </Button>
      </div>
    </motion.section>
  )
}

/** For commands: the closest accepted answer, the token diff, and other accepted forms. */
function CommandFeedback({
  question,
  result,
}: {
  question: Question
  result: Extract<CheckResult, { format: 'command' }>
}) {
  if (question.format !== 'command') return null
  const { match } = result
  const others = question.data.answers.filter((a) => a !== match.closest)

  return (
    <div className="mt-3 space-y-3">
      {!result.correct && (
        <>
          <div>
            <p className="text-muted text-xs font-semibold tracking-widest uppercase">Expected</p>
            <code className="bg-terminal mt-1 block overflow-x-auto rounded-lg px-3 py-2 font-mono text-sm text-emerald-300">
              {match.closest}
            </code>
          </div>
          {match.parseError && <p className="text-danger text-sm">{match.parseError}.</p>}
          {match.orderMismatch && (
            <p className="text-sm">
              You had all the right pieces, but an argument is in the wrong place.
            </p>
          )}
          {(match.missing.length > 0 || match.extra.length > 0) && (
            <div className="flex flex-wrap gap-2 text-sm">
              {match.missing.map((t, i) => (
                <TokenChip key={`m${i}`} tone="missing" token={t} />
              ))}
              {match.extra.map((t, i) => (
                <TokenChip key={`e${i}`} tone="extra" token={t} />
              ))}
            </div>
          )}
        </>
      )}
      {others.length > 0 && (
        <details className="text-sm">
          <summary className="text-muted cursor-pointer">Also accepted ({others.length})</summary>
          <ul className="mt-2 space-y-1">
            {others.map((a) => (
              <li key={a}>
                <code className="font-mono text-xs">{a}</code>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

function TokenChip({ token, tone }: { token: string; tone: 'missing' | 'extra' }) {
  return (
    <span
      className={`rounded-md border px-2 py-0.5 font-mono ${
        tone === 'missing'
          ? 'border-success/60 text-success'
          : 'border-danger/60 text-danger line-through'
      }`}
    >
      <span className="sr-only">{tone === 'missing' ? 'Missing: ' : 'Not expected: '}</span>
      {tone === 'missing' ? '+ ' : '− '}
      {token}
    </span>
  )
}
