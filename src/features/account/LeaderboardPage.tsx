/**
 * Leaderboard: the top 50 Wardens by XP, with the signed-in player's own
 * place. Guests can look, and are invited to sign in to join.
 */
import { useEffect, useState } from 'react'
import { RankEmblem } from '@/ui/RankBadge'
import { Link } from 'react-router'
import { REGIONS } from '@/content/regions'
import { api, ApiError, type LeaderboardEntry } from '@/lib/api'
import { useAccount } from '@/store/accountStore'
import { Panel } from '@/ui/Panel'

type Board = { players: LeaderboardEntry[]; me: LeaderboardEntry | null }

const fmt = new Intl.NumberFormat('en')

export function LeaderboardPage() {
  const status = useAccount((s) => s.status)
  const lastSyncedAt = useAccount((s) => s.lastSyncedAt)
  const [board, setBoard] = useState<Board>()
  const [error, setError] = useState<string>()

  // Reload when the account changes or a sync lands, so your own row is current.
  useEffect(() => {
    let live = true
    api
      .leaderboard()
      .then((b) => live && (setBoard(b), setError(undefined)))
      .catch((e: unknown) => {
        if (live)
          setError(
            e instanceof ApiError
              ? e.message
              : 'The leaderboard could not be loaded. Please try again in a moment.',
          )
      })
    return () => {
      live = false
    }
  }, [status, lastSyncedAt])

  const me = board?.me
  const meInTop = me && board.players.some((p) => p.username === me.username)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Leaderboard</h1>
        <p className="text-muted mt-2">The Wardens with the most XP across the island.</p>
      </div>

      {status === 'guest' && (
        <Panel className="flex items-center justify-between gap-4">
          <p className="text-sm">Sign in to save your progress and take your place on the board.</p>
          <Link
            to="/account"
            className="bg-accent text-bg shrink-0 rounded-xl px-4 py-2 text-sm font-semibold hover:brightness-110"
          >
            Sign in
          </Link>
        </Panel>
      )}

      {me && !meInTop && (
        <Panel aria-label="Your place">
          <Table rows={[me]} me={me.username} caption="Your place" />
        </Panel>
      )}

      <Panel aria-live="polite">
        {error && <p className="text-danger">{error}</p>}
        {!error && !board && <p className="text-muted">Loading the leaderboard…</p>}
        {board && board.players.length === 0 && (
          <p className="text-muted">No Wardens yet. Sign in and be the first on the board.</p>
        )}
        {board && board.players.length > 0 && (
          <Table rows={board.players} me={me?.username} caption="Top Wardens by XP" />
        )}
      </Panel>
    </div>
  )
}

function Table({
  rows,
  me,
  caption,
}: {
  rows: LeaderboardEntry[]
  me: string | undefined
  caption: string
}) {
  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead className="text-muted text-xs tracking-widest uppercase">
        <tr>
          <th scope="col" className="w-16 py-2 pl-3">
            #
          </th>
          <th scope="col" className="py-2">
            Warden
          </th>
          <th scope="col" className="py-2">
            Rank
          </th>
          <th scope="col" className="py-2">
            Regions freed
          </th>
          <th scope="col" className="py-2 pr-3 text-right">
            XP
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const mine = row.username === me
          return (
            <tr
              key={row.username}
              aria-current={mine ? 'true' : undefined}
              className={`border-line border-t ${mine ? 'bg-accent/10' : ''}`}
            >
              <td className="py-3 pl-3 font-mono font-bold">
                <span className={row.place <= 3 ? 'text-accent' : 'text-muted'}>{row.place}</span>
              </td>
              <td className="py-3 font-mono font-semibold">
                {row.username}
                {mine && <span className="text-accent ml-2 font-sans text-xs">(you)</span>}
              </td>
              <td className="py-3">
                {/* The rank's shield beside its title, as in the top bar. */}
                <span className="flex items-center gap-2.5">
                  <RankEmblem rank={row.rank} className="size-8" />
                  {row.rank}
                </span>
              </td>
              <td className="py-3 font-mono">
                {row.regionsFreed} / {REGIONS.length}
              </td>
              <td className="py-3 pr-3 text-right font-mono font-semibold">{fmt.format(row.xp)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
