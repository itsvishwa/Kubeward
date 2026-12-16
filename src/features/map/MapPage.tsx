/**
 * MapPage: the Campaign hub, laid out like a game's world screen.
 *
 * Top to bottom:
 *   1. the title, centred, with a HUD bar under it: rank and XP, day streak
 *      and reviews due,
 *   2. the world map, centred and as wide as the page,
 *   3. the mission briefing for the selected region: its domain, exam weight
 *      and mastery on the left, and its three stages (two levels and the
 *      boss) side by side as a path on the right.
 *
 * Picking an island scrolls the briefing into view, so the player sees what
 * they picked without hunting for it.
 */
import { useMemo, useRef, useState } from 'react'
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
import { rankFor } from '@/engine/ranks'
import { displayedStreak } from '@/engine/streak'
import { LEVEL_NUMBERS, type LevelNumber } from '@/features/level/levels'
import { useProgress } from '@/store/progressStore'
import { ArrowRightIcon, FlameIcon, LockIcon, RepeatIcon, SkullIcon } from '@/ui/icons'
import { RankEmblem } from '@/ui/RankBadge'
import { Ring } from '@/ui/Ring'
import { WorldMap, type IslandState } from './WorldMap'

const LEVEL_NAMES = { 1: 'Survey', 2: 'Deep Dive', 3: 'Boss Incident' } as const

/**
 * Text in a region's colour, readable in both themes: the colour is mixed
 * towards the text colour (light in dark mode, dark in light mode).
 */
const REGION_INK = 'color-mix(in oklab, var(--region) var(--region-ink-mix), var(--text))'

const fmt = (n: number) => n.toLocaleString('en-US')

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
  const briefingRef = useRef<HTMLElement>(null)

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

  /** Select a region and bring its briefing on screen. */
  function selectRegion(id: DomainId) {
    setSelected(id)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Wait a frame so the briefing shows the new region before scrolling.
    requestAnimationFrame(() =>
      briefingRef.current?.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: 'nearest',
      }),
    )
  }

  return (
    <div className="flex flex-col items-center">
      <section className="flex flex-col items-center text-center">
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
        <p className="text-muted mt-4 max-w-2xl text-lg leading-relaxed">
          Five regions, one for each CKA domain. Recall the commands, flags and paths the exam
          expects, then beat the incident guarding each region.
        </p>
        <Hud xp={save.xp} streak={streak} due={due} />
      </section>

      <div className="mt-8 w-full max-w-[76rem]">
        <WorldMap islands={islands} selected={selected} onSelect={selectRegion} />
      </div>

      <Briefing
        ref={briefingRef}
        island={islands.find((i) => i.region.id === selected)!}
        save={save}
      />
    </div>
  )
}

/**
 * The HUD bar under the title: rank with an XP bar, day streak and reviews
 * due, in one glass strip with bracket corners like a game overlay.
 */
