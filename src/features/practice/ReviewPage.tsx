/** Review mode: the spaced-repetition queue. Built in M4. */
import { ComingSoon } from '@/ui/ComingSoon'

export function ReviewPage() {
  return (
    <ComingSoon
      title="Review"
      description="Questions you missed come back right before you'd forget them."
      planned={[
        'A daily queue built from items you got wrong or rated hard',
        'Leitner boxes 0–5, with reviews after 0, 1, 2, 4, 8 and 16 days',
        'Flashcard self-rating: Again, Hard, Good, Easy',
      ]}
    />
  )
}
