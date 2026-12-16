/**
 * Tests the progress store against an in-memory repository, and the local
 * repository against an in-memory Storage, so no browser is needed.
 */
import { describe, expect, it } from 'vitest'
import { emptySave, type SaveData, type SessionSummary } from '@/engine/progress'
import { LocalProgressRepository, type ProgressRepository } from './progressRepository'
import { createProgressStore } from './progressStore'

/** Minimal Storage implementation backed by a Map. */
class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() {
    return this.data.size
  }
  clear() {
    this.data.clear()
  }
  getItem(key: string) {
    return this.data.get(key) ?? null
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null
  }
  removeItem(key: string) {
    this.data.delete(key)
  }
  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
}

class MemoryRepository implements ProgressRepository {
  saved: SaveData | undefined
  load() {
    return this.saved
  }
  save(data: SaveData) {
    this.saved = data
  }
  clear() {
    this.saved = undefined
  }
}

const session: SessionSummary = {
  kind: 'practice',
  boss: false,
  outcome: 'cleared',
  records: [
    { questionId: 'q', format: 'mcq', correct: true, hintsUsed: 0, xp: 10, rating: 'good' },
  ],
  stars: 0,
  accuracy: 1,
  bestCombo: 1,
  elapsedSeconds: 5,
}

describe('progress store', () => {
  it('applies sessions and writes through to the repository', () => {
    const repo = new MemoryRepository()
    const store = createProgressStore(repo)
    const rewards = store.getState().finishSession(session, 's1', new Date(2026, 11, 16, 10))
    expect(rewards.xpGained).toBe(10)
    expect(store.getState().lastRewards).toEqual({ sessionId: 's1', rewards })
    expect(store.getState().save.xp).toBe(10)
    expect(repo.saved?.xp).toBe(10)
  })

  it('imports valid saves and rejects invalid ones', () => {
    const repo = new MemoryRepository()
    const store = createProgressStore(repo)
    expect(store.getState().importSave({ hello: 'world' })).toBe(false)
    expect(store.getState().importSave({ ...emptySave(), xp: 500 })).toBe(true)
    expect(store.getState().save.xp).toBe(500)
    expect(repo.saved?.xp).toBe(500)
  })

  it('resets everything', () => {
    const repo = new MemoryRepository()
    repo.saved = { ...emptySave(), xp: 42 }
    const store = createProgressStore(repo)
    expect(store.getState().save.xp).toBe(42)
    store.getState().reset()
    expect(store.getState().save).toEqual(emptySave())
    expect(repo.saved).toBeUndefined()
  })
})

describe('LocalProgressRepository', () => {
  it('saves and loads through Storage', () => {
    const repo = new LocalProgressRepository(new MemoryStorage())
    expect(repo.load()).toBeUndefined()
    repo.save({ ...emptySave(), xp: 7 })
    expect(repo.load()?.xp).toBe(7)
  })

  it('treats corrupt data as no save', () => {
    const storage = new MemoryStorage()
    storage.setItem('kubeward:progress', '{not json')
    expect(new LocalProgressRepository(storage).load()).toBeUndefined()
  })
})
