import { NavLink, Outlet } from 'react-router-dom'
import clsx from 'clsx'
import { ArrowLeft, BarChart2, LineChart, ListChecks, Trophy, Upload } from 'lucide-react'

import { useSeason } from '@/store/season'

const NAV = [
  { to: '/season/players', label: 'Giocatori', icon: ListChecks },
  { to: '/season/rankings', label: 'Classifiche', icon: BarChart2 },
  { to: '/season/matchdays', label: 'Giornate', icon: Upload },
  { to: '/season/leagues', label: 'Leghe', icon: Trophy },
  { to: '/season/analysis', label: 'Analisi', icon: LineChart, primary: true },
]

export function SeasonShell() {
  const { season, activeLeague, setActiveLeague, loading } = useSeason()

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-(--color-fg-subtle)">Caricamento stagione…</p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-4 border-b border-(--color-border) bg-(--color-surface) px-4 py-2">
        <NavLink
          to="/"
          title="Torna alla home"
          className="flex items-center gap-1 text-(--color-fg-subtle) hover:text-(--color-fg)"
        >
          <ArrowLeft size={15} strokeWidth={2} />
        </NavLink>

        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-semibold tracking-tight">Stagione</span>
          <span className="truncate text-xs text-(--color-fg-subtle)">{season.name}</span>
        </div>

        <nav className="flex items-center gap-1">
          {NAV.map(({ to, label, icon: Icon, primary }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                  isActive
                    ? 'bg-(--color-surface-3) text-(--color-fg)'
                    : 'text-(--color-fg-muted) hover:bg-(--color-surface-2) hover:text-(--color-fg)',
                  primary && 'font-medium',
                )
              }
            >
              <Icon size={15} strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {season.leagues.length > 0 && (
            <select
              value={activeLeague?.id ?? ''}
              onChange={(e) => setActiveLeague(e.target.value)}
              className="h-7 rounded-md border border-(--color-border) bg-(--color-surface-2) px-2 text-xs"
            >
              {season.leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          )}
          <span className="rounded-md bg-(--color-surface-2) px-2 py-1 text-xs text-(--color-fg-muted)">
            {season.players.length} giocatori · {season.gameweeks.length} giornate
          </span>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
