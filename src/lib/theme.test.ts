/** Tests for the theme helpers, using a minimal fake document instead of a full DOM. */
import { describe, expect, it } from 'vitest'
import { applyTheme, otherTheme, THEME_COLOR } from './theme'

describe('otherTheme', () => {
  it('flips between dark and light', () => {
    expect(otherTheme('dark')).toBe('light')
    expect(otherTheme('light')).toBe('dark')
  })
})

describe('applyTheme', () => {
  it('sets data-theme and the theme-color meta tag', () => {
    const meta = {
      content: '',
      setAttribute(_: string, v: string) {
        this.content = v
      },
    }
    const fakeDoc = {
      documentElement: { dataset: {} as Record<string, string> },
      querySelector: () => meta,
    } as unknown as Document

    applyTheme('light', fakeDoc)

    expect(fakeDoc.documentElement.dataset.theme).toBe('light')
    expect(meta.content).toBe(THEME_COLOR.light)
  })
})
