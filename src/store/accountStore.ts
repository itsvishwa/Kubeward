/**
 * The player's account and cloud save.
 *
 * Signing in is optional. Guests keep progress in this browser only. When a
 * player signs in (or creates an account), the progress in this browser is
 * uploaded and merged with the account's, so nothing played as a guest is
 * lost. From then on, every change is uploaded a moment later, and the
 * server's merged result is kept here. Merging is idempotent (engine/merge.ts),
 * so syncing again is always safe.
 *
 * Signing out clears progress from this browser (it is safe in the account),
 * so the next person on this computer starts fresh instead of inheriting it.
 */
import { create } from 'zustand'
import type { SaveData } from '@/engine/progress'
import { api, ApiError, type Account } from '@/lib/api'
import { useProgress } from './progressStore'

/** How long to wait after a change before uploading, to batch quick changes. */
const SYNC_DELAY_MS = 1500

export type SyncState = 'idle' | 'syncing' | 'synced' | 'error'

export interface AccountState {
  /** 'checking' until the first answer from the server. */
  status: 'checking' | 'guest' | 'signed-in'
  account: Account | undefined
  sync: SyncState
  /** The last sync problem, worded for players. */
  syncError: string | undefined
  lastSyncedAt: Date | undefined
  /** Ask the server who is signed in, and sync if someone is. Call once at start-up. */
  init: () => Promise<void>
  /** Sign in; throws ApiError with a message to show. */
  signIn: (username: string, password: string) => Promise<void>
  /** Create an account and sign in; throws ApiError with a message to show. */
  signUp: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  /** Upload progress now and take the merged result. */
  syncNow: () => Promise<void>
  /** Delete progress in this browser and in the account. */
  resetEverywhere: () => Promise<void>
}

// The JSON of the last save the server confirmed, so unchanged saves aren't re-sent.
let lastSynced: string | undefined
let timer: ReturnType<typeof setTimeout> | undefined

export const useAccount = create<AccountState>()((set, get) => {
  async function signedIn(account: Account) {
    set({ status: 'signed-in', account })
    await get().syncNow()
  }

  return {
    status: 'checking',
    account: undefined,
    sync: 'idle',
    syncError: undefined,
    lastSyncedAt: undefined,

    init: async () => {
      try {
        const { user } = await api.me()
        if (user) await signedIn(user)
        else set({ status: 'guest' })
      } catch {
        // Offline or no API (e.g. a static preview): play as a guest.
        set({ status: 'guest' })
      }
    },

    signIn: async (username, password) => signedIn(await api.login(username, password)),
    signUp: async (username, password) => signedIn(await api.register(username, password)),

    signOut: async () => {
      if (timer) clearTimeout(timer)
      // Upload anything not yet synced before leaving.
      if (get().sync !== 'error') await get().syncNow()
      await api.logout().catch(() => undefined)
      lastSynced = undefined
      set({ status: 'guest', account: undefined, sync: 'idle', lastSyncedAt: undefined })
      useProgress.getState().reset()
    },

    syncNow: async () => {
      if (get().status !== 'signed-in') return
      if (timer) clearTimeout(timer)
      set({ sync: 'syncing', syncError: undefined })
      try {
        const { save } = await api.pushProgress(useProgress.getState().save)
        lastSynced = JSON.stringify(save)
        useProgress.getState().replaceSave(save)
        set({ sync: 'synced', lastSyncedAt: new Date() })
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          // The session ended (e.g. expired): keep progress here, play as a guest.
          lastSynced = undefined
          set({ status: 'guest', account: undefined, sync: 'idle' })
          return
        }
        set({ sync: 'error', syncError: (error as Error).message })
      }
    },

    resetEverywhere: async () => {
      if (get().status === 'signed-in') {
        await api.deleteProgress()
        lastSynced = undefined
      }
      useProgress.getState().reset()
      if (get().status === 'signed-in') await get().syncNow()
    },
  }
})

/** Upload a short while after progress changes, while signed in. */
function scheduleSync(save: SaveData) {
  if (useAccount.getState().status !== 'signed-in') return
  if (JSON.stringify(save) === lastSynced) return
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => void useAccount.getState().syncNow(), SYNC_DELAY_MS)
}

useProgress.subscribe((state, previous) => {
  if (state.save !== previous.save) scheduleSync(state.save)
})
