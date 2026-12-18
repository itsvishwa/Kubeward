/**
 * SessionRunner: plays any session (campaign level, practice set or review
 * queue) from the first question to the results screen.
 *
 * When the session ends it is recorded exactly once in the progress store,
 * and the rewards (XP, badges, rank-up, unlocks) are passed to the results.
 * Callers remount the runner (via `key`) to retry.
 *
 * Keyboard: Enter submits / continues, H shows a hint, Esc pauses.
 */
import { AnimatePresence, motion } from 'motion/react'
import { topicName } from '@/content/topics'
import { useEffect, useReducer, useRef, useState } from 'react'
import { sfx } from '@/lib/audio'
import { useNavigate } from 'react-router'
import { useActiveTimer } from '@/lib/useActiveTimer'
import { useProgress } from '@/store/progressStore'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { QuestionView } from '../questions/QuestionView'
import { FORMAT_LABELS, isTypingTarget } from '../questions/types'
import { FeedbackPanel } from './FeedbackPanel'
import { Hud } from './Hud'
import { currentQuestion, initialLevelState, levelReducer, summarize } from './levelReducer'
import type { SessionDef } from './levels'
import { ResultScreen } from './ResultScreen'

export interface SessionRunnerProps {
  session: SessionDef
  onRetry: () => void
  /** Where "back" and "quit" go, e.g. `/` for the map or `/practice`. */
  exitTo: string
  exitLabel: string
}

