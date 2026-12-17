/**
 * The account API: sign up, sign in, sign out, cloud save and leaderboard.
 *
 * Each handler is a plain Web `Request -> Response` function bound to a
 * `Store`, so the same code runs as a Vercel Function (api/*.ts), inside the
 * Vite dev server (vite.config.ts) and in tests (with MemoryStore).
 *
 * Security notes:
 * - Requests that change anything must send JSON. Together with the
 *   SameSite=Lax cookie, that stops other sites from forging them (CSRF).
 * - Errors never say whether a username exists, except at sign-up where the
 *   name must be unique.
 * - Ten failed sign-ins for a name lock it for 15 minutes.
 * - Leaderboard scores come from the player's browser. They're merged and
 *   cleaned on the server, but a determined player could still fake them;
 *   server-checked sessions are the planned fix (design spec §10.2).
 */
import { REGIONS } from '../src/content/regions.js'
import { mergeSaves } from '../src/engine/merge.js'
import { emptySave, isRegionFreed, sanitizeSave, type SaveData } from '../src/engine/progress.js'
import { rankFor } from '../src/engine/ranks.js'
import {
  dummyPasswordHash,
  hashPassword,
  hashToken,
  newSessionToken,
  PASSWORD_MAX,
  PASSWORD_MIN,
  readSessionToken,
  sessionCookie,
  SESSION_DAYS,
  USERNAME_PATTERN,
  verifyPassword,
} from './auth.js'
import type { Store, UserRecord } from './store.js'

const MAX_BODY_BYTES = 512 * 1024
const LOGIN_LOCK_FAILURES = 10
const LOGIN_LOCK_MS = 15 * 60 * 1000
const LEADERBOARD_SIZE = 50

/** What the API says about the signed-in player. */
export interface AccountInfo {
  username: string
}

type Handler = (request: Request) => Promise<Response>

/** The handlers for every API route, keyed by method and path. */
export interface Api {
  register: Handler
  login: Handler
  logout: Handler
  me: Handler
  progress: Handler
  leaderboard: Handler
}

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  })
}

const error = (status: number, message: string) => json(status, { error: message })
const notAllowed = () => error(405, 'Method not allowed.')

/** Reads a JSON body, or returns the error Response to send instead. */
async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    throw error(415, 'Send JSON.')
  }
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) throw error(413, 'That request is too large.')
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw error(400, 'That request is not valid JSON.')
  }
}

/** Runs a handler, turning a thrown Response into the response and other errors into a 500. */
function guard(handler: Handler): Handler {
  return async (request) => {
    try {
      return await handler(request)
    } catch (thrown) {
      if (thrown instanceof Response) return thrown
      console.error('[api]', thrown)
      return error(500, 'Something went wrong on the server. Please try again.')
    }
  }
}

function credentials(body: unknown): { username: string; password: string } {
  const b = (body ?? {}) as Record<string, unknown>
  const username = typeof b.username === 'string' ? b.username.trim() : ''
  const password = typeof b.password === 'string' ? b.password : ''
  return { username, password }
}

/** How many regions this save has freed (computed here, never trusted from the client). */
export function regionsFreed(save: SaveData): number {
  return REGIONS.filter((r) => isRegionFreed(r.id, save)).length
}

