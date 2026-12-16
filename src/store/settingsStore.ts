/**
 * Player settings (theme, sound, music), saved in localStorage.
 *
 * Kept separate from game progress on purpose: settings are per device, while
 * progress will be synced to an account in v2.
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { otherTheme, type Theme } from '@/lib/theme'

/**
 * localStorage key. index.html reads this key directly to avoid a theme flash on
 * load, so change both places together.
 */
export const SETTINGS_STORAGE_KEY = 'kubeward:settings'

export interface SettingsState {
  theme: Theme
  /** Sound effects (correct, wrong, level-up…). On by default. */
  soundEnabled: boolean
  /** Background music. Off by default, as agreed in the design spec. */
  musicEnabled: boolean
  toggleTheme: () => void
  setSoundEnabled: (enabled: boolean) => void
  setMusicEnabled: (enabled: boolean) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      soundEnabled: true,
      musicEnabled: false,
      toggleTheme: () => set((s) => ({ theme: otherTheme(s.theme) })),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setMusicEnabled: (musicEnabled) => set({ musicEnabled }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Only persist data, never the action functions.
      partialize: ({ theme, soundEnabled, musicEnabled }) => ({
        theme,
        soundEnabled,
        musicEnabled,
      }),
    },
  ),
)
