/**
 * The five regions of the Kubeward world map, one per CKA exam domain.
 *
 * This is the single source of truth for domain IDs, display names, exam weights
 * and unlock rules. The question bank (M2+) references `DomainId`, and the
 * readiness score weights domain mastery by `weight`.
 */

/** Stable identifier for a CKA domain. Used in question IDs and saved progress: never rename. */
export type DomainId = 'architecture' | 'workloads' | 'networking' | 'storage' | 'troubleshooting'

/** How a region becomes playable. */
export type UnlockRule =
  | { kind: 'open' }
  /** Unlocks after level 1 of at least `count` *other* regions has been cleared. */
  | { kind: 'afterRegions'; count: number }

export interface Region {
  id: DomainId
  /** In-world name shown on the map. */
  name: string
  /** Official CKA curriculum domain name. */
  domain: string
  /** Share of the CKA exam score, in percent. All regions sum to 100. */
  weight: number
  /** One-line flavour text for the map card. */
  tagline: string
  /** Signature colour for glows/borders on the map (hex). */
  color: string
  /** The Boss Incident waiting in this region's final level. */
  boss: string
  unlock: UnlockRule
}

/** Regions in map order. Crashloop Abyss comes last because troubleshooting builds on everything else. */
export const REGIONS: readonly Region[] = [
  {
    id: 'architecture',
    name: 'Control Plane Citadel',
    domain: 'Cluster Architecture, Installation & Configuration',
    weight: 25,
    tagline: 'kubeadm, etcd and RBAC guard the gates.',
    color: '#8b7bff',
    boss: 'The etcd Leviathan',
    unlock: { kind: 'open' },
  },
  {
    id: 'workloads',
    name: 'Scheduler Shoals',
    domain: 'Workloads & Scheduling',
    weight: 15,
    tagline: 'Rollouts, taints and affinities in shifting water.',
    color: '#3dd6c6',
    boss: 'The Evicted Hydra',
    unlock: { kind: 'open' },
  },
  {
    id: 'networking',
    name: 'Network Straits',
    domain: 'Services & Networking',
    weight: 20,
    tagline: 'Services, DNS and policies chart every route.',
    color: '#4fa8ff',
    boss: 'The DNS Siren',
    unlock: { kind: 'open' },
  },
  {
    id: 'storage',
    name: 'Volume Depths',
    domain: 'Storage',
    weight: 10,
    tagline: 'Volumes and claims anchored far below.',
    color: '#ffb44f',
    boss: 'The Unbound Kraken',
    unlock: { kind: 'open' },
  },
  {
    id: 'troubleshooting',
    name: 'Crashloop Abyss',
    domain: 'Troubleshooting',
    weight: 30,
    tagline: 'Where broken clusters sink. Bring them back.',
    color: '#ff5d73',
    boss: 'The CrashLoop Behemoth',
    unlock: { kind: 'afterRegions', count: 2 },
  },
]

/** Look up a region by its domain ID. Throws on unknown IDs because that is always a programming error. */
export function getRegion(id: DomainId): Region {
  const region = REGIONS.find((r) => r.id === id)
  if (!region) throw new Error(`Unknown region: ${id}`)
  return region
}

/** Human-readable description of a region's unlock rule, for locked map cards. */
export function describeUnlock(rule: UnlockRule): string {
  switch (rule.kind) {
    case 'open':
      return 'Open'
    case 'afterRegions':
      return `Clear level 1 in any ${rule.count} other regions to unlock`
  }
}