function Hud({ xp, streak, due }: { xp: number; streak: number; due: number }) {
  const { rank, next, progress } = rankFor(xp)
  return (
    <div className="hud-frame border-line bg-surface/70 relative mt-8 flex items-stretch rounded-2xl border backdrop-blur-md">
      <div className="flex items-center gap-4 px-6 py-4">
        <RankEmblem className="size-11" />
        <div className="w-56 text-left">
          <p className="text-muted text-xs font-semibold tracking-widest uppercase">Rank</p>
          <p className="text-xl font-bold">{rank.name}</p>
          <span
            role="progressbar"
            aria-label={`Progress to ${next?.name ?? 'top rank'}`}
            aria-valuenow={Math.round(progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="bg-line/70 mt-2 block h-1.5 overflow-hidden rounded-full"
          >
            <span
              className="from-accent-2 to-accent block h-full rounded-full bg-gradient-to-r"
              style={{ width: `${Math.max(progress * 100, 2)}%` }}
            />
          </span>
          <p className="text-muted mt-1 font-mono text-xs">
            {next ? `${fmt(xp)} / ${fmt(next.minXp)} XP` : `${fmt(xp)} XP · top rank`}
          </p>
        </div>
      </div>
      <div className="border-line flex items-center gap-3 border-l px-6 py-4">
        <FlameIcon className="size-8" />
        <div className="text-left">
          <p className="font-mono text-2xl font-bold">{streak}</p>
          <p className="text-muted text-sm">day streak</p>
        </div>
      </div>
      <Link
        to="/review"
        className="border-line hover:bg-danger/10 flex items-center gap-3 rounded-r-2xl border-l px-6 py-4 transition"
      >
        <RepeatIcon className="text-danger size-8" />
        <div className="text-left">
          <p className="font-mono text-2xl font-bold">{due}</p>
          <p className="text-muted text-sm">due for review</p>
        </div>
      </Link>
    </div>
  )
}

/** The mission briefing for the selected region, under the map. */
function Briefing({
  ref,
  island,
  save,
}: {
  ref: React.Ref<HTMLElement>
  island: IslandState
  save: SaveData
}) {
  const { region, unlocked, mastery } = island

  return (
    <section
      ref={ref}
      aria-labelledby="region-title"
      className="hud-frame border-line bg-surface/80 relative mt-8 w-full max-w-[76rem] scroll-mb-8 overflow-hidden rounded-3xl border p-8 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.5)] backdrop-blur-md"
      style={{ ['--region' as string]: region.color }}
    >
      <div
        aria-hidden="true"
        className="absolute -top-32 -left-24 h-72 w-72 rounded-full opacity-20 blur-3xl"
        style={{ background: 'var(--region)' }}
      />
      <div className="relative grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:items-center">
        <div>
          <p
            className="text-xs font-bold tracking-[0.25em] uppercase"
            style={{ color: REGION_INK }}
          >
            Mission briefing
          </p>
          <h2 id="region-title" className="mt-2 text-4xl font-bold tracking-tight">
            {region.name}
          </h2>
          <p className="text-muted mt-1 text-sm">{region.domain}</p>
          <p className="mt-3 italic">{region.tagline}</p>

          <dl className="mt-6 flex items-center gap-6">
            <div>
              <dt className="text-muted text-xs tracking-widest uppercase">Exam weight</dt>
              <dd className="mt-1.5">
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
            {/* Term before value in the markup; shown ring-first with flex-row-reverse. */}
            <div className="flex flex-row-reverse items-center gap-3">
              <dt className="text-muted text-xs tracking-widest uppercase">Mastered</dt>
              <dd>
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
        </div>

        <div>
          <ol className="grid grid-cols-3 gap-4" aria-label="Stages">
            {LEVEL_NUMBERS.map((n) => (
              <li key={n} className="relative flex">
                {n > 1 && <Connector reached={isLevelUnlocked(region, n, save)} />}
                <StageCard region={region} n={n} save={save} />
              </li>
            ))}
          </ol>
          <p className="text-muted mt-4 text-center text-sm">
            Clear a stage with 70% to open the next one.
          </p>
        </div>
      </div>
    </section>
  )
}

/** The dashed link between two stages, lit once the next stage is open. */
function Connector({ reached }: { reached: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="absolute top-1/2 -left-4 w-4 border-t-2 border-dashed"
      style={{ borderColor: reached ? 'var(--region)' : 'var(--line)' }}
    />
  )
}

/** Three stars, filled up to `stars`, read out as "n of 3 stars". */
function Stars({ stars }: { stars: number }) {
  return (
    <span role="img" aria-label={`${stars} of 3 stars`} className="text-xl tracking-wider">
      {[1, 2, 3].map((s) => (
        <span key={s} aria-hidden="true" className={s <= stars ? 'text-warning' : 'text-line'}>
          ★
        </span>
      ))}
    </span>
  )
}

/** One stage of the selected region: a card that starts it when it's open. */
function StageCard({ region, n, save }: { region: Region; n: LevelNumber; save: SaveData }) {
  const open = isLevelUnlocked(region, n, save)
  const record = save.levels[levelKey(region.id, n)]
  const stars = record?.bestStars ?? 0
  const cleared = Boolean(record?.cleared)
  const played = (record?.plays ?? 0) > 0
  const boss = n === 3

  const head = (
    <>
      <span className="text-muted font-mono text-xs tracking-widest uppercase">
        {boss ? 'Boss stage' : `Stage 0${n}`}
      </span>
      <span
        className="mt-1 block text-lg font-semibold"
        style={boss && open ? { color: REGION_INK } : {}}
      >
        {LEVEL_NAMES[n]}
      </span>
    </>
  )
  const base = 'flex w-full flex-col rounded-2xl px-5 py-4 min-h-40'

  if (!open) {
    return (
      <div className={`${base} border-line text-muted border border-dashed`}>
        {head}
        {boss && (
          <span className="mt-1 flex items-center gap-1.5 text-sm">
            <SkullIcon /> {region.boss}
          </span>
        )}
        <span className="mt-auto flex items-center gap-1.5 pt-3 text-xs font-bold tracking-wider uppercase">
          <LockIcon /> Locked
        </span>
      </div>
    )
  }

  if (boss) {
    return (
      <Link
        to={`/play/${region.id}/${n}`}
        aria-label={`Boss stage: ${region.boss}. ${cleared ? 'Rematch' : 'Start boss'}`}
        className={`${base} group border-2 transition hover:-translate-y-0.5`}
        style={{
          borderColor: 'color-mix(in oklab, var(--region) 70%, transparent)',
          background: 'color-mix(in oklab, var(--region) 10%, transparent)',
          boxShadow: '0 0 32px -10px var(--region)',
        }}
      >
        {head}
        <span className="mt-1 flex items-center gap-1.5 text-sm">
          <SkullIcon className="text-muted" /> {region.boss}
        </span>
        <span className="mt-auto flex items-end justify-between gap-3 pt-3">
          <span className="text-muted font-mono text-xs">
            {cleared ? 'Defeated' : 'HP 100%'} · {stars}/3 ★
          </span>
          <span
            className="shrink-0 rounded-lg px-3 py-2 text-xs font-bold tracking-wider whitespace-nowrap uppercase transition group-hover:brightness-110"
            style={{ background: 'var(--region)', color: '#060a1a' }}
          >
            {cleared ? 'Rematch' : 'Fight'}
          </span>
        </span>
      </Link>
    )
  }

  return (
    <Link
      to={`/play/${region.id}/${n}`}
      className={`${base} border-line bg-bg/30 hover:bg-surface-2 group border transition hover:-translate-y-0.5 hover:border-[var(--region)]`}
    >
      {head}
      <Stars stars={stars} />
      <span className="mt-auto flex justify-end pt-3">
        {cleared ? (
          <span className="bg-success/15 text-success rounded-full px-3 py-1 text-xs font-bold tracking-wider uppercase">
            Cleared
          </span>
        ) : (
          <span
            className="flex items-center gap-1.5 text-sm font-bold tracking-wider whitespace-nowrap uppercase"
            style={{ color: REGION_INK }}
          >
            {played ? 'Retry' : 'Play'} <ArrowRightIcon />
          </span>
        )}
      </span>
    </Link>
  )
}
