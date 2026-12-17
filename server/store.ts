/**
 * Data access for accounts, sessions, cloud saves and the leaderboard.
 *
 * Handlers talk to this `Store` interface, never to MongoDB directly, so they
 * can be tested with `MemoryStore` and run for real with `MongoStore`
 * (server/mongoStore.ts).
 *
 * Collections (MongoDB):
 * - users:         { _id, username, usernameLower (unique), passwordHash, createdAt }
 * - sessions:      { _id: sha256(token), userId, expiresAt }  (TTL index on expiresAt)
 * - progress:      { _id: userId, username, save, xp, regionsFreed, updatedAt }
 *                  (index on xp, for the leaderboard)
 * - loginFailures: { _id: usernameLower, count, expiresAt }  (TTL index on expiresAt)
 */
import type { SaveData } from '../src/engine/progress.js'

export interface UserRecord {
  id: string
  username: string
  passwordHash: string
}

export interface ProgressRecord {
  save: SaveData
  updatedAt: Date
}

export interface LeaderboardRow {
  username: string
  xp: number
  regionsFreed: number
}

export interface Store {
  /** Create a user. Returns undefined if the name is taken (ignoring case). */
  createUser(username: string, passwordHash: string): Promise<UserRecord | undefined>
  findUserByName(username: string): Promise<UserRecord | undefined>
  findUserById(id: string): Promise<UserRecord | undefined>

  createSession(tokenHash: string, userId: string, expiresAt: Date): Promise<void>
  /** The session's user id, if the session exists and hasn't expired. */
  findSession(tokenHash: string, now: Date): Promise<string | undefined>
  deleteSession(tokenHash: string): Promise<void>

  loadProgress(userId: string): Promise<ProgressRecord | undefined>
  saveProgress(
    userId: string,
    username: string,
    save: SaveData,
    regionsFreed: number,
    now: Date,
  ): Promise<void>

  /** The top players by XP. */
  topPlayers(limit: number): Promise<LeaderboardRow[]>
  /** How many players have more XP than this (0 means first place). */
  countAhead(xp: number): Promise<number>

  /** Failed logins for this name in the current window. */
  failedLogins(usernameLower: string, now: Date): Promise<number>
  recordFailedLogin(usernameLower: string, now: Date, windowMs: number): Promise<void>
  clearFailedLogins(usernameLower: string): Promise<void>
}

/** An in-memory Store, for tests. */
export class MemoryStore implements Store {
  private users = new Map<string, UserRecord>()
  private sessions = new Map<string, { userId: string; expiresAt: Date }>()
  private progress = new Map<string, ProgressRecord & { username: string; regionsFreed: number }>()
  private failures = new Map<string, { count: number; expiresAt: Date }>()
  private nextId = 1

  async createUser(username: string, passwordHash: string) {
    if (await this.findUserByName(username)) return undefined
    const user = { id: String(this.nextId++), username, passwordHash }
    this.users.set(user.id, user)
    return user
  }
  async findUserByName(username: string) {
    const lower = username.toLowerCase()
    return [...this.users.values()].find((u) => u.username.toLowerCase() === lower)
  }
  async findUserById(id: string) {
    return this.users.get(id)
  }

  async createSession(tokenHash: string, userId: string, expiresAt: Date) {
    this.sessions.set(tokenHash, { userId, expiresAt })
  }
  async findSession(tokenHash: string, now: Date) {
    const s = this.sessions.get(tokenHash)
    return s && s.expiresAt > now ? s.userId : undefined
  }
  async deleteSession(tokenHash: string) {
    this.sessions.delete(tokenHash)
  }

  async loadProgress(userId: string) {
    const p = this.progress.get(userId)
    return p && { save: structuredClone(p.save), updatedAt: p.updatedAt }
  }
  async saveProgress(
    userId: string,
    username: string,
    save: SaveData,
    regionsFreed: number,
    now: Date,
  ) {
    this.progress.set(userId, {
      save: structuredClone(save),
      username,
      regionsFreed,
      updatedAt: now,
    })
  }

  async topPlayers(limit: number) {
    return [...this.progress.values()]
      .map((p) => ({ username: p.username, xp: p.save.xp, regionsFreed: p.regionsFreed }))
      .sort((a, b) => b.xp - a.xp)
      .slice(0, limit)
  }
  async countAhead(xp: number) {
    return [...this.progress.values()].filter((p) => p.save.xp > xp).length
  }

  async failedLogins(usernameLower: string, now: Date) {
    const f = this.failures.get(usernameLower)
    return f && f.expiresAt > now ? f.count : 0
  }
  async recordFailedLogin(usernameLower: string, now: Date, windowMs: number) {
    const count = (await this.failedLogins(usernameLower, now)) + 1
    const expiresAt =
      count === 1 ? new Date(now.getTime() + windowMs) : this.failures.get(usernameLower)!.expiresAt
    this.failures.set(usernameLower, { count, expiresAt })
  }
  async clearFailedLogins(usernameLower: string) {
    this.failures.delete(usernameLower)
  }
}
