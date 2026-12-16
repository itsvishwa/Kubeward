/**
 * LevelPage: plays one campaign level (route `/play/:domain/:level`).
 *
 * Validates the route, refuses locked levels (they can still be reached by
 * typing the URL), builds a freshly shuffled level per attempt, and hands it
 * to SessionRunner. Retry bumps the attempt number, which remounts the runner.
 */
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { NotFound } from '@/app/NotFound'
import { describeUnlock, getRegion, REGIONS, type DomainId } from '@/content/regions'
import { isLevelUnlocked, isRegionUnlocked } from '@/engine/progress'
import { useProgress } from '@/store/progressStore'
import { LockIcon } from '@/ui/icons'
import { Panel } from '@/ui/Panel'
import { buildLevel, parseLevelNumber, type LevelNumber } from './levels'
import { SessionRunner } from './SessionRunner'

function isDomainId(value: string | undefined): value is DomainId {
  return REGIONS.some((r) => r.id === value)
}

export function LevelPage() {
  const params = useParams()
  const levelNumber = parseLevelNumber(params.level)
  const save = useProgress((s) => s.save)
  const [attempt, setAttempt] = useState(0)

  if (!isDomainId(params.domain) || !levelNumber) return <NotFound />
  const region = getRegion(params.domain)

  // Checked once per attempt: finishing a level must not lock the results screen.
  if (attempt === 0 && !isLevelUnlocked(region, levelNumber, save)) {
    return (
      <Panel className="mx-auto max-w-lg text-center">
        <span className="text-muted inline-block text-3xl">
          <LockIcon />
        </span>
        <h1 className="mt-3 text-xl font-semibold">This stage is locked</h1>
        <p className="text-muted mt-2">
          {isRegionUnlocked(region, save)
            ? `Clear stage ${levelNumber - 1} of ${region.name} first.`
            : `${region.name} is still locked. ${describeUnlock(region.unlock)}.`}
        </p>
        <Link to="/" className="text-accent mt-6 inline-block hover:underline">
          Back to the map
        </Link>
      </Panel>
    )
  }

  return (
    <LevelAttempt
      // A new key per attempt (and per level) rebuilds everything from scratch.
      key={`${region.id}-${levelNumber}-${attempt}`}
      domain={region.id}
      levelNumber={levelNumber}
      onRetry={() => setAttempt((a) => a + 1)}
    />
  )
}

/** Builds one shuffled instance of the level, once per mount. */
function LevelAttempt({
  domain,
  levelNumber,
  onRetry,
}: {
  domain: DomainId
  levelNumber: LevelNumber
  onRetry: () => void
}) {
  const [session] = useState(() => buildLevel(domain, levelNumber))

  if (!session) {
    return (
      <Panel className="mx-auto max-w-lg text-center">
        <p>{getRegion(domain).name} has no questions yet.</p>
        <Link to="/" className="text-accent mt-4 inline-block hover:underline">
          Back to the map
        </Link>
      </Panel>
    )
  }
  return <SessionRunner session={session} onRetry={onRetry} exitTo="/" exitLabel="Map" />
}
