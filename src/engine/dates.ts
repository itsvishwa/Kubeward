/**
 * Calendar-day helpers. Progress is scheduled in whole days ("review again in
 * 4 days"), so dates are stored as local `YYYY-MM-DD` strings. That avoids
 * timezone and daylight-saving surprises that come with storing timestamps.
 */

/** A local calendar date, `YYYY-MM-DD`. */
export type DayString = string

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/** The player's local date for `now`. */
export function toDay(now: Date = new Date()): DayString {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parses a day string into a UTC-midnight timestamp, for arithmetic only. */
function toUtcMs(day: DayString): number {
  const match = DAY_PATTERN.exec(day)
  if (!match) throw new Error(`Invalid day string: ${day}`)
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

const MS_PER_DAY = 86_400_000

/** `day` plus `n` days (n may be negative). Done in UTC so DST never shifts the result. */
export function addDays(day: DayString, n: number): DayString {
  const date = new Date(toUtcMs(day) + n * MS_PER_DAY)
  return date.toISOString().slice(0, 10)
}

/** Whole days from `from` to `to` (positive if `to` is later). */
export function daysBetween(from: DayString, to: DayString): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY)
}