/** Build the API around a store. `now` is injectable for tests. */
export function createApi(store: Store, now: () => Date = () => new Date()): Api {
  const isSecure = (request: Request) => new URL(request.url).protocol === 'https:'

  async function startSession(request: Request, user: UserRecord): Promise<Response> {
    const token = newSessionToken()
    const expires = new Date(now().getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000)
    await store.createSession(hashToken(token), user.id, expires)
    return json(200, { username: user.username } satisfies AccountInfo, {
      'set-cookie': sessionCookie(token, isSecure(request)),
    })
  }

  /** The signed-in user, or undefined. */
  async function currentUser(request: Request): Promise<UserRecord | undefined> {
    const token = readSessionToken(request)
    if (!token) return undefined
    const userId = await store.findSession(hashToken(token), now())
    return userId ? store.findUserById(userId) : undefined
  }

  async function requireUser(request: Request): Promise<UserRecord> {
    const user = await currentUser(request)
    if (!user) throw error(401, 'Please sign in first.')
    return user
  }

  return {
    register: guard(async (request) => {
      if (request.method !== 'POST') return notAllowed()
      const { username, password } = credentials(await readJson(request))
      if (!USERNAME_PATTERN.test(username)) {
        return error(400, 'Usernames are 3 to 20 letters, numbers, _ or -.')
      }
      if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
        return error(400, `Passwords are ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`)
      }
      const user = await store.createUser(username, await hashPassword(password))
      if (!user) return error(409, 'That username is taken. Try another one.')
      return startSession(request, user)
    }),

    login: guard(async (request) => {
      if (request.method !== 'POST') return notAllowed()
      const { username, password } = credentials(await readJson(request))
      const lower = username.toLowerCase()
      if ((await store.failedLogins(lower, now())) >= LOGIN_LOCK_FAILURES) {
        return error(429, 'Too many failed sign-ins. Please wait 15 minutes and try again.')
      }
      const user = username ? await store.findUserByName(username) : undefined
      // Check against a dummy hash when there's no such user, so timing is the same.
      const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyPasswordHash()))
      if (!user || !ok) {
        if (username) await store.recordFailedLogin(lower, now(), LOGIN_LOCK_MS)
        return error(401, 'Wrong username or password.')
      }
      await store.clearFailedLogins(lower)
      return startSession(request, user)
    }),

    logout: guard(async (request) => {
      if (request.method !== 'POST') return notAllowed()
      const token = readSessionToken(request)
      if (token) await store.deleteSession(hashToken(token))
      return json(200, { ok: true }, { 'set-cookie': sessionCookie(undefined, isSecure(request)) })
    }),

    me: guard(async (request) => {
      if (request.method !== 'GET') return notAllowed()
      const user = await currentUser(request)
      return json(200, { user: user ? ({ username: user.username } satisfies AccountInfo) : null })
    }),

    progress: guard(async (request) => {
      const user = await requireUser(request)
      if (request.method === 'GET') {
        const stored = await store.loadProgress(user.id)
        return json(200, { save: stored ? (sanitizeSave(stored.save) ?? null) : null })
      }
      if (request.method === 'PUT') {
        const incoming = sanitizeSave(await readJson(request))
        if (!incoming) return error(400, 'That is not a valid Kubeward save.')
        const stored = await store.loadProgress(user.id)
        const merged = mergeSaves(sanitizeSave(stored?.save) ?? emptySave(), incoming)
        await store.saveProgress(user.id, user.username, merged, regionsFreed(merged), now())
        return json(200, { save: merged })
      }
      if (request.method === 'DELETE') {
        if (!request.headers.get('content-type')?.includes('application/json')) {
          return error(415, 'Send JSON.')
        }
        await store.saveProgress(user.id, user.username, emptySave(), 0, now())
        return json(200, { save: emptySave() })
      }
      return notAllowed()
    }),

    leaderboard: guard(async (request) => {
      if (request.method !== 'GET') return notAllowed()
      const rows = await store.topPlayers(LEADERBOARD_SIZE)
      const players = rows.map((row, i) => ({
        ...row,
        place: i + 1,
        rank: rankFor(row.xp).rank.name,
      }))
      const user = await currentUser(request)
      let me = null
      if (user) {
        const stored = await store.loadProgress(user.id)
        const save = sanitizeSave(stored?.save)
        if (save) {
          me = {
            username: user.username,
            xp: save.xp,
            regionsFreed: regionsFreed(save),
            rank: rankFor(save.xp).rank.name,
            place: (await store.countAhead(save.xp)) + 1,
          }
        }
      }
      return json(200, { players, me })
    }),
  }
}
