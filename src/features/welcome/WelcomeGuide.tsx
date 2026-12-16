/**
 * WelcomeGuide: the story intro shown on a player's first visit.
 *
 * Nova, the player's first mate, explains the story and the rules in six short
 * steps of simple English (the full story is in docs/STORY.md). Each step has
 * a picture made from the game's own art.
 *
 * It is a native <dialog> opened with showModal(), so the browser keeps focus
 * inside it and Esc closes it. The arrow keys move between steps. Closing it
 * at any step counts as seen; Profile → "Replay the welcome guide" opens it again.
 */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { REGIONS } from '@/content/regions'
import seaChart from '@/assets/map/sea-chart.webp'
import { islandImage } from '@/features/map/islandArt'
import { BadgeMedal } from '@/ui/BadgeMedal'
import { Button } from '@/ui/Button'
import { RepeatIcon, SkullIcon } from '@/ui/icons'
import { RankEmblem } from '@/ui/RankBadge'

interface Step {
  title: string
  /** What Nova says, in simple English. */
  lines: string[]
  art: ReactNode
}

/** A region's island painting, or a soft dot if the art is missing. */
function Island({ id, size }: { id: (typeof REGIONS)[number]['id']; size: number }) {
  const src = islandImage(id)
  return src ? (
    <img src={src} alt="" width={size} height={size} className="object-contain" />
  ) : (
    <span className="bg-surface-2 rounded-full" style={{ width: size, height: size }} />
  )
}

