/**
 * MapPage: the Campaign hub.
 *
 * M1 shows the five regions as cards with their exam weight and unlock state.
 * M4 replaces the grid with the illustrated map, real progress and level entry.
 */
import { motion } from 'motion/react'
import { describeUnlock, REGIONS, type Region } from '@/content/regions'
import { LockIcon } from '@/ui/icons'
import { Panel } from '@/ui/Panel'

export function MapPage() {
  return (
    <div>
      <section className="max-w-2xl">
        <p className="text-accent font-mono text-xs tracking-widest uppercase">
          kubectl get regions
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
          Keep the cluster{' '}
          <span className="from-accent to-accent-2 bg-gradient-to-r bg-clip-text text-transparent">
            alive.
          </span>
        </h1>
        <p className="text-muted mt-4 text-lg">
          Sail the five regions of the CKA exam. Clear levels by recalling commands, flags, paths
          and procedures, then face the incident waiting at the end of each region.
        </p>
      </section>

      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Regions">
        {REGIONS.map((region, index) => (
          <motion.li
            key={region.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            // Stagger the cards so the map "charts" itself on load.
            transition={{ delay: 0.05 * index, duration: 0.3 }}
          >
            <RegionCard region={region} />
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

/** One region on the hub. Locked regions are dimmed and explain how to unlock them. */
function RegionCard({ region }: { region: Region }) {
  // Real unlock state arrives with saved progress in M4; until then only the rule is shown.
  const locked = region.unlock.kind !== 'open'

  return (
    <Panel
      as="article"
      aria-labelledby={`region-${region.id}`}
      className="group relative h-full overflow-hidden"
      style={{ ['--region' as string]: region.color }}
    >
      {/* Coloured glow in the corner, tinted with the region's signature colour. */}
      <div
        aria-hidden="true"
        className="absolute -top-16 -right-16 h-40 w-40 rounded-full opacity-30 blur-3xl transition group-hover:opacity-50"
        style={{ background: 'var(--region)' }}
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <h2 id={`region-${region.id}`} className="text-lg font-semibold">
            {region.name}
          </h2>
          {locked && (
            <span className="text-muted" title="Locked">
              <LockIcon />
              <span className="sr-only">Locked</span>
            </span>
          )}
        </div>
        <p className="text-muted mt-1 text-sm">{region.domain}</p>
        <p className="mt-4 text-sm">{region.tagline}</p>

        <div className="mt-5">
          <div className="text-muted flex justify-between font-mono text-xs">
            <span>Exam weight</span>
            <span>{region.weight}%</span>
          </div>
          <div
            className="bg-surface-2 mt-1.5 h-1.5 overflow-hidden rounded-full"
            role="presentation"
          >
            {/* Scaled so the heaviest domain (30%) fills the bar. */}
            <div
              className="h-full rounded-full"
              style={{ width: `${(region.weight / 30) * 100}%`, background: 'var(--region)' }}
            />
          </div>
        </div>

        {locked && <p className="text-muted mt-4 text-xs">{describeUnlock(region.unlock)}</p>}
      </div>
    </Panel>
  )
}