export function SessionRunner({ session, onRetry, exitTo, exitLabel }: SessionRunnerProps) {
  const navigate = useNavigate()
  const finishSession = useProgress((s) => s.finishSession)
  const [state, dispatch] = useReducer(levelReducer, session, initialLevelState)
  const [paused, setPaused] = useState(false)
  // Identifies this run so the results screen only shows its own rewards.
  const [sessionId] = useState(() => crypto.randomUUID())
  const rewards = useProgress((s) =>
    s.lastRewards?.sessionId === sessionId ? s.lastRewards.rewards : undefined,
  )
  const recorded = useRef(false)

  // The clock runs only while answering and not paused.
  const elapsedSeconds = useActiveTimer(state.phase === 'answering' && !paused) / 1000
  const secondsLeft =
    session.timeLimitSeconds !== undefined ? session.timeLimitSeconds - elapsedSeconds : undefined

  useEffect(() => {
    if (secondsLeft !== undefined && secondsLeft <= 0) dispatch({ type: 'timeout' })
  }, [secondsLeft])

  // Sound for each answer, and for the end of the session.
  const sounded = useRef(0)
  useEffect(() => {
    if (state.records.length === sounded.current) return
    sounded.current = state.records.length
    const last = state.records.at(-1)!
    if (session.boss) {
      if (last.correct) sfx.bossHit()
      else sfx.heartLost()
    } else if (last.correct) sfx.correct()
    else sfx.wrong()
  }, [state.records, session.boss])
  useEffect(() => {
    if (state.phase !== 'finished' || state.records.length === 0) return
    const won =
      state.outcome === 'cleared' ||
      state.outcome === 'victory' ||
      (session.kind !== 'campaign' && state.outcome !== 'timeout')
    // Let the last answer's sound finish first.
    const timer = window.setTimeout(() => (won ? sfx.levelUp() : sfx.fail()), 350)
    return () => window.clearTimeout(timer)
  }, [state.phase, state.outcome, state.records.length, session.kind])

  // Record the finished session once (the ref guards against double effects).
  useEffect(() => {
    if (state.phase !== 'finished' || recorded.current) return
    recorded.current = true
    // Sessions abandoned before any answer (e.g. instant timeout) aren't worth saving.
    if (state.records.length === 0) return
    finishSession(summarize(state, elapsedSeconds), sessionId)
  }, [state, elapsedSeconds, finishSession, sessionId])

  // Global shortcuts: Esc toggles pause, H reveals a hint (not while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (state.phase === 'finished') return
      if (e.key === 'Escape') {
        e.preventDefault()
        setPaused((p) => !p)
      } else if (
        (e.key === 'h' || e.key === 'H') &&
        !paused &&
        !isTypingTarget(e.target) &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        dispatch({ type: 'hint' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state.phase, paused])

  if (state.phase === 'finished') {
    return (
      <ResultScreen
        summary={summarize(state, elapsedSeconds)}
        state={state}
        rewards={rewards}
        onRetry={onRetry}
        exitTo={exitTo}
        exitLabel={exitLabel}
      />
    )
  }

  const question = currentQuestion(state)
  const hints = question.hints ?? []
  const isLast = state.index + 1 >= session.questions.length

  return (
    <div className="mx-auto max-w-4xl">
      <Hud state={state} secondsLeft={secondsLeft} />

      <AnimatePresence mode="wait">
        <motion.div
          key={`${state.index}-${question.id}`}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.2 }}
        >
          <Panel as="section" aria-labelledby="prompt" className="mt-6 p-7">
            <div className="flex items-center justify-between gap-4">
              <p className="text-accent font-mono text-xs tracking-widest uppercase">
                {FORMAT_LABELS[question.format]}
              </p>
              <p className="text-muted font-mono text-xs">
                {topicName(question.topic)} · {'◆'.repeat(question.difficulty)}
                <span className="sr-only">difficulty {question.difficulty} of 3</span>
              </p>
            </div>
            <h1 id="prompt" className="mt-3 text-xl leading-relaxed font-medium">
              {question.prompt}
            </h1>

            {state.hintsShown > 0 && (
              <ul className="mt-4 space-y-2" aria-label="Hints">
                {hints.slice(0, state.hintsShown).map((h, i) => (
                  <motion.li
                    key={h}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border-warning/40 bg-warning/5 text-warning rounded-lg border px-3 py-2 text-sm"
                  >
                    💡 Hint {i + 1}: {h}
                  </motion.li>
                ))}
              </ul>
            )}

            <div className="mt-6">
              <QuestionView
                question={question}
                result={state.lastResult}
                onSubmit={(answer) => dispatch({ type: 'submit', answer })}
              />
            </div>
          </Panel>

          {state.phase === 'answering' && hints.length > state.hintsShown && (
            <div className="mt-3 flex justify-end">
              <Button variant="ghost" onClick={() => dispatch({ type: 'hint' })}>
                💡 Hint{' '}
                <span className="text-muted text-xs">
                  {state.hintTokens > 0 ? `(${state.hintTokens} free left)` : '(−25% XP)'}
                </span>
                <kbd className="text-muted font-mono text-xs">H</kbd>
              </Button>
            </div>
          )}

          {state.phase === 'feedback' && state.lastResult && (
            <FeedbackPanel
              question={question}
              result={state.lastResult}
              xp={state.lastXp}
              hintCost={state.lastHintCost}
              isLast={isLast || state.hearts === 0}
              onContinue={() => dispatch({ type: 'next' })}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {paused && (
        <PauseMenu
          exitLabel={exitLabel}
          onResume={() => setPaused(false)}
          onRestart={onRetry}
          onQuit={() => navigate(exitTo)}
        />
      )}
    </div>
  )
}

/** Modal pause menu. The clock is stopped while it is open. Quitting saves nothing. */
function PauseMenu({
  exitLabel,
  onResume,
  onRestart,
  onQuit,
}: {
  exitLabel: string
  onResume: () => void
  onRestart: () => void
  onQuit: () => void
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="bg-bg/70 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
    >
      <Panel className="w-80 text-center">
        <h2 id="pause-title" className="text-xl font-semibold">
          Paused
        </h2>
        <p className="text-muted mt-1 text-sm">The clock is stopped.</p>
        <div className="mt-6 grid gap-2">
          <Button autoFocus onClick={onResume}>
            Resume <kbd className="font-mono text-xs opacity-70">Esc</kbd>
          </Button>
          <Button variant="ghost" onClick={onRestart}>
            Restart
          </Button>
          <Button variant="ghost" onClick={onQuit}>
            Quit to {exitLabel.toLowerCase()}
          </Button>
        </div>
        <p className="text-muted mt-4 text-xs">Quitting doesn't save this session.</p>
      </Panel>
    </div>
  )
}
