/**
 * Palette checks for the dark theme in src/styles/index.css.
 *
 * 1. Text contrast (WCAG AA, 4.5:1): body and muted text on every surface,
 *    the gold and cyan accents used as text, the success and danger colours
 *    used as text, and dark text on gold buttons.
 * 2. Chart colours (--chart-*): each region's colour as used in the Stats bars.
 *    They must sit in a shared lightness band, be colourful enough, stand out
 *    from the panel (3:1 for graphics), and stay apart from their neighbour in
 *    region order, both for full colour vision and for the two common kinds of
 *    colour blindness (protanopia and deuteranopia, Machado et al. 2009).
 *    Colour differences are ΔE in OKLab × 100.
 *
 * The colours are read straight from index.css, so a palette change is
 * checked without editing this file.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { REGIONS } from '../src/content/regions'

const css = readFileSync('src/styles/index.css', 'utf8')

/** The value of a `--name: #rrggbb` token in index.css. */
function token(name: string): string {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!match) throw new Error(`No colour token --${name} in index.css`)
  return match[1]!
}

type Rgb = [number, number, number]

/** #rrggbb → linear-light sRGB, each channel 0–1. */
function linear(hex: string): Rgb {
  return [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as Rgb
}

/** WCAG contrast ratio between two colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = linear(hex)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** Linear sRGB → OKLab [L, a, b]. */
function oklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

/** Colour-blindness simulation matrices (Machado et al. 2009, full severity). */
const CVD: Record<'protan' | 'deutan', number[][]> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
}

function simulate(rgb: Rgb, m: number[][]): Rgb {
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  return m.map((row) => clamp(row[0]! * rgb[0] + row[1]! * rgb[1] + row[2]! * rgb[2])) as Rgb
}

/** ΔE in OKLab, × 100. */
function deltaE(a: Rgb, b: Rgb): number {
  const [x, y] = [oklab(a), oklab(b)]
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 100
}

describe('text contrast (WCAG AA)', () => {
  const surfaces = ['bg', 'bg-raised', 'surface', 'surface-2']
  const inks = ['text', 'muted', 'accent', 'accent-2', 'success', 'danger']

  for (const surface of surfaces) {
    for (const ink of inks) {
      it(`--${ink} on --${surface} is at least 4.5:1`, () => {
        expect(contrast(token(ink), token(surface))).toBeGreaterThanOrEqual(4.5)
      })
    }
  }

  it('dark text (--bg) on gold buttons (--accent) is at least 4.5:1', () => {
    expect(contrast(token('bg'), token('accent'))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('chart colours', () => {
  const surface = token('surface')
  const charts = REGIONS.map((r) => ({ id: r.id, hex: token(`chart-${r.id}`) }))

  for (const { id, hex } of charts) {
    it(`--chart-${id} sits in the lightness band, is colourful and stands out`, () => {
      const [L, a, b] = oklab(linear(hex))
      expect(L).toBeGreaterThanOrEqual(0.48)
      expect(L).toBeLessThanOrEqual(0.7)
      expect(Math.hypot(a, b)).toBeGreaterThanOrEqual(0.1)
      expect(contrast(hex, surface)).toBeGreaterThanOrEqual(3)
    })
  }

  // Neighbours in region order are drawn next to each other in Stats.
  charts.slice(1).forEach((current, i) => {
    const previous = charts[i]!
    it(`--chart-${previous.id} and --chart-${current.id} stay apart`, () => {
      const [a, b] = [linear(previous.hex), linear(current.hex)]
      expect(deltaE(a, b)).toBeGreaterThanOrEqual(15)
      for (const m of Object.values(CVD)) {
        expect(deltaE(simulate(a, m), simulate(b, m))).toBeGreaterThanOrEqual(8)
      }
    })
  })
})
