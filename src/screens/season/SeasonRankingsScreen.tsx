import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { ClubBadge } from '@/components/badges'
import { percentileInPool, playerOwnershipMap } from '@/lib/seasonAnalysis'
import { useSeason } from '@/store/season'
import { MANTRA_ROLES, type MantraRole } from '@/types'

type SortKey =
  | 'name'
  | 'appearances'
  | 'avg_vote'
  | 'avg_fanta_vote'
  | 'expected_fanta_vote'
  | 'goals'
  | 'assists'
  | 'yellow_cards'
  | 'red_cards'

function fmt(v: number | undefined): string {
  return v !== undefined ? String(v) : '—'
}

function fmtDec(v: number | undefined): string {
  return v !== undefined ? v.toFixed(2) : '—'
}

function PercentileBar({ pct }: { pct: number }) {
  const color = pct >= 60 ? 'var(--color-ok)' : pct >= 40 ? 'var(--color-warn)' : 'var(--color-danger)'
  return (
    <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-(--color-surface-3)">
      <div style={{ width: `${pct}%`, background: color, height: '100%' }} />
    </div>
  )
}

export function SeasonRankingsScreen() {
  const { season, activeLeague } = useSeason()
  const navigate = useNavigate()

  const ownershipMap = useMemo(
    () => (activeLeague ? playerOwnershipMap(activeLeague) : new Map<string, string>()),
    [activeLeague],
  )

  const [roleFilter, setRoleFilter] = useState<MantraRole | 'Tutti'>('Tutti')
  const [minAppearances, setMinAppearances] = useState(0)
  const [sortKey, setSortKey] = useState<SortKey>('avg_fanta_vote')
  const [sortAsc, setSortAsc] = useState(false)
  const [showAll, setShowAll] = useState(false)

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc((v) => !v)
    } else {
      setSortKey(key)
      setSortAsc(false)
    }
  }

  const filtered = useMemo(() => {
    return season.players.filter((p) => {
      if (roleFilter !== 'Tutti' && !p.roles.includes(roleFilter)) return false
      if (minAppearances > 0 && (p.stats.appearances ?? 0) < minAppearances) return false
      return true
    })
  }, [season.players, roleFilter, minAppearances])

  // Compute fmv pool for percentile bars (among filtered players)
  const fmvPool = useMemo(
    () => filtered.map((p) => p.stats.avg_fanta_vote).filter((v): v is number => v !== undefined),
    [filtered],
  )

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let va: number | string
      let vb: number | string
      switch (sortKey) {
        case 'name': va = a.name; vb = b.name; break
        case 'appearances': va = a.stats.appearances ?? -1; vb = b.stats.appearances ?? -1; break
        case 'avg_vote': va = a.stats.avg_vote ?? -1; vb = b.stats.avg_vote ?? -1; break
        case 'avg_fanta_vote': va = a.stats.avg_fanta_vote ?? -1; vb = b.stats.avg_fanta_vote ?? -1; break
        case 'expected_fanta_vote': va = a.stats.expected_fanta_vote ?? -1; vb = b.stats.expected_fanta_vote ?? -1; break
        case 'goals': va = a.stats.goals ?? -1; vb = b.stats.goals ?? -1; break
        case 'assists': va = a.stats.assists ?? -1; vb = b.stats.assists ?? -1; break
        case 'yellow_cards': va = a.stats.yellow_cards ?? -1; vb = b.stats.yellow_cards ?? -1; break
        case 'red_cards': va = a.stats.red_cards ?? -1; vb = b.stats.red_cards ?? -1; break
        default: va = 0; vb = 0
      }
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va)
      }
      return sortAsc ? (va as number) - (vb as number) : (vb as number) - (va as number)
    })
  }, [filtered, sortKey, sortAsc])

  const displayed = showAll ? sorted : sorted.slice(0, 200)

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return null
    return sortAsc ? <ChevronUp size={12} className="inline" /> : <ChevronDown size={12} className="inline" />
  }

  function Th({ col, label, className }: { col: SortKey; label: string; className?: string }) {
    return (
      <th
        onClick={() => toggleSort(col)}
        className={`cursor-pointer select-none whitespace-nowrap px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle) hover:text-(--color-fg) ${className ?? ''}`}
      >
        {label} <SortIcon col={col} />
      </th>
    )
  }

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto max-w-6xl space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['Tutti', ...MANTRA_ROLES] as (MantraRole | 'Tutti')[]).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  roleFilter === r
                    ? 'border-(--color-brand) bg-(--color-brand) text-(--color-brand-fg)'
                    : 'border-(--color-border) text-(--color-fg-muted) hover:bg-(--color-surface-2)'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <label className="ml-auto flex items-center gap-2 text-xs text-(--color-fg-subtle)">
            Min. presenze
            <input
              type="number"
              min={0}
              value={minAppearances}
              onChange={(e) => setMinAppearances(Math.max(0, Number(e.target.value)))}
              className="h-7 w-16 rounded-md border border-(--color-border) bg-(--color-surface-2) px-2 text-xs"
            />
          </label>
          <span className="text-xs text-(--color-fg-subtle)">{filtered.length} giocatori</span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-(--color-border) bg-(--color-surface)">
          <table className="w-full text-sm">
            <thead className="border-b border-(--color-border) bg-(--color-surface-2)">
              <tr>
                <Th col="name" label="Nome" />
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Club</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Ruoli</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Rosa</th>
                <Th col="appearances" label="Pres." className="text-right" />
                <Th col="avg_vote" label="MV" className="text-right" />
                <Th col="avg_fanta_vote" label="FMV" className="text-right" />
                <Th col="expected_fanta_vote" label="FMV Att." className="text-right" />
                <Th col="goals" label="Gol" className="text-right" />
                <Th col="assists" label="Ass." className="text-right" />
                <Th col="yellow_cards" label="Gialli" className="text-right" />
                <Th col="red_cards" label="Rossi" className="text-right" />
              </tr>
            </thead>
            <tbody>
              {displayed.map((p) => {
                const fmvPct =
                  p.stats.avg_fanta_vote !== undefined
                    ? percentileInPool(p.stats.avg_fanta_vote, fmvPool)
                    : undefined
                return (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/season/players/${p.id}`)}
                    className="cursor-pointer border-t border-(--color-border) first:border-t-0 hover:bg-(--color-surface-2)"
                  >
                    <td className="px-3 py-1.5 font-medium">{p.name}</td>
                    <td className="px-3 py-1.5">
                      <ClubBadge club={p.real_team} />
                    </td>
                    <td className="px-3 py-1.5 font-mono text-xs text-(--color-fg-subtle)">
                      {p.roles.join(', ')}
                    </td>
                    <td className="px-3 py-1.5 text-xs text-(--color-fg-subtle)">
                      {ownershipMap.get(p.id) ?? '—'}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">
                      {fmt(p.stats.appearances)}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">
                      {fmtDec(p.stats.avg_vote)}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">
                      <div className="flex flex-col items-end">
                        <span>{fmtDec(p.stats.avg_fanta_vote)}</span>
                        {fmvPct !== undefined && <PercentileBar pct={fmvPct} />}
                      </div>
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">
                      {fmtDec(p.stats.expected_fanta_vote)}
                    </td>
                    <td
                      className="px-3 py-1.5 text-right tabular-nums text-xs"
                      style={{ color: p.stats.goals ? 'var(--color-ok)' : undefined }}
                    >
                      {fmt(p.stats.goals)}
                    </td>
                    <td
                      className="px-3 py-1.5 text-right tabular-nums text-xs"
                      style={{ color: p.stats.assists ? 'var(--color-ok)' : undefined }}
                    >
                      {fmt(p.stats.assists)}
                    </td>
                    <td
                      className="px-3 py-1.5 text-right tabular-nums text-xs"
                      style={{ color: p.stats.yellow_cards ? 'var(--color-warn)' : undefined }}
                    >
                      {fmt(p.stats.yellow_cards)}
                    </td>
                    <td
                      className="px-3 py-1.5 text-right tabular-nums text-xs"
                      style={{ color: p.stats.red_cards ? 'var(--color-danger)' : undefined }}
                    >
                      {fmt(p.stats.red_cards)}
                    </td>
                  </tr>
                )
              })}
              {displayed.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-3 py-6 text-center text-xs text-(--color-fg-subtle)">
                    Nessun giocatore corrisponde ai filtri.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {!showAll && sorted.length > 200 && (
          <button
            onClick={() => setShowAll(true)}
            className="text-xs text-(--color-brand) underline underline-offset-2"
          >
            Mostra tutti ({sorted.length})
          </button>
        )}
      </div>
    </div>
  )
}
