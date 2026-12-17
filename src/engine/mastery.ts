/**
 * Mastery and exam readiness (design spec §6–7).
 *
 *   item mastery   = box / 5            (unseen items count as 0)
 *   topic mastery  = mean item mastery in the topic
 *   domain mastery = mean topic mastery in the domain
 *   readiness      = domain mastery weighted by CKA exam weight
 *
 * Topics are averaged (rather than all items) so that one big topic can't hide
 * a weak small one within the same domain.
 */
import { REGIONS, type DomainId } from '../content/regions.js'
import type { Question } from '../content/schema.js'
import { MAX_BOX, type ItemProgress } from './leitner.js'

export type ProgressMap = Readonly<Record<string, ItemProgress>>

/** Mastery of one item, 0–1. */
export function itemMastery(progress: ItemProgress | undefined): number {
  return (progress?.box ?? 0) / MAX_BOX
}

function mean(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length
}

/** Mastery per topic within the given questions, 0–1. */
export function topicMastery(
  questions: readonly Question[],
  progress: ProgressMap,
): Map<string, number> {
  const byTopic = new Map<string, number[]>()
  for (const q of questions) {
    const list = byTopic.get(q.topic) ?? []
    list.push(itemMastery(progress[q.id]))
    byTopic.set(q.topic, list)
  }
  return new Map([...byTopic].map(([topic, values]) => [topic, mean(values)]))
}

/** Mastery of one domain, 0–1. A domain with no questions yet counts as 0. */
export function domainMastery(
  questions: readonly Question[],
  domain: DomainId,
  progress: ProgressMap,
): number {
  const inDomain = questions.filter((q) => q.domain === domain)
  return mean([...topicMastery(inDomain, progress).values()])
}

/** Overall exam readiness, 0–1, weighted like the real CKA exam. */
export function readiness(questions: readonly Question[], progress: ProgressMap): number {
  return REGIONS.reduce(
    (sum, r) => sum + domainMastery(questions, r.id, progress) * (r.weight / 100),
    0,
  )
}

export interface WeakItem {
  id: string
  mastery: number
  /** Share of answers that were wrong, 0–1. */
  missRate: number
}

/**
 * The weakest items the player has *seen*: most often missed first, then
 * lowest mastery. Unseen items are not "weak", just new, so they're excluded.
 */
export function weakestItems(progress: ProgressMap, limit = 10): WeakItem[] {
  return Object.entries(progress)
    .filter(([, p]) => p.seen > 0)
    .map(([id, p]) => ({ id, mastery: itemMastery(p), missRate: 1 - p.correct / p.seen }))
    .sort((a, b) => b.missRate - a.missRate || a.mastery - b.mastery)
    .slice(0, limit)
}
