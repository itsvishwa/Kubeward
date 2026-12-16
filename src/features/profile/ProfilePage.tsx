/**
 * Profile: settings now; rank, badges, streak and progress export/import arrive in M4.
 */
import { useSettings } from '@/store/settingsStore'
import { Panel } from '@/ui/Panel'

export function ProfilePage() {
  const { theme, toggleTheme, soundEnabled, setSoundEnabled, musicEnabled, setMusicEnabled } =
    useSettings()

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
      <p className="text-muted mt-2">Rank, badges and streaks will appear here.</p>

      <Panel as="section" aria-labelledby="settings-heading" className="mt-8">
        <h2 id="settings-heading" className="text-lg font-semibold">
          Settings
        </h2>
        <div className="divide-line mt-4 divide-y">
          <Toggle
            label="Light theme"
            description="Dark is the default."
            checked={theme === 'light'}
            onChange={toggleTheme}
          />
          <Toggle
            label="Sound effects"
            description="Short sounds for correct answers, mistakes and level-ups."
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
      </Panel>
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
