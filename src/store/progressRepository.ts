/**
 * Where saved progress lives (design spec §10.1).
 *
 * The game talks to a ProgressRepository, never to localStorage directly. v1
 * stores the save in the browser; v2 will add an API-backed repository for
 * logged-in players without changing any game code.
 */
import { sanitizeSave, type SaveData } from '@/engine/progress'

export interface ProgressRepository {
  /** The saved progress, or undefined if there is none (or it is unreadable). */
  load(): SaveData | undefined
  save(data: SaveData): void
  clear(): void
}

export const PROGRESS_STORAGE_KEY = 'kubeward:progress'

/** Saves progress in this browser's localStorage. */
export class LocalProgressRepository implements ProgressRepository {
  private readonly storage: Storage | undefined
  private readonly key: string

  // `globalThis.localStorage` may be undefined (or throw) where storage is
  // unavailable; every method below tolerates that.
  constructor(storage: Storage | undefined = globalThis.localStorage, key = PROGRESS_STORAGE_KEY) {
    this.storage = storage
    this.key = key
  }

  load(): SaveData | undefined {
    try {
      const raw = this.storage?.getItem(this.key)
      return raw ? sanitizeSave(JSON.parse(raw)) : undefined
    } catch {
      // Corrupt JSON or storage blocked (e.g. some private modes): start fresh.
      return undefined
    }
  }

  save(data: SaveData): void {
    try {
      this.storage?.setItem(this.key, JSON.stringify(data))
    } catch {
      // Storage full or blocked. Progress stays in memory for this visit.
    }
  }

  clear(): void {
    try {
      this.storage?.removeItem(this.key)
    } catch {
      // Storage blocked: nothing to clear.
    }
  }
}