const STEPS: Step[] = [
  {
    title: 'Welcome, Warden!',
    lines: [
      "I'm Nova, your first mate. Our cluster, Kubeward, is in big trouble.",
      'Things are breaking everywhere, and we need a new Warden to save it. That is you.',
    ],
    art: (
      <img
        src={seaChart}
        alt=""
        className="h-64 w-auto max-w-full object-contain drop-shadow-2xl"
      />
    ),
  },
  {
    title: 'Five regions have fallen',
    lines: [
      'Five monsters have taken over the five regions of our cluster.',
      "Each region is one part of the CKA exam. You free them one by one, along the sea route. Beat a region's boss, and the next region opens.",
    ],
    art: (
      <div className="grid grid-cols-5 items-end gap-1">
        {REGIONS.map((r) => (
          <div key={r.id} className="flex flex-col items-center gap-2 text-center">
            <Island id={r.id} size={110} />
            <span className="text-xs leading-tight font-semibold" style={{ color: r.color }}>
              {r.name}
            </span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'Attack in three stages',
    lines: [
      'To take a region back, you answer quizzes. Every right answer is a hit on the monster.',
      'First you Scout, then you Raid, then you fight the Boss. Score 70% to open the next stage.',
    ],
    art: (
      <ol className="flex items-center gap-3">
        {['Scout', 'Raid', 'Boss'].map((name, i) => (
          <li key={name} className="flex items-center gap-3">
            {i > 0 && (
              <span aria-hidden="true" className="border-accent w-8 border-t-2 border-dashed" />
            )}
            <span
              className={`flex h-28 w-28 flex-col items-center justify-center rounded-2xl border-2 ${
                i === 2 ? 'border-danger text-danger' : 'border-line'
              }`}
            >
              {i === 2 ? (
                <SkullIcon className="size-10" />
              ) : (
                <span className="font-mono text-3xl font-bold">0{i + 1}</span>
              )}
              <span className="mt-1 text-sm font-semibold">{name}</span>
            </span>
          </li>
        ))}
      </ol>
    ),
  },
  {
    title: 'Grow stronger',
    lines: [
      'Every win gives you XP. Earn XP to rank up, from a tiny Pod to a Cluster Warden.',
      'You also collect badges for great moments, like beating a boss without hints.',
    ],
    art: (
      <div className="flex items-center gap-6">
        <RankEmblem className="size-28" />
        <BadgeMedal id="first-boss" earned size={120} />
        <BadgeMedal id="three-stars" earned size={120} />
      </div>
    ),
  },
  {
    title: 'Never forget',
    lines: [
      'Missed a question? No problem. Review brings it back just before you forget it.',
      'A few minutes of review every day keeps your memory sharp for the exam.',
    ],
    art: (
      <span className="border-danger/60 grid size-36 place-items-center rounded-full border-2 shadow-[0_0_40px_-10px_var(--danger)]">
        <RepeatIcon className="text-danger size-16" />
      </span>
    ),
  },
  {
    title: 'The final battle',
    lines: [
      'Free all five regions, and you are ready for the final battle: the real CKA exam.',
      'Ready, Warden? Pick a region on the map and start your first attack!',
    ],
    // The Cluster Warden medal: the trophy waiting at the end of the story.
    art: <BadgeMedal id="all-bosses" earned size={220} />,
  },
]

/** Nova's portrait: a small friendly drone with glowing eyes (decorative). */
function NovaPortrait() {
  return (
    <svg viewBox="0 0 64 64" className="size-14 shrink-0" aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="var(--surface-2)"
        stroke="var(--accent)"
        strokeWidth="2"
      />
      <path d="M32 6v8" stroke="var(--accent-2)" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="6" r="3" fill="var(--accent-2)" />
      <rect
        x="14"
        y="18"
        width="36"
        height="28"
        rx="12"
        fill="var(--bg-raised)"
        stroke="var(--line)"
        strokeWidth="2"
      />
      <circle cx="25" cy="32" r="4" fill="var(--accent)" />
      <circle cx="39" cy="32" r="4" fill="var(--accent)" />
      <path
        d="M26 41q6 4 12 0"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function WelcomeGuide({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(0)
  const reduce = useReducedMotion()
  const current = STEPS[step]!
  const last = step === STEPS.length - 1

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    // showModal() focuses the first button (Skip); start on Next instead, so
    // pressing Enter moves the story on rather than skipping it.
    dialog?.querySelector<HTMLButtonElement>('[data-primary]')?.focus()
  }, [])

  const go = (to: number) => setStep(Math.max(0, Math.min(STEPS.length - 1, to)))

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="welcome-title"
      // Esc and "Skip" both end up here, through the dialog's close event.
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(step + 1)
        if (e.key === 'ArrowLeft') go(step - 1)
      }}
      className="hud-frame border-line bg-bg-raised text-text m-auto w-[min(56rem,92vw)] overflow-visible rounded-3xl border p-0 shadow-2xl backdrop:bg-[#04060f]/80 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col">
        <div className="sea-glow relative grid h-72 place-items-center overflow-hidden rounded-t-3xl px-8 pt-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="grid h-full w-full place-items-center"
            >
              {current.art}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="p-8">
          <div className="flex items-start gap-4">
            <NovaPortrait />
            <div className="min-w-0">
              <p className="text-accent text-xs font-bold tracking-[0.25em] uppercase">
                Nova · First mate
              </p>
              <h2 id="welcome-title" className="mt-1 text-3xl font-bold tracking-tight">
                {current.title}
              </h2>
              <div aria-live="polite" className="mt-3 space-y-2 text-lg leading-relaxed">
                {current.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between gap-4">
            <form method="dialog">
              <Button type="submit" variant="ghost">
                Skip
              </Button>
            </form>

            <ol className="flex gap-2" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
              {STEPS.map((s, i) => (
                <li
                  key={s.title}
                  aria-hidden="true"
                  className={`h-2 rounded-full transition-all ${i === step ? 'bg-accent w-6' : 'bg-line w-2'}`}
                />
              ))}
            </ol>

            <div className="flex gap-2">
              {step > 0 && (
                <Button variant="ghost" onClick={() => go(step - 1)}>
                  Back
                </Button>
              )}
              {last ? (
                <form method="dialog">
                  <Button type="submit" data-primary autoFocus>
                    Set sail
                  </Button>
                </form>
              ) : (
                <Button onClick={() => go(step + 1)} data-primary autoFocus>
                  Next
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
