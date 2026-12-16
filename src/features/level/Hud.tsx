/**
 * Heads-up display above the question: where you are, progress, XP and combo.
 * In a boss fight it also shows hearts, the boss's HP and the countdown.
 */
import { AnimatePresence, motion } from 'motion/react'
import type { Region } from '@/content/regions'
import { formatClock } from '@/lib/useActiveTimer'
import { correctCount, type LevelState } from './levelReducer'
import { BOSS_HEARTS } from './levels'

interface HudProps {
  region: Region
  state: LevelState
  /** Boss only: seconds left on the clock. */
  secondsLeft: number | undefined
}

export function Hud({ region, state, secondsLeft }: HudProps) {
  const { level, records, index, xp, combo, hearts } = state
  const total = level.questions.length

  return (
    <div className="border-line bg-surface/70 rounded-2xl border px-5 py-4 backdrop-blur-md">
      <div className="flex items-center gap-6">
        <div className="min-w-0">
          <p className="text-muted truncate text-xs">{region.name}</p>
          <p
            className="truncate font-semibold"
            style={{ color: level.boss ? region.color : undefined }}
          >
            {level.title}
          </p>
        </div>

        {/* One dot per question: green right, red wrong, outlined current. */}
        <ol
          aria-label={`Question ${index + 1} of ${total}`}
          className="flex flex-1 justify-center gap-1.5"
        >
          {level.questions.map((q, i) => {
            const record = records[i]
            const tone = record
              ? record.correct
                ? 'bg-success'
                : 'bg-danger'
              : i === index
                ? 'border-accent border-2'
                : 'bg-surface-2'
            return (
              <li key={q.id} aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${tone}`} />
            )
          })}
        </ol>

        <div className="flex items-center gap-5 font-mono text-sm">
          {hearts !== undefined && (
            <span
              aria-label={`${hearts} of ${BOSS_HEARTS} hearts left`}
              className="tracking-widest"
            >
              {Array.from({ length: BOSS_HEARTS }, (_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={i < hearts ? 'text-danger' : 'text-line'}
                >
                  ♥
                </span>
              ))}
            </span>
          )}
          {secondsLeft !== undefined && (
            <span
              aria-label="Time left"
              className={secondsLeft <= 30 ? 'text-danger animate-pulse' : 'text-text'}
            >
              ⏱ {formatClock(secondsLeft)}
            </span>
          )}
          <AnimatePresence>
            {combo >= 2 && (
              <motion.span
                key="combo"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="text-warning"
              >
                ×{combo} combo
              </motion.span>
            )}
          </AnimatePresence>
          <span className="text-accent">{xp} XP</span>
        </div>
      </div>

      {level.boss && (
        <BossHealth
          name={level.title}
          color={region.color}
          remaining={total - correctCount(state)}
          total={total}
        />
      )}
    </div>
  )
}

/** The boss's health bar: every correct answer is a hit. */
function BossHealth({
  name,
  color,
  remaining,
  total,
}: {
  name: string
  color: string
  remaining: number
  total: number
}) {
  return (
    <div className="mt-3">
      <div className="text-muted flex justify-between text-xs">
        <span>{name}</span>
        <span className="font-mono">
          {remaining}/{total} HP
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${name} health`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={remaining}
        className="bg-surface-2 mt-1 h-2 overflow-hidden rounded-full"
      >
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          animate={{ width: `${(remaining / total) * 100}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        />
      </div>
    </div>
  )
}
