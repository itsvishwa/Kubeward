/** Tests for the account API, run against the in-memory store. */
import { describe, expect, it } from 'vitest'
import { emptySave, type SaveData } from '../src/engine/progress.js'
import { verifyPassword } from './auth.js'
import { createApi } from './handlers.js'
import { MemoryStore } from './store.js'

const BASE = 'https://kubeward.test'

function setup() {
  const store = new MemoryStore()
  let clock = new Date('2026-12-17T10:00:00Z')
  const api = createApi(store, () => clock)
  return { store, api, advance: (ms: number) => (clock = new Date(clock.getTime() + ms)) }
}

function post(path: string, body: unknown, cookie?: string, method = 'POST'): Request {
  return new Request(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  })
}

function get(path: string, cookie?: string): Request {
  return new Request(BASE + path, { headers: cookie ? { cookie } : {} })
}

/** The `name=value` part of a response's Set-Cookie, to send back. */
function cookieOf(response: Response): string {
  return (response.headers.get('set-cookie') ?? '').split(';')[0]!
}

async function signUp(
  api: ReturnType<typeof setup>['api'],
  username = 'warden',
  password = 'tea-hills-42',
) {
  const res = await api.register(post('/api/auth/register', { username, password }))
  return { res, cookie: cookieOf(res) }
}

const saveWith = (edit: (s: SaveData) => void) => {
  const s = emptySave()
  edit(s)
  return s
}

describe('sign-up and sign-in', () => {
  it('signs up, sets a secure HttpOnly cookie and knows who you are', async () => {
    const { api } = setup()
    const { res, cookie } = await signUp(api)
    expect(res.status).toBe(200)
    const setCookie = res.headers.get('set-cookie')!
    expect(setCookie).toMatch(/HttpOnly/)
    expect(setCookie).toMatch(/SameSite=Lax/)
    expect(setCookie).toMatch(/Secure/)
    const me = await (await api.me(get('/api/auth/me', cookie))).json()
    expect(me).toEqual({ user: { username: 'warden' } })
  })

  it('stores only a salted hash of the password', async () => {
    const { api, store } = setup()
    await signUp(api)
    const user = (await store.findUserByName('warden'))!
    expect(user.passwordHash).not.toContain('tea-hills-42')
    expect(await verifyPassword('tea-hills-42', user.passwordHash)).toBe(true)
    expect(await verifyPassword('wrong-password', user.passwordHash)).toBe(false)
  })

  it('rejects bad usernames, short passwords and taken names (ignoring case)', async () => {
    const { api } = setup()
    expect((await signUp(api, 'a b', 'long-enough')).res.status).toBe(400)
    expect((await signUp(api, 'warden', 'short')).res.status).toBe(400)
    expect((await signUp(api)).res.status).toBe(200)
    expect((await signUp(api, 'WARDEN', 'another-pass')).res.status).toBe(409)
  })

  it('signs in with the right password and gives the same error for a wrong one or unknown name', async () => {
    const { api } = setup()
    await signUp(api)
    const ok = await api.login(
      post('/api/auth/login', { username: 'Warden', password: 'tea-hills-42' }),
    )
    expect(ok.status).toBe(200)
    const wrong = await api.login(
      post('/api/auth/login', { username: 'warden', password: 'nope-nope' }),
    )
    const unknown = await api.login(
      post('/api/auth/login', { username: 'ghost', password: 'nope-nope' }),
    )
    expect(wrong.status).toBe(401)
    expect(await wrong.json()).toEqual(await unknown.json())
  })

  it('locks a name after ten failed sign-ins, for 15 minutes', async () => {
    const { api, advance } = setup()
    await signUp(api)
    const attempt = (password: string) =>
      api.login(post('/api/auth/login', { username: 'warden', password }))
    for (let i = 0; i < 10; i++) expect((await attempt('wrong-pass')).status).toBe(401)
    expect((await attempt('tea-hills-42')).status).toBe(429)
    advance(15 * 60 * 1000 + 1)
    expect((await attempt('tea-hills-42')).status).toBe(200)
  })

  it('signs out by ending the session', async () => {
    const { api } = setup()
    const { cookie } = await signUp(api)
    const out = await api.logout(post('/api/auth/logout', {}, cookie))
    expect(out.headers.get('set-cookie')).toMatch(/Max-Age=0/)
    expect(await (await api.me(get('/api/auth/me', cookie))).json()).toEqual({ user: null })
  })

  it('expires sessions after 30 days', async () => {
    const { api, advance } = setup()
    const { cookie } = await signUp(api)
    advance(31 * 24 * 60 * 60 * 1000)
    expect(await (await api.me(get('/api/auth/me', cookie))).json()).toEqual({ user: null })
  })

  it('refuses requests that are not JSON (forged cross-site forms)', async () => {
    const { api } = setup()
    const form = new Request(BASE + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'username=warden&password=tea-hills-42',
    })
    expect((await api.register(form)).status).toBe(415)
  })
})

