/**
 * Calls to the account API (server/handlers.ts).
 *
 * Every call sends JSON and the session cookie, and returns the parsed body
 * or throws an ApiError carrying the server's plain-English message, which
 * the screens show as-is.
 */
import type { SaveData } from '@/engine/progress'

/** An error from the API (or the network), with a message fit to show players. */
export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.")
  }
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) {
    throw new ApiError(response.status, data.error ?? 'Something went wrong. Please try again.')
  }
  return data as T
}

/** The signed-in player, as the API describes them. */
export interface Account {
  username: string
}

/** One row of the leaderboard. */
export interface LeaderboardEntry {
  place: number
  username: string
  xp: number
  rank: string
  regionsFreed: number
}

export const api = {
  me: () => call<{ user: Account | null }>('/api/auth/me'),
  register: (username: string, password: string) =>
    call<Account>('/api/auth/register', 'POST', { username, password }),
  login: (username: string, password: string) =>
    call<Account>('/api/auth/login', 'POST', { username, password }),
  logout: () => call<{ ok: true }>('/api/auth/logout', 'POST', {}),
  /** Upload a save; the server merges it with the account's and returns the result. */
  pushProgress: (save: SaveData) => call<{ save: SaveData }>('/api/progress', 'PUT', save),
  /** Wipe the account's save. */
  deleteProgress: () => call<{ save: SaveData }>('/api/progress', 'DELETE', {}),
  leaderboard: () =>
    call<{ players: LeaderboardEntry[]; me: LeaderboardEntry | null }>('/api/leaderboard'),
}
