/**
 * Theme helpers. Kubeward has two themes: dark (default) and light.
 *
 * The active theme lives on `<html data-theme="…">` so the CSS variables in
 * styles/index.css switch everything at once.
 */

export type Theme = 'dark' | 'light'

/** Browser UI colour (mobile address bar etc.) per theme. Must match `--bg` in index.css. */
export const THEME_COLOR: Record<Theme, string> = {
  dark: '#060a1a',
  light: '#eef2fc',
}

/** Returns the other theme. */
export function otherTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark'
}

/**
 * Applies a theme to a document: sets `data-theme` on the root element and
 * updates the `theme-color` meta tag. Takes the document as a parameter so it
 * can be tested without a global DOM.
 */
export function applyTheme(theme: Theme, doc: Document = document): void {
  doc.documentElement.dataset.theme = theme
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}
