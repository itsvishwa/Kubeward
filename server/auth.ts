/**
 * Passwords, session tokens and the session cookie.
 *
 * - Passwords are hashed with scrypt and a random salt per user, and compared
 *   in constant time. The plain password is never stored or logged.
 * - A session is a random 256-bit token kept in an HttpOnly cookie. The
 *   database stores only its SHA-256 hash, so a leaked database can't be used
 *   to sign in as anyone.
 */
import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

const SCRYPT: ScryptOptions = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const KEY_LENGTH = 64

export const SESSION_COOKIE = 'kw_session'
export const SESSION_DAYS = 30

/** Usernames: 3–20 letters, digits, `_` or `-`. They're shown on the leaderboard. */
export const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,20}$/
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

function scryptAsync(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, SCRYPT, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  )
}

/** Hash a password for storage, as `scrypt$<salt>$<key>` in base64. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await scryptAsync(password, salt)
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}

/** Check a password against a stored hash, in constant time. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, key] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !key) return false
  const expected = Buffer.from(key, 'base64')
  const actual = await scryptAsync(password, Buffer.from(salt, 'base64'))
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/**
 * A hash to check against when the username doesn't exist, so a failed login
 * takes the same time either way and doesn't reveal which names are taken.
 */
let dummyHash: Promise<string> | undefined
export function dummyPasswordHash(): Promise<string> {
  dummyHash ??= hashPassword(randomBytes(16).toString('hex'))
  return dummyHash
}

/** A new random session token, for the cookie. */
export function newSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

/** The token's hash, which is all the database stores. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** The session token from the request's cookies, if any. */
export function readSessionToken(request: Request): string | undefined {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (name === SESSION_COOKIE) return rest.join('=') || undefined
  }
  return undefined
}

/**
 * The Set-Cookie value for a session (or, with no token, one that clears it).
 * `Secure` is left out only for plain-http local development.
 */
export function sessionCookie(token: string | undefined, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=${token ?? ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${token ? SESSION_DAYS * 24 * 60 * 60 : 0}`,
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}
