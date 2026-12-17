/**
 * Profile: rank, streak and lifetime stats, the badge cabinet, settings, and
 * progress data tools (export to a JSON file, import one, or reset).
 */
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { toDay } from '@/engine/dates'
import { BADGES } from '@/engine/badges'
import { displayedStreak } from '@/engine/streak'
import { formatClock } from '@/lib/useActiveTimer'
import { useAccount } from '@/store/accountStore'
import { useProgress } from '@/store/progressStore'
import { NovaAvatar } from '@/features/nova/Nova'
import { useSettings } from '@/store/settingsStore'
import { Button } from '@/ui/Button'
import { BadgeMedal } from '@/ui/BadgeMedal'
import { Panel } from '@/ui/Panel'
import { RankBadge } from '@/ui/RankBadge'

export function ProfilePage() {
  const save = useProgress((s) => s.save)
  const { stats, streak, badges } = save
  const earned = BADGES.filter((b) => badges[b.id]).length
  const accuracy = stats.answered === 0 ? 0 : stats.correct / stats.answered
  const signedIn = useAccount((s) => s.status === 'signed-in')

  return (
    <div className="grid grid-cols-[1fr_380px] gap-6">
      <div className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
            <p className="text-muted mt-2">
              {signedIn
                ? 'Your progress is saved to your account.'
                : 'Your progress is saved in this browser. Sign in to keep it in your account.'}
            </p>
          </div>
        </div>

        <Panel as="section" aria-label="Summary" className="flex items-stretch gap-4">
          <RankBadge xp={save.xp} />
          <dl className="grid flex-1 grid-cols-4 gap-3">
            <Stat
              label="Streak"
              value={`${displayedStreak(streak, toDay())}d`}
              detail={`best ${streak.best}d`}
            />
            <Stat label="Answered" value={String(stats.answered)} />
            <Stat label="Accuracy" value={`${Math.round(accuracy * 100)}%`} />
            <Stat
              label="Time played"
              value={formatHours(stats.secondsPlayed)}
              detail={`best combo ×${stats.bestCombo}`}
            />
          </dl>
        </Panel>

        <Panel as="section" aria-labelledby="badges-heading">
          <h2 id="badges-heading" className="text-sm font-semibold tracking-widest uppercase">
            Badges{' '}
            <span className="text-muted font-mono font-normal">
              ({earned} / {BADGES.length} earned)
            </span>
          </h2>
          <ul className="bg-bg/40 border-line mt-4 grid grid-cols-4 gap-x-3 gap-y-5 rounded-xl border p-5">
            {BADGES.map((b) => {
              const day = badges[b.id]
              return (
                <li
                  key={b.id}
                  // Focusable so keyboard players can read the tooltip too.
                  tabIndex={0}
                  className="group relative flex flex-col items-center rounded-xl p-1 text-center"
                >
                  <BadgeMedal
                    id={b.id}
                    earned={Boolean(day)}
                    size={84}
                    className="transition group-hover:scale-110 group-focus-visible:scale-110"
                  />
                  <p className={`mt-2 text-sm font-semibold ${day ? '' : 'text-muted'}`}>
                    {b.name}
                  </p>
                  <span className="sr-only">
                    {b.description} {day ? `Earned ${day}.` : 'Not earned yet.'}
                  </span>
                  {/* Hover / focus tooltip: how to earn it, and when it was earned. */}
                  <span
                    aria-hidden="true"
                    className="border-line bg-surface-2 pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 w-48 -translate-x-1/2 rounded-lg border px-3 py-2 text-xs opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <span className="block font-semibold">{b.name}</span>
                    <span className="text-muted block">{b.description}</span>
                    {day && <span className="text-accent mt-1 block font-mono">earned {day}</span>}
                  </span>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>

      <div className="space-y-6">
        <SettingsPanel />
        <DataPanel />
      </div>
    </div>
  )
}

/** 3725 seconds → "1h 2m"; under an hour → "m:ss". */
function formatHours(seconds: number): string {
  if (seconds < 3600) return formatClock(seconds)
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return `${h}h ${m}m`
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="bg-surface-2/60 rounded-xl p-3">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="mt-1 font-mono text-xl font-semibold">{value}</dd>
      {detail && <dd className="text-muted text-xs">{detail}</dd>}
    </div>
  )
}

function SettingsPanel() {
  const { soundEnabled, setSoundEnabled, musicEnabled, setMusicEnabled, setSeenWelcome } =
    useSettings()
  const navigate = useNavigate()

  return (
    <Panel as="section" aria-labelledby="settings-heading">
      <h2 id="settings-heading" className="text-lg font-semibold">
        Settings
      </h2>
      <div className="divide-line mt-2 divide-y">
        <Toggle
          label="Sound effects"
          description="Short sounds for answers, hits and rank-ups."
          checked={soundEnabled}
          onChange={setSoundEnabled}
        />
        <Toggle
          label="Music"
          description="Ambient background music."
          checked={musicEnabled}
          onChange={setMusicEnabled}
        />
      </div>
      <div className="border-line mt-2 flex items-center justify-between gap-4 border-t pt-4">
        <div className="flex items-center gap-3">
          <NovaAvatar size={52} />
          <div>
            <p className="font-medium whitespace-nowrap">Welcome guide</p>
            <p className="text-muted text-sm">Hear Nova tell the story again.</p>
          </div>
        </div>
        <Button
          variant="ghost"
          aria-label="Replay the welcome guide"
          className="shrink-0 whitespace-nowrap"
          onClick={() => {
            // The map shows the guide whenever it hasn't been seen.
            setSeenWelcome(false)
            void navigate('/')
          }}
        >
          Replay
        </Button>
      </div>
    </Panel>
  )
}

type DataStatus =
  | { kind: 'idle' }
  | { kind: 'confirm-reset' }
  | { kind: 'confirm-import'; data: unknown; fileName: string }
  | { kind: 'message'; text: string; error?: boolean }

/** Export, import and reset. Destructive actions ask for confirmation inline. */
function DataPanel() {
  const save = useProgress((s) => s.save)
  const importSave = useProgress((s) => s.importSave)
  const signedIn = useAccount((s) => s.status === 'signed-in')
  const resetEverywhere = useAccount((s) => s.resetEverywhere)
  const fileInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<DataStatus>({ kind: 'idle' })

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kubeward-progress-${toDay()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setStatus({ kind: 'message', text: 'Progress exported.' })
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const data: unknown = JSON.parse(await file.text())
      setStatus({ kind: 'confirm-import', data, fileName: file.name })
    } catch {
      setStatus({ kind: 'message', text: 'That file is not valid JSON.', error: true })
    }
    // Clear the input so choosing the same file again still triggers onChange.
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <Panel as="section" aria-labelledby="data-heading">
      <h2 id="data-heading" className="text-lg font-semibold">
        Your data
      </h2>
      <p className="text-muted mt-1 text-sm">
        {signedIn
          ? 'Keep a copy of your progress as a file, or add one from a file.'
          : 'Move progress to another browser by exporting it here and importing it there.'}
      </p>

      <div className="mt-4 grid gap-2">
        <Button variant="ghost" onClick={exportProgress}>
          Export progress
        </Button>
        <Button variant="ghost" onClick={() => fileInput.current?.click()}>
          Import progress…
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <Button
          variant="ghost"
          className="hover:border-danger hover:text-danger"
          onClick={() => setStatus({ kind: 'confirm-reset' })}
        >
          Reset progress…
        </Button>
      </div>

      <div aria-live="polite">
        {status.kind === 'confirm-reset' && (
          <Confirm
            text={`Delete all XP, stars, badges and review history${signedIn ? ', in this browser and in your account' : ''}? This cannot be undone. Export first if you might want it back.`}
            action="Delete everything"
            onConfirm={() => {
              resetEverywhere().then(
                () => setStatus({ kind: 'message', text: 'Progress reset.' }),
                (e: unknown) =>
                  setStatus({ kind: 'message', text: (e as Error).message, error: true }),
              )
            }}
            onCancel={() => setStatus({ kind: 'idle' })}
          />
        )}
        {status.kind === 'confirm-import' && (
          <Confirm
            text={
              signedIn
                ? `Add the progress in ${status.fileName} to your account? It is merged with what you have, keeping the best of both.`
                : `Replace your current progress with ${status.fileName}?`
            }
            action={signedIn ? 'Add progress' : 'Replace progress'}
            onConfirm={() =>
              setStatus(
                importSave(status.data)
                  ? { kind: 'message', text: 'Progress imported.' }
                  : {
                      kind: 'message',
                      text: "That file isn't a Kubeward progress export.",
                      error: true,
                    },
              )
            }
            onCancel={() => setStatus({ kind: 'idle' })}
          />
        )}
        {status.kind === 'message' && (
          <p className={`mt-4 text-sm ${status.error ? 'text-danger' : 'text-success'}`}>
            {status.text}
          </p>
        )}
      </div>
    </Panel>
  )
}

function Confirm({
  text,
  action,
  onConfirm,
  onCancel,
}: {
  text: string
  action: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div
      role="alertdialog"
      aria-label={action}
      className="border-danger/50 bg-danger/5 mt-4 rounded-xl border p-4"
    >
      <p className="text-sm">{text}</p>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} autoFocus>
          Cancel
        </Button>
        <Button className="!bg-danger" onClick={onConfirm}>
          {action}
        </Button>
      </div>
    </div>
  )
}

interface ToggleProps {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}

/** Accessible on/off switch: a real checkbox with role="switch", styled as a slider. */
function Toggle({ label, description, checked, onChange }: ToggleProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
      <span>
        <span className="block font-medium">{label}</span>
        <span className="text-muted block text-sm">{description}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="bg-surface-2 border-line peer-checked:bg-accent peer-focus-visible:outline-accent after:bg-muted relative h-6 w-11 shrink-0 rounded-full border transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:absolute after:top-0.5 after:left-0.5 after:h-4.5 after:w-4.5 after:rounded-full after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-white"
      />
    </label>
  )
}
