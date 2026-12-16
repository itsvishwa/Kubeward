/**
 * MapPage: the Campaign hub, laid out like a game's world screen, and told
 * as a story (docs/STORY.md): five monsters hold the five regions, and the
 * player attacks them stage by stage to take the cluster back.
 *
 * Top to bottom:
 *   1. the title, centred, with a HUD bar under it: rank and XP, day streak
 *      and reviews due,
 *   2. the world map, centred and as wide as the page,
 *   3. the mission briefing for the selected region: its story, exam weight
 *      and mastery on the left, and its three stages (Scout, Raid, Boss) side
 *      by side as a path on the right,
 *   4. the final battle: the real CKA exam, which opens once every region is
 *      freed.
 *
 * Picking an island scrolls the briefing into view, so the player sees what
 * they picked without hunting for it. On a first visit the welcome guide
 * tells the story before anything else.
 */
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { QUESTIONS } from '@/content/bank'
import { describeUnlock, REGIONS, type DomainId, type Region } from '@/content/regions'
import { toDay } from '@/engine/dates'
import { reviewQueue } from '@/engine/leitner'
import { domainMastery, readiness } from '@/engine/mastery'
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
import { WelcomeGuide } from '@/features/welcome/WelcomeGuide'
import { useProgress } from '@/store/progressStore'
import { useSettings } from '@/store/settingsStore'
import { ArrowRightIcon, FlameIcon, LockIcon, RepeatIcon, SkullIcon } from '@/ui/icons'
import { RankEmblem } from '@/ui/RankBadge'
import { Ring } from '@/ui/Ring'
import { WorldMap, type IslandState } from './WorldMap'

/** Story names of the three stages of an attack. */
const LEVEL_NAMES = { 1: 'Scout', 2: 'Raid', 3: 'Boss battle' } as const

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
  const seenWelcome = useSettings((s) => s.seenWelcome)
  const setSeenWelcome = useSettings((s) => s.setSeenWelcome)

  const islands: IslandState[] = useMemo(
    () =>
      REGIONS.map((region) => ({
        region,
        unlocked: isRegionUnlocked(region, save),
        stars: regionStars(region.id, save),
        mastery: domainMastery(QUESTIONS, region.id, save.items),
        freed: Boolean(save.levels[levelKey(region.id, 3)]?.cleared),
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
          Take back{' '}
          <span className="from-accent to-accent-2 bg-gradient-to-r bg-clip-text text-transparent">
            the cluster.
          </span>
        </h1>
        <p className="text-muted mt-4 max-w-3xl text-lg leading-relaxed">
          Five monsters have taken over your cluster. Win quizzes to attack them, free the regions
          one by one, and get ready for the final battle: the real CKA exam.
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

      <FinalBattle islands={islands} save={save} />

      {!seenWelcome && <WelcomeGuide onClose={() => setSeenWelcome(true)} />}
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
          <p className="mt-3 leading-relaxed">{region.story}</p>
          <p className="mt-3 flex items-center gap-2 text-sm font-semibold">
            {island.freed ? (
              <span className="text-success">✓ Freed. You beat {region.boss}.</span>
            ) : (
              <>
                <SkullIcon className="text-muted" />
                <span>Held by {region.boss}</span>
              </>
            )}
          </p>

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
            Score 70% in a stage to open the next one.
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
        {boss ? 'Stage 03 · Boss' : `Stage 0${n}`}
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
        aria-label={`Boss battle: ${region.boss}. ${cleared ? 'Rematch' : 'Attack'}`}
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
            {cleared ? 'Rematch' : 'Attack'}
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
            {played ? 'Attack again' : 'Attack'} <ArrowRightIcon />
          </span>
        )}
      </span>
    </Link>
  )
}

/** Exam readiness (%) at which the game tells a player to book the real exam. */
const EXAM_READY_AT = 80

/**
 * The final battle: the real CKA exam. It stays sealed until every region is
 * freed. Freeing the regions means the player has seen everything; the
 * readiness score says how much they remember, so the game only says "book
 * your exam" once that is high too, and points to the Stats page either way.
 */
function FinalBattle({ islands, save }: { islands: IslandState[]; save: SaveData }) {
  const freed = islands.filter((i) => i.freed).length
  const open = freed === islands.length
  const score = Math.round(readiness(QUESTIONS, save.items) * 100)
  const ready = open && score >= EXAM_READY_AT

  return (
    <section
      aria-labelledby="final-title"
      className="hud-frame border-line bg-surface/80 relative mt-8 mb-4 w-full max-w-[76rem] overflow-hidden rounded-3xl border p-8 backdrop-blur-md"
      style={{ ['--region' as string]: '#f5c451' }}
    >
      <div
        aria-hidden="true"
        className="absolute -right-24 -bottom-32 h-72 w-72 rounded-full opacity-20 blur-3xl"
        style={{ background: 'var(--region)' }}
      />
      <div className="relative flex items-center justify-between gap-8">
        <div className="max-w-2xl">
          <p
            className="text-xs font-bold tracking-[0.25em] uppercase"
            style={{ color: REGION_INK }}
          >
            Final battle
          </p>
          <h2 id="final-title" className="mt-2 text-3xl font-bold tracking-tight">
            The CKA exam
          </h2>
          <p className="mt-3 leading-relaxed">
            {ready
              ? 'Every region is free, and you remember what you learned. You are ready for the real fight. Book your CKA exam, and go win it!'
              : open
                ? `Every region is free! Keep reviewing until you are ${EXAM_READY_AT}% exam ready, then book your CKA exam.`
                : 'This is the real fight. When all five regions are free, you will know everything the exam asks you to remember.'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-8">
          <dl className="flex items-center gap-8">
            <div className="flex flex-col items-center">
              <dt className="text-muted order-2 mt-2 text-xs tracking-widest uppercase">
                Regions freed
              </dt>
              <dd className="font-mono text-3xl font-bold">
                {freed}/{islands.length}
              </dd>
            </div>
            <div className="flex flex-col items-center">
              <dt className="text-muted order-2 mt-2 text-xs tracking-widest uppercase">
                Exam ready
              </dt>
              <dd>
                <Ring value={score / 100} size={72} thickness={5} color="var(--region)">
                  <span className="font-mono text-base font-bold">{score}%</span>
                </Ring>
              </dd>
            </div>
          </dl>
          {open ? (
            <Link
              to="/stats"
              className="rounded-xl px-5 py-3 text-sm font-bold tracking-wider whitespace-nowrap uppercase transition hover:brightness-110"
              style={{ background: 'var(--region)', color: '#060a1a' }}
            >
              {ready ? 'Check your readiness' : 'See what to review'}
            </Link>
          ) : (
            <span className="text-muted flex items-center gap-1.5 text-xs font-bold tracking-wider whitespace-nowrap uppercase">
              <LockIcon /> Sealed
            </span>
          )}
        </div>
      </div>
    </section>
  )
}
