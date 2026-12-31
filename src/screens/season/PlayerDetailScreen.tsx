import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import { ClubBadge } from '@/components/badges'
import { recentForm } from '@/lib/seasonAnalysis'
import { useSeason } from '@/store/season'
import type { MantraRole, SeasonPlayer } from '@/types'
import { ROLE_LABELS } from '@/types'

const ROLE_COLOR: Record<MantraRole, string> = {
  Por: 'bg-amber-900/40 text-amber-300 border-amber-700',
  Dc: 'bg-red-900/40 text-red-300 border-red-700',
  B: 'bg-red-900/40 text-red-300 border-red-700',
  Dd: 'bg-red-900/40 text-red-300 border-red-700',
  Ds: 'bg-red-900/40 text-red-300 border-red-700',
  E: 'bg-orange-900/40 text-orange-300 border-orange-700',
  M: 'bg-green-900/40 text-green-300 border-green-700',
  C: 'bg-green-900/40 text-green-300 border-green-700',
  T: 'bg-blue-900/40 text-blue-300 border-blue-700',
  W: 'bg-blue-900/40 text-blue-300 border-blue-700',
  A: 'bg-blue-900/40 text-blue-300 border-blue-700',
  Pc: 'bg-purple-900/40 text-purple-300 border-purple-700',
}

function fmt(v: number | undefined, decimals = 1) {
  return v !== undefined ? v.toFixed(decimals) : '—'
}

