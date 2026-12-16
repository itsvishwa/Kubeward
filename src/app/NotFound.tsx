/** Shown for unknown URLs, and as the router's error screen. */
import { Link } from 'react-router'
import { Panel } from '@/ui/Panel'

export function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <Panel>
        <p className="text-danger font-mono text-sm">Error from server (NotFound)</p>
        <h1 className="mt-3 text-2xl font-semibold">This page drifted out of the cluster.</h1>
        <p className="text-muted mt-2">There is nothing at this address.</p>
        <Link
          to="/"
          className="bg-accent text-bg mt-6 inline-block rounded-xl px-4 py-2 text-sm font-semibold"
        >
          Back to the map
        </Link>
      </Panel>
    </div>
  )
}
