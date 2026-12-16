/**
 * MapPage: the Campaign hub.
 *
 * Shows the five regions as cards with their exam weight and unlock rule, and
 * a button per level. M4 adds saved progress, stars and real unlocking; until
 * then every level is playable so the game can be tried end to end.
 */
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { describeUnlock, REGIONS, type Region } from '@/content/regions'
import { LEVEL_NUMBERS } from '@/features/level/levels'
import { LockIcon } from '@/ui/icons'
import { Panel } from '@/ui/Panel'

export function MapPage() {
  return (
    <div>
      <section className="max-w-2xl">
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
      </section>

      <ul className="mt-10 grid grid-cols-3 gap-5" aria-label="Regions">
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

        <nav aria-label={`${region.name} levels`} className="mt-5 flex gap-2">
          {LEVEL_NUMBERS.map((n) => {
            const boss = n === 3
            return (
              <Link
                key={n}
                to={`/play/${region.id}/${n}`}
                className={`border-line hover:bg-surface-2 flex-1 rounded-lg border px-2 py-1.5 text-center text-xs font-medium transition ${
                  boss ? 'hover:border-[var(--region)]' : 'hover:border-accent/60'
                }`}
                style={boss ? { color: 'var(--region)' } : undefined}
                title={boss ? region.boss : undefined}
              >
                {boss ? 'Boss' : `Level ${n}`}
              </Link>
            )
          })}
        </nav>
      </div>
    </Panel>
  )
}