function RoleRankingCard({ role, player, allPlayers }: {
  role: MantraRole
  player: SeasonPlayer
  allPlayers: SeasonPlayer[]
}) {
  const ranked = useMemo(() => {
    return [...allPlayers]
      .filter((p) => p.roles.includes(role))
      .sort((a, b) => {
        const av = a.stats.avg_fanta_vote ?? -1
        const bv = b.stats.avg_fanta_vote ?? -1
        return bv - av
      })
  }, [allPlayers, role])

  const playerRank = ranked.findIndex((p) => p.id === player.id)

  const WINDOW = 5
  const start = Math.max(0, playerRank - WINDOW)
  const end = Math.min(ranked.length, playerRank + WINDOW + 1)
  const slice = ranked.slice(start, end)

  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">
        {role}
        <span className="ml-1.5 font-normal text-(--color-fg-subtle)">
          — {ROLE_LABELS[role]}
        </span>
        {playerRank >= 0 && (
          <span className="ml-2 text-xs text-(--color-fg-subtle)">
            #{playerRank + 1} di {ranked.length}
          </span>
        )}
      </h3>

      <div className="overflow-hidden rounded-lg border border-(--color-border) bg-(--color-surface)">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-(--color-border) text-left text-(--color-fg-subtle)">
              <th className="w-8 px-3 py-2">#</th>
              <th className="px-3 py-2">Giocatore</th>
              <th className="px-3 py-2">Sq.</th>
              <th className="px-3 py-2 text-right">Pres.</th>
              <th className="px-3 py-2 text-right text-green-400">Gol ↑</th>
              <th className="px-3 py-2 text-right text-green-400">Ass. ↑</th>
              <th className="px-3 py-2 text-right text-orange-400">Amm. ↓</th>
              <th className="px-3 py-2 text-right text-red-400">Esp. ↓</th>
              <th className="px-3 py-2 text-right font-medium">Fv avg</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-(--color-border)">
            {start > 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-1 text-center text-(--color-fg-subtle)">
                  ···
                </td>
              </tr>
            )}
            {slice.map((p, i) => {
              const rank = start + i + 1
              const isMe = p.id === player.id
              return (
                <tr
                  key={p.id}
                  className={isMe ? 'bg-(--color-surface-3) font-medium' : 'hover:bg-(--color-surface-2)'}
                >
                  <td className="px-3 py-1.5 tabular-nums text-(--color-fg-subtle)">{rank}</td>
                  <td className="max-w-[140px] truncate px-3 py-1.5">{p.name}</td>
                  <td className="px-3 py-1.5">
                    <ClubBadge club={p.real_team} />
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-(--color-fg-muted)">
                    {p.stats.appearances ?? '—'}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-green-400">
                    {p.stats.goals ?? 0}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-green-400">
                    {p.stats.assists ?? 0}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-orange-400">
                    {p.stats.yellow_cards ?? 0}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-red-400">
                    {p.stats.red_cards ?? 0}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums font-medium">
                    {fmt(p.stats.avg_fanta_vote)}
                  </td>
                </tr>
              )
            })}
            {end < ranked.length && (
              <tr>
                <td colSpan={9} className="px-3 py-1 text-center text-(--color-fg-subtle)">
                  ···
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function PlayerDetailScreen() {
  const { playerId } = useParams<{ playerId: string }>()
  const navigate = useNavigate()
  const { season } = useSeason()

  const player = season.players.find((p) => p.id === playerId)

  if (!player) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-(--color-fg-subtle)">Giocatore non trovato.</p>
      </div>
    )
  }

  const form = recentForm(season.gameweeks, player)

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Back button */}
        <button
          onClick={() => navigate('/season/players')}
          className="flex items-center gap-1.5 text-sm text-(--color-fg-muted) hover:text-(--color-fg)"
        >
          <ArrowLeft size={15} />
          Tutti i giocatori
        </button>

        {/* Header */}
        <div className="rounded-lg border border-(--color-border) bg-(--color-surface) p-4">
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold">{player.name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <ClubBadge club={player.real_team} />
                {player.roles.map((r) => (
                  <span
                    key={r}
                    className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${ROLE_COLOR[r]}`}
                    title={ROLE_LABELS[r]}
                  >
                    {r}
                  </span>
                ))}
                {player.tier && (
                  <span className="rounded bg-(--color-surface-3) px-1.5 py-0.5 text-[11px] text-(--color-fg-muted)">
                    {player.tier}
                  </span>
                )}
              </div>
              {player.note && (
                <p className="mt-2 text-xs text-(--color-fg-subtle)">{player.note}</p>
              )}
            </div>
            <div className="text-right">
              {player.price !== undefined && (
                <p className="text-lg font-bold">{player.price}M</p>
              )}
              {player.starter_pct && (
                <p className="text-xs text-(--color-fg-subtle)">Tit. {player.starter_pct}</p>
              )}
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Presenze', value: player.stats.appearances?.toString() ?? '—' },
            { label: 'Mv avg', value: fmt(player.stats.avg_vote) },
            { label: 'Fv avg', value: fmt(player.stats.avg_fanta_vote) },
            { label: 'Fv atteso', value: fmt(player.stats.expected_fanta_vote) },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-lg border border-(--color-border) bg-(--color-surface) p-3 text-center">
              <p className="text-xs text-(--color-fg-subtle)">{label}</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
            </div>
          ))}
        </div>

        {/* Recent form */}
        {season.gameweeks.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-(--color-border) bg-(--color-surface) p-3 text-center">
              <p className="text-xs text-(--color-fg-subtle)">Forma recente (ultimi 5)</p>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {form.avg !== undefined ? fmt(form.avg) : '—'}
              </p>
            </div>
            <div className="rounded-lg border border-(--color-border) bg-(--color-surface) p-3 text-center">
              <p className="text-xs text-(--color-fg-subtle)">Partite giocate (periodo)</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{form.played}</p>
            </div>
          </div>
        )}

        {/* Additional stats */}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {[
            { label: 'Gol', value: player.stats.goals ?? 0, color: 'text-green-400' },
            { label: 'Assist', value: player.stats.assists ?? 0, color: 'text-green-400' },
            { label: 'Amm.', value: player.stats.yellow_cards ?? 0, color: 'text-orange-400' },
            { label: 'Esp.', value: player.stats.red_cards ?? 0, color: 'text-red-400' },
            { label: 'Rig. seg.', value: player.stats.penalties_scored ?? 0, color: 'text-green-400' },
            { label: 'Rig. sb.', value: player.stats.penalties_missed ?? 0, color: 'text-red-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="rounded-lg border border-(--color-border) bg-(--color-surface) p-3 text-center">
              <p className="text-xs text-(--color-fg-subtle)">{label}</p>
              <p className={`mt-1 text-xl font-bold tabular-nums ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Per-role rankings */}
        <div className="space-y-6">
          <h2 className="text-sm font-semibold">Classifica per ruolo</h2>
          {player.roles.map((role) => (
            <RoleRankingCard
              key={role}
              role={role}
              player={player}
              allPlayers={season.players}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
