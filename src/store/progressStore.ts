/**
 * Game progress store: XP, Leitner state, level results, streak, badges, stats.
 *
 * State changes only through `finishSession`, `importSave`, `replaceSave` and
 * `reset`. Each one writes through to the ProgressRepository. The rules themselves live in
 * engine/progress.ts, so this file stays a thin adapter.
 */
import { create } from 'zustand'
import { QUESTIONS } from '@/content/bank'
import { toDay } from '@/engine/dates'
import {
  applySession,
  emptySave,
  sanitizeSave,
  type SaveData,
  type SessionRewards,
  type SessionSummary,
} from '@/engine/progress'
import { LocalProgressRepository, type ProgressRepository } from './progressRepository'

export interface ProgressState {
  save: SaveData
  /**
   * Rewards of the most recently finished session, tagged with the id the
   * session runner chose, so a results screen never shows another session's rewards.
   */
  lastRewards: { sessionId: string; rewards: SessionRewards } | undefined
  /** Records a finished session and returns what was earned. */
  finishSession: (summary: SessionSummary, sessionId: string, now?: Date) => SessionRewards
  /** Replaces progress with an exported file's contents. Returns false if the file isn't a valid save. */
  importSave: (raw: unknown) => boolean
  /** Replaces progress with a save that is already valid (e.g. merged by cloud sync). */
  replaceSave: (save: SaveData) => void
  /** Deletes all progress. */
  reset: () => void
}

/** Builds a store bound to a repository. Tests can pass an in-memory one. */
export function createProgressStore(repository: ProgressRepository) {
  return create<ProgressState>()((set, get) => ({
    save: repository.load() ?? emptySave(),
    lastRewards: undefined,

    finishSession: (summary, sessionId, now = new Date()) => {
      const { save, rewards } = applySession(get().save, summary, {
        today: toDay(now),
        hour: now.getHours(),
        questions: QUESTIONS,
      })
      repository.save(save)
      set({ save, lastRewards: { sessionId, rewards } })
      return rewards
    },

    importSave: (raw) => {
      const save = sanitizeSave(raw)
      if (!save) return false
      repository.save(save)
      set({ save })
      return true
    },

    replaceSave: (save) => {
      repository.save(save)
      set({ save })
    },

    reset: () => {
      repository.clear()
      set({ save: emptySave() })
    },
  }))
}

export const useProgress = createProgressStore(new LocalProgressRepository())
