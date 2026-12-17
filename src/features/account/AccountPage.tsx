/**
 * Account: sign in or create an account (guests), or see the account, its
 * cloud-save status and sign out (signed-in players).
 *
 * Signing in is optional; see store/accountStore.ts for how progress is
 * merged and synced.
 */
import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ApiError } from '@/lib/api'
import { useAccount } from '@/store/accountStore'
import { Button } from '@/ui/Button'
import { CloudIcon, TrophyIcon, UserIcon } from '@/ui/icons'
import { Panel } from '@/ui/Panel'

export function AccountPage() {
  const status = useAccount((s) => s.status)

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
        <p className="text-muted mt-2">
          {status === 'signed-in'
            ? 'Your progress is saved to your account and follows you to any browser.'
            : 'Sign in to save your progress online and appear on the leaderboard. Signing in is optional: you can keep playing as a guest.'}
        </p>
      </div>
      {status === 'checking' && <p className="text-muted">Checking your account…</p>}
      {status === 'guest' && <SignInPanel />}
      {status === 'signed-in' && <SignedInPanel />}
    </div>
  )
}

type Mode = 'sign-in' | 'sign-up'

/** The sign-in / create-account form, with a switch between the two. */
function SignInPanel() {
  const [mode, setMode] = useState<Mode>('sign-in')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const signIn = useAccount((s) => s.signIn)
  const signUp = useAccount((s) => s.signUp)
  const ids = { user: useId(), pass: useId(), error: useId(), hint: useId() }
  const isSignUp = mode === 'sign-up'

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(undefined)
    try {
      await (isSignUp ? signUp : signIn)(username.trim(), password)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(undefined)
  }

  return (
    <Panel as="section" aria-label={isSignUp ? 'Create an account' : 'Sign in'}>
      <div
        role="tablist"
        aria-label="Sign in or create an account"
        className="grid grid-cols-2 gap-2"
      >
        {(['sign-in', 'sign-up'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => switchMode(m)}
            className={`game-plate h-11 rounded-xl text-sm font-bold tracking-wide uppercase ${
              mode === m ? 'game-plate-active' : 'text-muted hover:text-text'
            }`}
          >
            {m === 'sign-in' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>

      <form className="mt-6 space-y-4" onSubmit={(e) => void submit(e)} noValidate>
        <div>
          <label htmlFor={ids.user} className="text-sm font-semibold">
            Username
          </label>
          <input
            id={ids.user}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            minLength={3}
            maxLength={20}
            aria-describedby={isSignUp ? ids.hint : undefined}
            aria-invalid={error ? true : undefined}
            className="border-line bg-bg focus:border-accent mt-1.5 w-full rounded-xl border px-3.5 py-2.5 font-mono outline-none"
          />
          {isSignUp && (
            <p id={ids.hint} className="text-muted mt-1.5 text-xs">
              3 to 20 letters, numbers, _ or -. Other players see it on the leaderboard.
            </p>
          )}
        </div>
        <div>
          <label htmlFor={ids.pass} className="text-sm font-semibold">
            Password
          </label>
          <input
            id={ids.pass}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            required
            minLength={8}
            maxLength={128}
            aria-invalid={error ? true : undefined}
            className="border-line bg-bg focus:border-accent mt-1.5 w-full rounded-xl border px-3.5 py-2.5 outline-none"
          />
          {isSignUp && <p className="text-muted mt-1.5 text-xs">At least 8 characters.</p>}
        </div>

        <div aria-live="polite">
          {error && (
            <p id={ids.error} className="text-danger text-sm">
              {error}
            </p>
          )}
        </div>

        <Button type="submit" className="w-full py-2.5" disabled={busy || !username || !password}>
          {busy ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
        </Button>
        <p className="text-muted text-xs">
          Progress you have played in this browser is added to your account, keeping the best of
          both.
        </p>
      </form>
    </Panel>
  )
}

/** The signed-in player's account, cloud-save status and sign-out. */
function SignedInPanel() {
  const { account, sync, syncError, lastSyncedAt, syncNow, signOut } = useAccount()
  const [confirming, setConfirming] = useState(false)

  return (
    <Panel as="section" aria-label="Your account" className="space-y-5">
      <div className="flex items-center gap-4">
        <span className="bg-surface-2 text-accent grid h-14 w-14 place-items-center rounded-2xl text-2xl">
          <UserIcon />
        </span>
        <div>
          <p className="text-muted text-xs tracking-widest uppercase">Signed in as</p>
          <p className="font-mono text-xl font-semibold">{account?.username}</p>
        </div>
      </div>

      <div className="bg-surface-2/60 flex items-center gap-3 rounded-xl p-4" aria-live="polite">
        <CloudIcon className={sync === 'error' ? 'text-danger' : 'text-accent-2'} />
        <p className="flex-1 text-sm">
          {sync === 'syncing' && 'Saving to your account…'}
          {sync === 'synced' &&
            `Saved to your account${lastSyncedAt ? ` at ${lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}.`}
          {sync === 'error' && <span className="text-danger">{syncError}</span>}
          {sync === 'idle' && 'Progress saves to your account as you play.'}
        </p>
        <Button variant="ghost" onClick={() => void syncNow()} disabled={sync === 'syncing'}>
          Sync now
        </Button>
      </div>

      <Link
        to="/leaderboard"
        className="text-accent-2 inline-flex items-center gap-2 text-sm font-semibold hover:underline"
      >
        <TrophyIcon /> See where you stand on the leaderboard
      </Link>

      <div className="border-line border-t pt-5">
        {confirming ? (
          <div className="space-y-3">
            <p className="text-sm">
              Sign out? Your progress stays safe in your account, and is cleared from this browser
              so the next player starts fresh.
            </p>
            <div className="flex gap-2">
              <Button onClick={() => void signOut()}>Sign out</Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" onClick={() => setConfirming(true)}>
            Sign out…
          </Button>
        )}
      </div>
    </Panel>
  )
}
