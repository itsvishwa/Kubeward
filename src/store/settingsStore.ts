/**
 * Player settings (sound, music, welcome guide), saved in localStorage.
 * Kubeward has a single dark theme, so there is no theme setting.
 *
 * Kept separate from game progress on purpose: settings are per device, while
 * progress will be synced to an account in v2.
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** localStorage key for the settings. */
export const SETTINGS_STORAGE_KEY = 'kubeward:settings'

export interface SettingsState {
  /** Sound effects (correct, wrong, level-up…). On by default. */
  soundEnabled: boolean
  /** Background music. Off by default, as agreed in the design spec. */
  musicEnabled: boolean
  /**
   * Whether the player has seen the story intro (the welcome guide). Missing
   * from older saves, so they get the default (false) and see it once.
   */
  seenWelcome: boolean
  setSoundEnabled: (enabled: boolean) => void
  setMusicEnabled: (enabled: boolean) => void
  setSeenWelcome: (seen: boolean) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      soundEnabled: true,
      musicEnabled: false,
      seenWelcome: false,
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setMusicEnabled: (musicEnabled) => set({ musicEnabled }),
      setSeenWelcome: (seenWelcome) => set({ seenWelcome }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Only persist data, never the action functions.
      partialize: ({ soundEnabled, musicEnabled, seenWelcome }) => ({
        soundEnabled,
        musicEnabled,
        seenWelcome,
      }),
    },
  ),
)
