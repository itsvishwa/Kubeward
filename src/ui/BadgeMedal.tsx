/**
 * BadgeMedal: the illustrated medal for each of the 16 badges.
 *
 * The artwork lives in src/assets/badges/<badge id>.webp (transparent, 256×256)
 * and is found with a build-time glob, so replacing a medal is just replacing
 * its file. Locked badges show the same medal in muted greys, so players can
 * see what they're working towards.
 *
 * The medal is decorative (empty alt); the badge name and description are
 * always written next to it.
 */
import type { BadgeId } from '@/engine/badges'

const files = import.meta.glob<string>('/src/assets/badges/*.webp', {
  eager: true,
  import: 'default',
})

/** URL of a badge's medal artwork. */
function medalImage(id: BadgeId): string | undefined {
  return files[`/src/assets/badges/${id}.webp`]
}

interface BadgeMedalProps {
  id: BadgeId
  earned: boolean
  /** Rendered size in px. */
  size?: number
  className?: string
}

export function BadgeMedal({ id, earned, size = 64, className = '' }: BadgeMedalProps) {
  const src = medalImage(id)
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          draggable={false}
          className="h-full w-full object-contain"
          style={{
            filter: earned
              ? `drop-shadow(0 0 ${Math.round(size / 10)}px color-mix(in srgb, var(--accent) 40%, transparent))`
              : 'grayscale(1) brightness(0.55) contrast(0.9)',
            opacity: earned ? 1 : 0.8,
          }}
        />
      ) : (
        // Missing artwork: a plain placeholder disc rather than a broken image.
        <span className="border-line bg-surface-2 block h-full w-full rounded-full border-2" />
      )}
    </span>
  )
}
