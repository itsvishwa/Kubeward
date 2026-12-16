/**
 * Nova, the player's first mate (docs/STORY.md), drawn from her artwork in
 * src/assets/nova.
 *
 * - `NovaFace`: her portrait in a round frame, with a mood:
 *   `smile` while she talks, `excited` for wins and big news, `thinking` for
 *   setbacks and advice.
 * - `NovaFull`: her full-body pose holding a compass, for introductions.
 * - `NovaAvatar`: her ready-made round framed portrait, for small spots.
 *
 * All of them are decorative (alt=""): the text next to them says who speaks.
 */
import avatar from '@/assets/nova/avatar.webp'
import excited from '@/assets/nova/excited.webp'
import full from '@/assets/nova/full.webp'
import smile from '@/assets/nova/smile.webp'
import thinking from '@/assets/nova/thinking.webp'

export type NovaMood = 'smile' | 'excited' | 'thinking'

const FACES: Record<NovaMood, string> = { smile, excited, thinking }

/** Nova's portrait in a glowing round frame. */
export function NovaFace({
  mood = 'smile',
  size = 88,
  className = '',
}: {
  mood?: NovaMood
  size?: number
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`sea-glow border-accent/70 block shrink-0 overflow-hidden rounded-full border-2 shadow-[0_0_24px_-6px_var(--accent)] ${className}`}
      style={{ width: size, height: size }}
    >
      {/* The portraits are busts: zoom in on her face so it fills the circle. */}
      <img
        src={FACES[mood]}
        alt=""
        className="h-full w-full origin-[50%_22%] scale-[1.7] object-cover object-top"
      />
    </span>
  )
}

/** Nova standing, holding her compass. */
export function NovaFull({
  height = 256,
  className = '',
}: {
  height?: number
  className?: string
}) {
  return (
    <img
      src={full}
      alt=""
      className={`w-auto drop-shadow-2xl ${className}`}
      style={{ height }}
      draggable={false}
    />
  )
}

/** Nova's framed round avatar. */
export function NovaAvatar({ size = 56, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src={avatar}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      draggable={false}
    />
  )
}
