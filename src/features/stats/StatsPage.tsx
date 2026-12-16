/** Knowledge dashboard ("check my knowledge"). Built in M6. */
import { ComingSoon } from '@/ui/ComingSoon'

export function StatsPage() {
  return (
    <ComingSoon
      title="Stats"
      description="See how ready you are for the CKA exam."
      planned={[
        'Exam readiness score, weighted like the real exam',
        'Mastery per domain and per topic',
        'Accuracy over the last 30 days',
        'Your 10 weakest items, each with “Review now”',
      ]}
    />
  )
}
