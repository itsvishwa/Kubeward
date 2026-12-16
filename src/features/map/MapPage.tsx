/**
 * MapPage: the Campaign hub.
 *
 * Left: the illustrated world map. Right: the selected region's details: exam
 * weight, mastery, and its three levels with stars and lock state. The header
 * strip shows rank, streak and how many questions are due for review.
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { QUESTIONS } from '@/content/bank'
import { describeUnlock, REGIONS, type DomainId } from '@/content/regions'
import { toDay } from '@/engine/dates'
import { reviewQueue } from '@/engine/leitner'
import { domainMastery } from '@/engine/mastery'
import {
  isLevelUnlocked,
  isRegionUnlocked,
  levelKey,
  regionStars,
  type SaveData,
} from '@/engine/progress'
import { displayedStreak } from '@/engine/streak'
import { LEVEL_NUMBERS } from '@/features/level/levels'
import { useProgress } from '@/store/progressStore'
import { LockIcon } from '@/ui/icons'
import { Panel } from '@/ui/Panel'
import { RankBadge } from '@/ui/RankBadge'
import { WorldMap, type IslandState } from './WorldMap'

const LEVEL_NAMES = { 1: 'Survey', 2: 'Deep Dive', 3: 'Boss Incident' } as const

/** Default selection: the first unlocked region that isn't finished yet. */
function suggestedRegion(save: SaveData): DomainId {
  const next = REGIONS.find(
    (r) => isRegionUnlocked(r, save) && !save.levels[levelKey(r.id, 3)]?.cleared,
  )
  return (next ?? REGIONS[0]!).id
}

export function MapPage() {
  const save = useProgress((s) => s.save)
  const [selected, setSelected] = useState<DomainId>(() => suggestedRegion(save))

  const islands: IslandState[] = useMemo(
    () =>
      REGIONS.map((region) => ({
        region,
        unlocked: isRegionUnlocked(region, save),
        stars: regionStars(region.id, save),
        mastery: domainMastery(QUESTIONS, region.id, save.items),
      })),
    [save],
  )
  const today = toDay()
  const due = reviewQueue(save.items, today, Infinity).length
  const streak = displayedStreak(save.streak, today)

  return (
    <div>
      <section className="flex items-end justify-between gap-8">
        <div className="max-w-2xl">
          <p className="text-accent font-mono text-xs tracking-widest uppercase">
            kubectl get regions
          </p>
          <h1 className="mt-3 text-5xl font-semibold tracking-tight">
            Keep the cluster{' '}
            <span className="from-accent to-accent-2 bg-gradient-to-r bg-clip-text text-transparent">
              alive.
            </span>
          </h1>
          <p className="text-muted mt-4 text-lg">
            Sail the five regions of the CKA exam. Clear levels by recalling commands, flags, paths
            and procedures, then face the incident waiting at the end of each region.
          </p>
        </div>

        <div className="flex shrink-0 items-stretch gap-3">
          <RankBadge xp={save.xp} />
          <Panel className="flex flex-col justify-center px-4 py-3 text-center">
            <span className="text-2xl" aria-hidden="true">
              🔥
            </span>
            <span className="font-mono text-sm font-semibold">{streak}</span>
            <span className="text-muted text-xs">day streak</span>
          </Panel>
          <Link
            to="/review"
            className="border-line bg-surface/80 hover:border-accent/60 flex flex-col justify-center rounded-2xl border px-4 py-3 text-center transition"
          >
            <span className="text-2xl" aria-hidden="true">
              🔁
            </span>
            <span className="font-mono text-sm font-semibold">{due}</span>
            <span className="text-muted text-xs">due for review</span>
          </Link>
        </div>
      </section>

      <div className="mt-8 grid grid-cols-[1fr_340px] gap-6">
        <WorldMap islands={islands} selected={selected} onSelect={setSelected} />
        <RegionPanel island={islands.find((i) => i.region.id === selected)!} save={save} />
      </div>
    </div>
  )
}

/** Details and level list for the selected region. */
function RegionPanel({ island, save }: { island: IslandState; save: SaveData }) {
  const { region, unlocked, mastery } = island

  return (
    <Panel
      as="section"
      aria-labelledby="region-title"
      className="relative overflow-hidden"
      style={{ ['--region' as string]: region.color }}
    >
      <div
        aria-hidden="true"
        className="absolute -top-20 -right-20 h-48 w-48 rounded-full opacity-30 blur-3xl"
        style={{ background: 'var(--region)' }}
      />
      <div className="relative">
        <p className="text-muted text-xs">{region.domain}</p>
        <h2 id="region-title" className="mt-1 text-2xl font-semibold tracking-tight">
          {region.name}
        </h2>
        <p className="text-muted mt-2 text-sm">{region.tagline}</p>

        <dl className="mt-5 grid grid-cols-2 gap-3">
          <div className="bg-surface-2/60 rounded-xl p-3">
            <dt className="text-muted text-xs">Exam weight</dt>
            <dd className="font-mono text-lg font-semibold">{region.weight}%</dd>
          </div>
          <div className="bg-surface-2/60 rounded-xl p-3">
            <dt className="text-muted text-xs">Mastered</dt>
            <dd className="font-mono text-lg font-semibold">{Math.round(mastery * 100)}%</dd>
          </div>
        </dl>

        {!unlocked && (
          <p className="border-line text-muted mt-5 flex items-center gap-2 rounded-xl border p-3 text-sm">
            <LockIcon /> {describeUnlock(region.unlock)}.
          </p>
        )}

        <ol className="mt-5 grid gap-2" aria-label="Levels">
          {LEVEL_NUMBERS.map((n) => {
            const open = isLevelUnlocked(region, n, save)
            const stars = save.levels[levelKey(region.id, n)]?.bestStars ?? 0
            const boss = n === 3
            const name = boss ? region.boss : LEVEL_NAMES[n]
            const content = (
              <>
                <span className="min-w-0">
                  <span className="text-muted block text-xs">
                    {boss ? 'Boss Incident' : `Level ${n}`}
                  </span>
                  <span
                    className="block truncate font-medium"
                    style={boss && open ? { color: 'var(--region)' } : undefined}
                  >
                    {name}
                  </span>
                </span>
                <span className="ml-auto shrink-0">
                  {open ? (
                    <span aria-label={`${stars} of 3 stars`}>
                      {[1, 2, 3].map((s) => (
                        <span
                          key={s}
                          aria-hidden="true"
                          className={s <= stars ? 'text-warning' : 'text-line'}
                        >
                          ★
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="text-muted" aria-label="Locked">
                      <LockIcon />
                    </span>
                  )}
                </span>
              </>
            )
            return (
              <li key={n}>
                {open ? (
                  <Link
                    to={`/play/${region.id}/${n}`}
                    aria-label={`Play ${boss ? 'boss' : `level ${n}`}: ${name}`}
                    className="border-line hover:bg-surface-2 flex items-center gap-3 rounded-xl border px-4 py-3 transition hover:border-[var(--region)]"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="border-line flex items-center gap-3 rounded-xl border border-dashed px-4 py-3 opacity-60">
                    {content}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        <p className="text-muted mt-4 text-xs">Clear a level with 70% to open the next one.</p>
      </div>
    </Panel>
  )
}
