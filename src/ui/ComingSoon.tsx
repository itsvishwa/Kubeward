/**
 * Placeholder for screens that are planned but not built yet. It lists what
 * the screen will contain, so the skeleton doubles as a feature map.
 */
import { Panel } from './Panel'

interface ComingSoonProps {
  title: string
  description: string
  /** Bullet points describing the planned features of this screen. */
  planned: string[]
}

export function ComingSoon({ title, description, planned }: ComingSoonProps) {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted mt-2">{description}</p>
      <Panel as="section" className="mt-8" aria-label="Planned features">
        <p className="text-accent font-mono text-xs tracking-widest uppercase">Coming soon</p>
        <ul className="mt-3 space-y-2">
          {planned.map((item) => (
            <li key={item} className="flex gap-3">
              <span aria-hidden="true" className="text-accent-2">
                ▹
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
