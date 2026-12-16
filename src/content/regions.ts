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
  /**
   * Unlocks once the boss of `region` is beaten (that region is freed). The
   * regions form one path along the painted route, so the Warden frees them
   * one after another (docs/STORY.md).
   */
  | { kind: 'afterBoss'; region: DomainId }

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
  /**
   * The region's part of the story, in simple English: what the region is and
   * which monster holds it. Shown in the mission briefing under the map.
   */
  story: string
  /** Signature colour for glows/borders on the map (hex). */
  color: string
  /** The Boss Incident waiting in this region's final level. */
  boss: string
  unlock: UnlockRule
}

/**
 * Regions in story order: the path the Warden sails around the island, from
 * Sigiriya to the canyon off Trincomalee, each region opening when the one
 * before it is freed. Trinco CrashLoop Canyon comes last because
 * troubleshooting builds on everything else.
 *
 * Each region is a famous Sri Lankan place paired with its Kubernetes topic
 * (docs/STORY.md). Monsters attack the island, never its temples: keep the
 * text respectful of these real heritage sites.
 */
export const REGIONS: readonly Region[] = [
  {
    id: 'architecture',
    name: 'Sigiriya Control Rock',
    domain: 'Cluster Architecture, Installation & Configuration',
    weight: 25,
    tagline: 'kubeadm, etcd and RBAC guard the Lion Gate.',
    story:
      "Sigiriya, the Lion Rock, rises high above the island. From here the control plane runs the whole cluster. The etcd Leviathan has coiled around the rock and is eating the cluster's memory. Take back the Lion Gate with kubeadm, etcd and RBAC.",
    color: '#a06bff',
    boss: 'The etcd Leviathan',
    unlock: { kind: 'open' },
  },
  {
    id: 'workloads',
    name: 'ReplicaSet Tea Terraces',
    domain: 'Workloads & Scheduling',
    weight: 15,
    tagline: 'Every pod planted where it fits: rollouts, taints and affinity.',
    story:
      'On the green hills of the tea country, pods grow in neat rows, each one planted where it fits. The Evicted Hydra tears pods out of their rows and throws them off their nodes. Win back control of rollouts, taints and scheduling.',
    color: '#2fd67b',
    boss: 'The Evicted Hydra',
    unlock: { kind: 'afterBoss', region: 'architecture' },
  },
  {
    id: 'networking',
    name: 'Galle Ingress Fort',
    domain: 'Services & Networking',
    weight: 20,
    tagline: 'Services, DNS and policies guide every ship through the gates.',
    story:
      "The old sea fort of Galle and its lighthouse guide every ship safely into the harbour. The DNS Siren sings false names, and her song leads the ships, the cluster's traffic, the wrong way. Fix Services, DNS and network policies to clear the routes.",
    color: '#2fa8ff',
    boss: 'The DNS Siren',
    unlock: { kind: 'afterBoss', region: 'workloads' },
  },
  {
    id: 'storage',
    name: 'Anuradhapura Volume Wewa',
    domain: 'Storage',
    weight: 10,
    tagline: 'Volumes and claims, stored like water for a kingdom.',
    story:
      'Long ago, the great reservoirs (wewa) of Anuradhapura stored water for a whole kingdom. Here the cluster keeps its data. The Unbound Kraken broke the sluice gates, so claims no longer reach their volumes. Bind them again before the data is lost.',
    color: '#ff8a3d',
    boss: 'The Unbound Kraken',
    unlock: { kind: 'afterBoss', region: 'networking' },
  },
  {
    id: 'troubleshooting',
    name: 'Trinco CrashLoop Canyon',
    domain: 'Troubleshooting',
    weight: 30,
    tagline: 'Where broken clusters sink. Read the logs and bring them back.',
    story:
      'Off the coast of Trincomalee, a deep canyon drops into the dark sea. Broken clusters sink here. The CrashLoop Behemoth keeps everything crashing in an endless loop. Only a Warden who knows the other regions can read the logs and bring them back.',
    color: '#ff3d6e',
    boss: 'The CrashLoop Behemoth',
    unlock: { kind: 'afterBoss', region: 'storage' },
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
    case 'afterBoss': {
      const before = getRegion(rule.region)
      return `Beat ${before.boss} in ${before.name} to unlock`
    }
  }
}
