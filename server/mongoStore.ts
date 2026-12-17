/**
 * The Store backed by MongoDB Atlas (see server/store.ts for the collections).
 *
 * The connection string comes from the MONGODB_URI environment variable (on
 * Vercel, and in a local .env.local that git ignores); it never reaches the
 * browser. One MongoClient is created per server instance and reused across
 * requests, as serverless functions should. Indexes are created once per
 * instance, on first use; creating an index that exists is a no-op.
 *
 * MONGODB_DNS_SERVERS (optional, comma-separated) makes this process use those
 * DNS servers. Some local setups, such as WSL, can't look up the SRV records a
 * mongodb+srv:// address needs; production doesn't need it.
 */
import { setServers } from 'node:dns'
import { MongoClient, ObjectId, type Db } from 'mongodb'
import type { SaveData } from '../src/engine/progress.js'
import type { LeaderboardRow, ProgressRecord, Store, UserRecord } from './store.js'

interface UserDoc {
  _id: ObjectId
  username: string
  usernameLower: string
  passwordHash: string
  createdAt: Date
}
interface SessionDoc {
  _id: string
  userId: string
  expiresAt: Date
}
interface ProgressDoc {
  _id: string
  username: string
  save: SaveData
  xp: number
  regionsFreed: number
  updatedAt: Date
}
interface FailureDoc {
  _id: string
  count: number
  expiresAt: Date
}

// Shared across requests handled by the same warm server instance.
let dbPromise: Promise<Db> | undefined

async function connect(): Promise<Db> {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is not set')
  const dnsServers = process.env.MONGODB_DNS_SERVERS?.split(',').map((s) => s.trim())
  if (dnsServers?.length) setServers(dnsServers)
  const client = new MongoClient(uri, { maxPoolSize: 5 })
  await client.connect()
  const db = client.db(process.env.MONGODB_DB || 'kubeward')
  await Promise.all([
    db.collection<UserDoc>('users').createIndex({ usernameLower: 1 }, { unique: true }),
    db.collection<SessionDoc>('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection<ProgressDoc>('progress').createIndex({ xp: -1 }),
    db
      .collection<FailureDoc>('loginFailures')
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ])
  return db
}

function getDb(): Promise<Db> {
  // A failed connection is not cached, so the next request tries again.
  dbPromise ??= connect().catch((error: unknown) => {
    dbPromise = undefined
    throw error
  })
  return dbPromise
}

const toUser = (doc: UserDoc): UserRecord => ({
  id: doc._id.toHexString(),
  username: doc.username,
  passwordHash: doc.passwordHash,
})

export class MongoStore implements Store {
  private async users() {
    return (await getDb()).collection<UserDoc>('users')
  }
  private async sessions() {
    return (await getDb()).collection<SessionDoc>('sessions')
  }
  private async progress() {
    return (await getDb()).collection<ProgressDoc>('progress')
  }
  private async failures() {
    return (await getDb()).collection<FailureDoc>('loginFailures')
  }

  async createUser(username: string, passwordHash: string) {
    const doc: UserDoc = {
      _id: new ObjectId(),
      username,
      usernameLower: username.toLowerCase(),
      passwordHash,
      createdAt: new Date(),
    }
    try {
      await (await this.users()).insertOne(doc)
      return toUser(doc)
    } catch (error) {
      // 11000: duplicate key, i.e. the name is already taken.
      if ((error as { code?: number }).code === 11000) return undefined
      throw error
    }
  }
  async findUserByName(username: string) {
    const doc = await (await this.users()).findOne({ usernameLower: username.toLowerCase() })
    return doc ? toUser(doc) : undefined
  }
  async findUserById(id: string) {
    if (!ObjectId.isValid(id)) return undefined
    const doc = await (await this.users()).findOne({ _id: new ObjectId(id) })
    return doc ? toUser(doc) : undefined
  }

  async createSession(tokenHash: string, userId: string, expiresAt: Date) {
    await (await this.sessions()).insertOne({ _id: tokenHash, userId, expiresAt })
  }
  async findSession(tokenHash: string, now: Date) {
    // The TTL index removes expired sessions, but only every minute or so.
    const doc = await (await this.sessions()).findOne({ _id: tokenHash, expiresAt: { $gt: now } })
    return doc?.userId
  }
  async deleteSession(tokenHash: string) {
    await (await this.sessions()).deleteOne({ _id: tokenHash })
  }

  async loadProgress(userId: string): Promise<ProgressRecord | undefined> {
    const doc = await (await this.progress()).findOne({ _id: userId })
    return doc ? { save: doc.save, updatedAt: doc.updatedAt } : undefined
  }
  async saveProgress(
    userId: string,
    username: string,
    save: SaveData,
    regionsFreed: number,
    now: Date,
  ) {
    await (
      await this.progress()
    ).updateOne(
      { _id: userId },
      { $set: { username, save, xp: save.xp, regionsFreed, updatedAt: now } },
      { upsert: true },
    )
  }

  async topPlayers(limit: number): Promise<LeaderboardRow[]> {
    const docs = await (
      await this.progress()
    )
      .find({}, { projection: { username: 1, xp: 1, regionsFreed: 1 } })
      .sort({ xp: -1, updatedAt: 1 })
      .limit(limit)
      .toArray()
    return docs.map((d) => ({ username: d.username, xp: d.xp, regionsFreed: d.regionsFreed }))
  }
  async countAhead(xp: number) {
    return (await this.progress()).countDocuments({ xp: { $gt: xp } })
  }

  async failedLogins(usernameLower: string, now: Date) {
    const doc = await (
      await this.failures()
    ).findOne({ _id: usernameLower, expiresAt: { $gt: now } })
    return doc?.count ?? 0
  }
  async recordFailedLogin(usernameLower: string, now: Date, windowMs: number) {
    const failures = await this.failures()
    // A fresh window starts if the last one has ended.
    const live = await failures.findOne({ _id: usernameLower, expiresAt: { $gt: now } })
    if (live) await failures.updateOne({ _id: usernameLower }, { $inc: { count: 1 } })
    else
      await failures.replaceOne(
        { _id: usernameLower },
        { count: 1, expiresAt: new Date(now.getTime() + windowMs) },
        { upsert: true },
      )
  }
  async clearFailedLogins(usernameLower: string) {
    await (await this.failures()).deleteOne({ _id: usernameLower })
  }
}
