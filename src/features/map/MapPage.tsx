/**
 * MapPage: the Campaign hub.
 *
 * Top: the headline, with rank, streak and reviews due as three stat cards.
 * Left: the world map. Right: the selected region's details: exam weight,
 * mastery, and its three level cards (stars, status and how to start).
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { QUESTIONS } from '@/content/bank'
import { describeUnlock, REGIONS, type DomainId, type Region } from '@/content/regions'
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
import { LEVEL_NUMBERS, type LevelNumber } from '@/features/level/levels'
import { useProgress } from '@/store/progressStore'
import { ArrowRightIcon, FlameIcon, LockIcon, RepeatIcon, SkullIcon } from '@/ui/icons'
import { Panel } from '@/ui/Panel'
import { RankBadge } from '@/ui/RankBadge'
import { Ring } from '@/ui/Ring'
import { WorldMap, type IslandState } from './WorldMap'

const LEVEL_NAMES = { 1: 'Survey', 2: 'Deep Dive', 3: 'Boss Incident' } as const

/**
 * Text in a region's colour, readable in both themes: the colour is mixed
 * towards the text colour (light in dark mode, dark in light mode).
 */
const REGION_INK = 'color-mix(in oklab, var(--region) var(--region-ink-mix), var(--text))'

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
      <section className="flex flex-col gap-8 xl:flex-row xl:items-center xl:justify-between xl:gap-10">
        <div className="max-w-3xl">
          <p className="text-muted font-mono text-base">
            <span className="text-accent" aria-hidden="true">
              ${' '}
            </span>
            kubectl get regions
          </p>
          <h1 className="mt-3 text-6xl font-bold tracking-tight">
            Keep the{' '}
            <span className="from-accent to-accent-2 bg-gradient-to-r bg-clip-text text-transparent">
              cluster alive.
            </span>
          </h1>
          <p className="text-muted mt-5 text-lg leading-relaxed">
            Five regions, one for each CKA domain. Recall the commands, flags and paths the exam
            expects, then beat the incident guarding each region.
          </p>
        </div>

        <div className="flex shrink-0 items-stretch gap-4">
          <RankBadge xp={save.xp} />
          <Panel className="flex w-44 flex-col items-center justify-center text-center">
            <FlameIcon className="size-9" />
            <span className="mt-2 font-mono text-3xl font-bold">{streak}</span>
            <span className="text-muted text-sm">day streak</span>
          </Panel>
          <Link
            to="/review"
            className="border-line bg-surface/80 hover:border-danger/60 flex w-44 flex-col items-center justify-center rounded-2xl border p-5 text-center shadow-[0_8px_30px_-12px_rgb(0_0_0/0.5)] backdrop-blur-md transition"
          >
            <RepeatIcon className="text-danger size-9" />
            <span className="mt-2 font-mono text-3xl font-bold">{due}</span>
            <span className="text-muted text-sm">due for review</span>
          </Link>
        </div>
      </section>

      <div className="mt-10 grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_clamp(380px,28vw,430px)]">
        <WorldMap islands={islands} selected={selected} onSelect={setSelected} />
        <RegionPanel island={islands.find((i) => i.region.id === selected)!} save={save} />
      </div>
    </div>
  )
}

/** Details and level cards for the selected region. */
function RegionPanel({ island, save }: { island: IslandState; save: SaveData }) {
  const { region, unlocked, mastery } = island

  return (
    <Panel
      as="section"
      aria-labelledby="region-title"
      className="relative overflow-hidden p-7"
      style={{ ['--region' as string]: region.color }}
    >
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 h-56 w-56 rounded-full opacity-25 blur-3xl"
        style={{ background: 'var(--region)' }}
      />
      <div className="relative">
        <p className="text-muted text-xs font-semibold tracking-widest uppercase">
          {region.domain}
        </p>
        <h2 id="region-title" className="mt-2 text-3xl font-bold tracking-tight">
          {region.name}
        </h2>
        <p className="text-muted mt-2 italic">{region.tagline}</p>

        <dl className="mt-6 grid grid-cols-2 gap-4">
          <div className="border-line bg-bg/30 flex flex-col items-center justify-center rounded-xl border p-4 text-center">
            <dt className="text-muted text-xs tracking-widest uppercase">Exam weight</dt>
            <dd className="mt-3">
              <span
                className="rounded-lg px-3 py-1 font-mono text-xl font-bold"
                style={{
                  background: 'color-mix(in oklab, var(--region) 16%, transparent)',
                  color: REGION_INK,
                }}
              >
                {region.weight}%
              </span>
            </dd>
          </div>
          <div className="border-line bg-bg/30 flex flex-col items-center justify-center rounded-xl border p-4 text-center">
            <dt className="text-muted text-xs tracking-widest uppercase">Mastered</dt>
            <dd className="mt-2">
              <Ring value={mastery} size={58} thickness={4} color="var(--region)">
                <span className="font-mono text-sm font-bold">{Math.round(mastery * 100)}%</span>
              </Ring>
            </dd>
          </div>
        </dl>

        {!unlocked && (
          <p className="border-line text-muted mt-5 flex items-center gap-2 rounded-xl border p-3 text-sm">
            <LockIcon /> {describeUnlock(region.unlock)}.
          </p>
        )}

        <ol className="mt-6 grid gap-3" aria-label="Levels">
          {LEVEL_NUMBERS.map((n) => (
            <li key={n}>
              <LevelCard region={region} n={n} save={save} />
            </li>
          ))}
        </ol>
        <p className="border-line text-muted mt-6 border-t pt-4 text-sm">
          Clear a level with 70% to open the next one.
        </p>
      </div>
    </Panel>
  )
}

