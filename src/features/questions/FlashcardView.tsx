/**
 * Flashcard: recall the answer, flip the card, then rate how well you knew it.
 * The rating is the answer (Again counts as not recalled). Keys: Space/Enter
 * flips, 1–4 rate.
 */
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { FlashcardQuestion } from '@/content/schema'
import type { Rating } from '@/engine/leitner'
import { Button } from '@/ui/Button'
import { isTypingTarget, type QuestionViewProps } from './types'

const RATINGS: { rating: Rating; label: string; hint: string; tone: string }[] = [
  { rating: 'again', label: 'Again', hint: "Didn't know it", tone: 'hover:border-danger' },
  { rating: 'hard', label: 'Hard', hint: 'Knew it, slowly', tone: 'hover:border-warning' },
  { rating: 'good', label: 'Good', hint: 'Knew it', tone: 'hover:border-accent' },
  { rating: 'easy', label: 'Easy', hint: 'Instantly', tone: 'hover:border-success' },
]

export function FlashcardView({
  question,
  result,
  onSubmit,
}: QuestionViewProps<FlashcardQuestion>) {
  const [flipped, setFlipped] = useState(false)
  const locked = result !== undefined

  const rate = (rating: Rating) => !locked && flipped && onSubmit({ format: 'flashcard', rating })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked || !flipped || isTypingTarget(e.target)) return
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= RATINGS.length) {
        e.preventDefault()
        rate(RATINGS[n - 1]!.rating)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div>
      <div className="border-line bg-surface-2/60 relative min-h-36 rounded-2xl border p-6 text-center">
        {flipped ? (
          <motion.p
            initial={{ opacity: 0, rotateX: -60 }}
            animate={{ opacity: 1, rotateX: 0 }}
            transition={{ duration: 0.3 }}
            className="text-accent font-mono text-xl"
          >
            {question.data.back}
          </motion.p>
        ) : (
          <p className="text-muted">Say the answer in your head, then flip the card.</p>
        )}
      </div>

      {!flipped && (
        <div className="mt-6 flex justify-center">
          <Button autoFocus onClick={() => setFlipped(true)}>
            Show answer <kbd className="font-mono text-xs opacity-70">Space</kbd>
          </Button>
        </div>
      )}

      {flipped && !locked && (
        <div className="mt-6">
          <p className="text-muted mb-3 text-center text-sm">How well did you know it?</p>
          <div className="grid grid-cols-4 gap-3">
            {RATINGS.map((r, i) => (
              <button
                key={r.rating}
                type="button"
                autoFocus={r.rating === 'good'}
                onClick={() => rate(r.rating)}
                className={`border-line hover:bg-surface-2 rounded-xl border px-3 py-3 transition ${r.tone}`}
              >
                <span className="block font-semibold">
                  <kbd className="text-muted mr-1.5 font-mono text-xs">{i + 1}</kbd>
                  {r.label}
                </span>
                <span className="text-muted block text-xs">{r.hint}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
