/**
 * LevelPage: plays one level (route `/play/:domain/:level`).
 *
 * The page validates the route and builds the level; LevelRunner does the
 * playing. Retry remounts LevelRunner with a freshly shuffled level, which
 * resets every piece of state, timers included.
 *
 * Keyboard: Enter submits / continues, H shows a hint, Esc pauses.
 * Progress is not saved yet; that arrives with M4.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useReducer, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getRegion, REGIONS, type DomainId, type Region } from '@/content/regions'
import { useActiveTimer } from '@/lib/useActiveTimer'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { NotFound } from '@/app/NotFound'
import { QuestionView } from '../questions/QuestionView'
import { FORMAT_LABELS, isTypingTarget } from '../questions/types'
import { FeedbackPanel } from './FeedbackPanel'
import { Hud } from './Hud'
import { currentQuestion, initialLevelState, levelReducer } from './levelReducer'
import { buildLevel, parseLevelNumber, type LevelDef, type LevelNumber } from './levels'
import { ResultScreen } from './ResultScreen'

function isDomainId(value: string | undefined): value is DomainId {
  return REGIONS.some((r) => r.id === value)
}

export function LevelPage() {
  const params = useParams()
  const levelNumber = parseLevelNumber(params.level)
  const [attempt, setAttempt] = useState(0)

  if (!isDomainId(params.domain) || !levelNumber) return <NotFound />
  const domain = params.domain

  return (
    <LevelAttempt
      // A new key per attempt (and per level) rebuilds everything from scratch.
      key={`${domain}-${levelNumber}-${attempt}`}
      domain={domain}
      levelNumber={levelNumber}
      onRetry={() => setAttempt((a) => a + 1)}
    />
  )
}

/** Builds one shuffled instance of the level, once per mount. */
function LevelAttempt({
  domain,
  levelNumber,
  onRetry,
}: {
  domain: DomainId
  levelNumber: LevelNumber
  onRetry: () => void
}) {
  const [level] = useState(() => buildLevel(domain, levelNumber))
  const region = getRegion(domain)

  if (!level) {
    return (
      <Panel className="mx-auto max-w-lg text-center">
        <p>{region.name} has no questions yet.</p>
        <Link to="/" className="text-accent mt-4 inline-block hover:underline">
          Back to the map
        </Link>
      </Panel>
    )
  }
  return <LevelRunner region={region} level={level} onRetry={onRetry} />
}

function LevelRunner({
  region,
  level,
  onRetry,
}: {
  region: Region
  level: LevelDef
  onRetry: () => void
}) {
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(levelReducer, level, initialLevelState)
  const [paused, setPaused] = useState(false)

  // The clock runs only while answering and not paused.
  const elapsedMs = useActiveTimer(state.phase === 'answering' && !paused)
  const elapsedSeconds = elapsedMs / 1000
  const secondsLeft =
    level.timeLimitSeconds !== undefined ? level.timeLimitSeconds - elapsedSeconds : undefined

  useEffect(() => {
    if (secondsLeft !== undefined && secondsLeft <= 0) dispatch({ type: 'timeout' })
  }, [secondsLeft])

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
        region={region}
        state={state}
        elapsedSeconds={elapsedSeconds}
        onRetry={onRetry}
      />
    )
  }

  const question = currentQuestion(state)
  const hints = question.hints ?? []
  const isLast = state.index + 1 >= level.questions.length

  return (
    <div className="mx-auto max-w-4xl">
      <Hud region={region} state={state} secondsLeft={secondsLeft} />

      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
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
                {question.topic} · {'◆'.repeat(question.difficulty)}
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
              isLast={isLast || state.hearts === 0}
              onContinue={() => dispatch({ type: 'next' })}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {paused && (
        <PauseMenu
          onResume={() => setPaused(false)}
          onRestart={onRetry}
          onQuit={() => navigate('/')}
        />
      )}
    </div>
  )
}

/** Modal pause menu. The level clock is stopped while it is open. */
function PauseMenu({
  onResume,
  onRestart,
  onQuit,
}: {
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
            Restart level
          </Button>
          <Button variant="ghost" onClick={onQuit}>
            Quit to map
          </Button>
        </div>
      </Panel>
    </div>
  )
}