/** Three stars, filled up to `stars`, read out as "n of 3 stars". */
function Stars({ stars }: { stars: number }) {
  return (
    <span role="img" aria-label={`${stars} of 3 stars`} className="text-lg tracking-wider">
      {[1, 2, 3].map((s) => (
        <span key={s} aria-hidden="true" className={s <= stars ? 'text-warning' : 'text-line'}>
          ★
        </span>
      ))}
    </span>
  )
}

/** One level of the selected region: a card that starts the level when it's open. */
function LevelCard({ region, n, save }: { region: Region; n: LevelNumber; save: SaveData }) {
  const open = isLevelUnlocked(region, n, save)
  const record = save.levels[levelKey(region.id, n)]
  const stars = record?.bestStars ?? 0
  const cleared = Boolean(record?.cleared)
  const played = (record?.plays ?? 0) > 0
  const boss = n === 3

  const title = (
    <span
      className="block text-lg font-semibold whitespace-nowrap"
      style={boss && open ? { color: REGION_INK } : {}}
    >
      Level {n}: {LEVEL_NAMES[n]}
    </span>
  )

  if (!open) {
    return (
      <div className="border-line text-muted flex items-center justify-between gap-4 rounded-xl border border-dashed px-5 py-4">
        <span>
          {title}
          {boss && <span className="mt-1 block text-sm">{region.boss}</span>}
        </span>
        <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase">
          <LockIcon /> Locked
        </span>
      </div>
    )
  }

  if (boss) {
    return (
      <Link
        to={`/play/${region.id}/${n}`}
        className="group flex items-center justify-between gap-4 rounded-xl border-2 px-5 py-4 transition"
        style={{
          borderColor: 'color-mix(in oklab, var(--region) 70%, transparent)',
          background: 'color-mix(in oklab, var(--region) 8%, transparent)',
          boxShadow: '0 0 28px -10px var(--region)',
        }}
      >
        <span className="min-w-0">
          {title}
          <span className="mt-1 flex items-center gap-1.5">
            <SkullIcon className="text-muted" /> {region.boss}
          </span>
          <span className="text-muted mt-1 flex items-center gap-3 font-mono text-sm">
            <span>
              {stars}/3 <span className="text-warning">★</span>
              <span className="sr-only"> stars</span>
            </span>
            <span>{cleared ? 'Defeated' : 'HP: 100%'}</span>
          </span>
        </span>
        <span
          className="shrink-0 rounded-lg px-3.5 py-2.5 text-sm font-bold tracking-wider whitespace-nowrap uppercase transition group-hover:brightness-110"
          style={{ background: 'var(--region)', color: '#060a1a' }}
        >
          {cleared ? 'Rematch' : 'Start boss'}
        </span>
      </Link>
    )
  }

  return (
    <Link
      to={`/play/${region.id}/${n}`}
      className="border-line bg-bg/30 hover:bg-surface-2 group flex items-center justify-between gap-4 rounded-xl border px-5 py-4 transition hover:border-[var(--region)]"
    >
      <span>
        {title}
        <Stars stars={stars} />
      </span>
      {cleared ? (
        <span className="bg-success/15 text-success shrink-0 rounded-full px-3 py-1 text-xs font-bold tracking-wider uppercase">
          Completed
        </span>
      ) : (
        <span
          className="flex shrink-0 items-center gap-1.5 text-sm font-bold tracking-wider whitespace-nowrap uppercase"
          style={{ color: REGION_INK }}
        >
          {played ? 'Retry level' : 'Start level'} <ArrowRightIcon />
        </span>
      )}
    </Link>
  )
}
