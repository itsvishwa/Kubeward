/**
 * Questions answered per day, as stacked columns: correct at the base, missed
 * on top. Hand-built SVG (no chart library), following the dashboard's chart
 * rules: thin columns with a rounded data end, a 2px gap between segments,
 * recessive gridlines, a legend for the two series, a hover tooltip per day,
 * and a table view so nothing depends on seeing the chart.
 */
import { useState } from 'react'
import type { DayActivity } from '@/engine/stats'

const W = 1200
const H = 220
const PAD = { top: 12, right: 8, bottom: 24, left: 32 }
const GAP = 2
const MAX_COL = 22

/** Round, readable y-axis maximum and tick step for a peak value. */
function scaleFor(peak: number): { max: number; step: number } {
  if (peak <= 5) return { max: 5, step: 1 }
  const step = [2, 5, 10, 20, 25, 50, 100, 200, 500].find((s) => peak / s <= 5) ?? 1000
  return { max: Math.ceil(peak / step) * step, step }
}

/** "2026-12-16" → "16 Dec". */
function shortDay(day: string): string {
  return new Date(`${day}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  })
}

/** Path for a rectangle whose top corners are rounded (the data end). */
function topRounded(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h)
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`
}

export function ActivityChart({ days }: { days: readonly DayActivity[] }) {
  const [hover, setHover] = useState<number | undefined>()
  const [asTable, setAsTable] = useState(false)
  const total = days.reduce((n, d) => n + d.answered, 0)

  const { max, step } = scaleFor(Math.max(0, ...days.map((d) => d.answered)))
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const band = innerW / days.length
  const colW = Math.min(MAX_COL, band - 4)
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step)
  const hovered = hover === undefined ? undefined : days[hover]

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-4 text-xs">
        <ul className="text-muted flex gap-4" aria-label="Legend">
          <li className="flex items-center gap-1.5">
            <span className="bg-accent inline-block size-2.5 rounded-sm" aria-hidden="true" />
            Correct
          </li>
          <li className="flex items-center gap-1.5">
            <span className="bg-muted/60 inline-block size-2.5 rounded-sm" aria-hidden="true" />
            Missed
          </li>
        </ul>
        <button
          type="button"
          className="text-accent hover:underline"
          onClick={() => setAsTable((t) => !t)}
          aria-pressed={asTable}
        >
          {asTable ? 'Show chart' : 'Show as table'}
        </button>
      </div>

      {total === 0 && !asTable ? (
        <p className="text-muted grid h-[220px] place-items-center text-sm">
          No answers in the last 30 days yet.
        </p>
      ) : asTable ? (
        <ActivityTable days={days} />
      ) : (
        <div className="relative mt-2" onMouseLeave={() => setHover(undefined)}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full"
            role="img"
            aria-label={`${total} questions answered in the last 30 days. Use "Show as table" for the numbers per day.`}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={W - PAD.right}
                  y1={y(t)}
                  y2={y(t)}
                  className="stroke-line"
                  strokeWidth={1}
                />
                <text
                  x={PAD.left - 6}
                  y={y(t)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted font-mono text-[10px]"
                >
                  {t}
                </text>
              </g>
            ))}

            {days.map((d, i) => {
              const x = PAD.left + i * band + (band - colW) / 2
              const missed = d.answered - d.correct
              const correctTop = y(d.correct)
              const correctH = PAD.top + innerH - correctTop
              // Missed sits on top, separated from correct by a 2px gap.
              const missedH = Math.max(0, y(0) - y(missed) - (d.correct > 0 ? GAP : 0))
              const missedTop = correctTop - (d.correct > 0 ? GAP : 0) - missedH
              const dim = hover !== undefined && hover !== i
              return (
                <g key={d.day} opacity={dim ? 0.45 : 1}>
                  {d.correct > 0 && (
                    <path
                      d={
                        missed > 0
                          ? `M${x},${correctTop}h${colW}v${correctH}h${-colW}Z`
                          : topRounded(x, correctTop, colW, correctH, 4)
                      }
                      className="fill-accent"
                    />
                  )}
                  {missed > 0 && missedH > 0 && (
                    <path
                      d={topRounded(x, missedTop, colW, missedH, 4)}
                      className="fill-muted/60"
                    />
                  )}
                  {/* Hit target: the whole band, taller and wider than the column. */}
                  <rect
                    x={PAD.left + i * band}
                    y={PAD.top}
                    width={band}
                    height={innerH}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                  />
                </g>
              )
            })}

            {days.map((d, i) =>
              i % 7 === days.length % 7 || i === days.length - 1 ? (
                <text
                  key={d.day}
                  x={PAD.left + i * band + band / 2}
                  y={H - 6}
                  textAnchor="middle"
                  className="fill-muted text-[10px]"
                >
                  {i === days.length - 1 ? 'Today' : shortDay(d.day)}
                </text>
              ) : null,
            )}
          </svg>

          {hovered && hover !== undefined && (
            <div
              className="bg-bg-raised border-line pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border px-3 py-2 text-xs shadow-lg"
              style={{ left: `${((PAD.left + (hover + 0.5) * band) / W) * 100}%` }}
            >
              <p className="font-semibold">{shortDay(hovered.day)}</p>
              {hovered.answered === 0 ? (
                <p className="text-muted">No answers</p>
              ) : (
                <>
                  <p>
                    {hovered.correct} correct · {hovered.answered - hovered.correct} missed
                  </p>
                  <p className="text-muted">
                    {Math.round((hovered.correct / hovered.answered) * 100)}% accuracy
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ActivityTable({ days }: { days: readonly DayActivity[] }) {
  const played = days.filter((d) => d.answered > 0).reverse()
  return (
    <div className="mt-2 max-h-[200px] overflow-y-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">Questions answered per day, newest first</caption>
        <thead className="text-muted text-left text-xs">
          <tr>
            <th className="py-1 font-medium">Day</th>
            <th className="py-1 text-right font-medium">Answered</th>
            <th className="py-1 text-right font-medium">Correct</th>
            <th className="py-1 text-right font-medium">Accuracy</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {played.length === 0 ? (
            <tr>
              <td colSpan={4} className="text-muted py-2 font-sans">
                No answers in the last 30 days yet.
              </td>
            </tr>
          ) : (
            played.map((d) => (
              <tr key={d.day} className="border-line border-t">
                <td className="py-1 font-sans">{shortDay(d.day)}</td>
                <td className="py-1 text-right">{d.answered}</td>
                <td className="py-1 text-right">{d.correct}</td>
                <td className="py-1 text-right">{Math.round((d.correct / d.answered) * 100)}%</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
