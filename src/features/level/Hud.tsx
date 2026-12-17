/**
 * Heads-up display above the question: where you are, progress, XP and combo.
 * In a boss fight it also shows hearts, the boss's portrait and HP, and the
 * countdown.
 */
import { AnimatePresence, motion } from 'motion/react'
import { monsterImage } from '@/features/map/islandArt'
import { formatClock } from '@/lib/useActiveTimer'
import { correctCount, type LevelState } from './levelReducer'
import { BOSS_HEARTS } from './levels'

interface HudProps {
  state: LevelState
  /** Boss only: seconds left on the clock. */
  secondsLeft: number | undefined
}

export function Hud({ state, secondsLeft }: HudProps) {
  const { level, records, index, xp, combo, hearts } = state
  const total = level.questions.length

  return (
    <div className="border-line bg-surface/70 rounded-2xl border px-5 py-4 backdrop-blur-md">
      <div className="flex items-center gap-6">
        <div className="min-w-0">
          <p className="text-muted truncate text-xs">{level.subtitle}</p>
          <p
            className="truncate font-semibold"
            style={{ color: level.boss ? level.color : undefined }}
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
          art={level.campaign ? monsterImage(level.campaign.domain) : undefined}
          color={level.color ?? 'var(--accent)'}
          remaining={total - correctCount(state)}
          total={total}
        />
      )}
    </div>
  )
}

/**
 * The boss's portrait and health bar: every correct answer is a hit, which
 * shakes the bar and makes the portrait flinch red.
 */
function BossHealth({
  name,
  art,
  color,
  remaining,
  total,
}: {
  name: string
  /** The boss monster's portrait, if it has art. */
  art: string | undefined
  color: string
  remaining: number
  total: number
}) {
  const hit = remaining < total
  return (
    // Re-keyed on every hit, so each hit replays the shake.
    <motion.div
      key={remaining}
      className="relative mt-3 flex items-center gap-3"
      // Not `initial={false}`: Motion passes that down and would skip the
      // children's entrance (the −1 HP pop and the flash).
      initial={{ x: 0 }}
      animate={hit ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: 0.4 }}
    >
      {art && (
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-end overflow-hidden rounded-xl border"
          style={{
            borderColor: color,
            background: `radial-gradient(closest-side at 50% 90%, ${color}, #070912)`,
          }}
        >
          <img
            src={art}
            alt=""
            className={`size-full object-contain ${hit ? 'monster-hit' : ''}`}
          />
        </span>
      )}
      <div className="relative flex-1">
        {hit && (
          <motion.span
            aria-hidden="true"
            className="text-danger absolute top-0 right-16 font-mono text-xs font-semibold"
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.9 }}
          >
            −1 HP
          </motion.span>
        )}
        <div className="text-muted flex justify-between text-xs">
          <span>Boss health</span>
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
        {hit && (
          // A brief white flash over the bar on impact.
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-2 rounded-full bg-white"
            initial={{ opacity: 0.8 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          />
        )}
      </div>
    </motion.div>
  )
}