describe('cloud save', () => {
  it('needs a signed-in player', async () => {
    const { api } = setup()
    expect((await api.progress(get('/api/progress'))).status).toBe(401)
  })

  it('merges each upload with the stored save and returns the result', async () => {
    const { api } = setup()
    const { cookie } = await signUp(api)
    expect(await (await api.progress(get('/api/progress', cookie))).json()).toEqual({ save: null })

    const laptop = saveWith((s) => {
      s.xp = 500
      s.levels['architecture:1'] = { cleared: true, bestStars: 3, bestAccuracy: 1, plays: 1 }
    })
    const desktop = saveWith((s) => {
      s.xp = 200
      s.levels['architecture:2'] = { cleared: true, bestStars: 2, bestAccuracy: 0.8, plays: 1 }
    })
    await api.progress(post('/api/progress', laptop, cookie, 'PUT'))
    const res = await api.progress(post('/api/progress', desktop, cookie, 'PUT'))
    const { save } = (await res.json()) as { save: SaveData }
    expect(save.xp).toBe(500)
    expect(Object.keys(save.levels).sort()).toEqual(['architecture:1', 'architecture:2'])
  })

  it('rejects something that is not a save', async () => {
    const { api } = setup()
    const { cookie } = await signUp(api)
    const res = await api.progress(post('/api/progress', { xp: 'lots' }, cookie, 'PUT'))
    expect(res.status).toBe(400)
  })

  it('can wipe the account save', async () => {
    const { api } = setup()
    const { cookie } = await signUp(api)
    await api.progress(
      post(
        '/api/progress',
        saveWith((s) => (s.xp = 900)),
        cookie,
        'PUT',
      ),
    )
    await api.progress(post('/api/progress', {}, cookie, 'DELETE'))
    const { save } = (await (await api.progress(get('/api/progress', cookie))).json()) as {
      save: SaveData
    }
    expect(save.xp).toBe(0)
  })
})

describe('leaderboard', () => {
  it('ranks players by XP, counts freed regions on the server and shows your place', async () => {
    const { api } = setup()
    const a = await signUp(api, 'alpha', 'password-1')
    const b = await signUp(api, 'bravo', 'password-2')
    await api.progress(
      post(
        '/api/progress',
        saveWith((s) => {
          s.xp = 300
          s.levels['architecture:3'] = { cleared: true, bestStars: 3, bestAccuracy: 1, plays: 1 }
        }),
        a.cookie,
        'PUT',
      ),
    )
    await api.progress(
      post(
        '/api/progress',
        saveWith((s) => (s.xp = 2500)),
        b.cookie,
        'PUT',
      ),
    )

    const board = (await (await api.leaderboard(get('/api/leaderboard', a.cookie))).json()) as {
      players: { username: string; place: number; regionsFreed: number; rank: string }[]
      me: { place: number } | null
    }
    expect(board.players.map((p) => p.username)).toEqual(['bravo', 'alpha'])
    expect(board.players[0]!.rank).toBe('Node Sentinel')
    expect(board.players[1]!.regionsFreed).toBe(1)
    expect(board.me?.place).toBe(2)
  })
})
