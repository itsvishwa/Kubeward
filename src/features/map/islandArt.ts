/**
 * Island and nameplate artwork for the world map.
 *
 * Islands live in src/assets/islands/<region id>.webp (or .png), and each
 * region's painted nameplate in src/assets/plaques/<region id>.webp, and its boss
 * monster in src/assets/monsters/<region id>.webp. They are found
 * with a build-time glob, so adding a file is all it takes: no code change, and
 * a missing file is simply absent (the map then draws a placeholder island)
 * instead of a broken image request.
 */
import type { DomainId } from '@/content/regions'

const files = import.meta.glob<string>('/src/assets/islands/*.{webp,png}', {
  eager: true,
  import: 'default',
})

/** URL of a region's island image, or undefined if none has been added yet. */
export function islandImage(id: DomainId): string | undefined {
  return files[`/src/assets/islands/${id}.webp`] ?? files[`/src/assets/islands/${id}.png`]
}

const plaques = import.meta.glob<string>('/src/assets/plaques/*.{webp,png}', {
  eager: true,
  import: 'default',
})

/** URL of a region's painted nameplate, or undefined if none has been added yet. */
export function plaqueImage(id: DomainId): string | undefined {
  return plaques[`/src/assets/plaques/${id}.webp`] ?? plaques[`/src/assets/plaques/${id}.png`]
}

const monsters = import.meta.glob<string>('/src/assets/monsters/*.{webp,png}', {
  eager: true,
  import: 'default',
})

/** URL of a region's boss monster portrait, or undefined if none has been added yet. */
export function monsterImage(id: DomainId): string | undefined {
  return monsters[`/src/assets/monsters/${id}.webp`] ?? monsters[`/src/assets/monsters/${id}.png`]
}
