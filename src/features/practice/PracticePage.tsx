/** Practice mode: free, pressure-free drilling. Built in M4. */
import { ComingSoon } from '@/ui/ComingSoon'

export function PracticePage() {
  return (
    <ComingSoon
      title="Practice"
      description="Drill any topic with no hearts and no timer."
      planned={[
        'Pick a domain, topic, question format and number of questions',
        'Explanation and kubernetes.io link after every answer',
        'Optionally turn command questions into multiple choice on mobile',
      ]}
    />
  )
}
