import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, ChevronDown, FileUp, Plus, Star, Trash2 } from 'lucide-react'
import clsx from 'clsx'

import { ClubBadge } from '@/components/badges'
import { parseLeagueRosterFile } from '@/lib/leagueImport'
import { useSeason, type RosterImportReport } from '@/store/season'
import type { LeagueTeam, SeasonPlayer } from '@/types'

/**
 * League + roster management: create/select a league, import its roster
 * file (name + cost per team, no role/club — resolved against the global
 * player list), mark which team is yours, and fix any name that didn't
 * resolve automatically.
 */
export function SeasonLeaguesScreen() {
  const {
    season,
    activeLeague,
    addLeague,
    deleteLeague,
    setActiveLeague,
    importLeagueRoster,
    setTeamIsMe,
    resolveSlot,
    setLeagueGameweekRange,
  } = useSeason()

  const [newLeagueName, setNewLeagueName] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [readError, setReadError] = useState<string>()
  const [report, setReport] = useState<RosterImportReport>()
  const fileInput = useRef<HTMLInputElement>(null)

  const playersByName = useMemo(() => {
    const map = new Map<string, SeasonPlayer[]>()
    for (const p of season.players) {
      const key = p.name.toLowerCase()
      const list = map.get(key) ?? []
      list.push(p)
      map.set(key, list)
    }
    return map
  }, [season.players])

  async function loadRosterFile(file: File) {
    if (!activeLeague) return
    setReadError(undefined)
    setReport(undefined)
    try {
      const parsed = await parseLeagueRosterFile(file)
      if (parsed.teams.length === 0) {
        setReadError(parsed.issues.join(' ') || 'Nessuna squadra riconosciuta.')
        return
      }
      setReport(importLeagueRoster(activeLeague.id, parsed.teams))
    } catch {
      setReadError(`Impossibile leggere "${file.name}".`)
    }
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto max-w-5xl space-y-6">
        <section>
          <h2 className="mb-2 text-sm font-semibold">Le tue leghe</h2>
          <div className="mb-3 flex gap-2">
            <input
              value={newLeagueName}
              onChange={(e) => setNewLeagueName(e.target.value)}
              placeholder="Nome nuova lega"
              className="h-8 w-64 rounded-md border border-(--color-border) bg-(--color-surface-2) px-2 text-sm"
            />
            <button
              onClick={() => {
                if (!newLeagueName.trim()) return
                addLeague(newLeagueName)
                setNewLeagueName('')
              }}
              className="flex h-8 items-center gap-1.5 rounded-md bg-(--color-brand) px-2.5 text-xs font-semibold text-(--color-brand-fg) hover:bg-(--color-brand-strong)"
            >
              <Plus size={13} />
              Crea lega
            </button>
          </div>

          <div className="divide-y divide-(--color-border) overflow-hidden rounded-lg border border-(--color-border) bg-(--color-surface)">
            {season.leagues.map((l) => (
              <button
                key={l.id}
                onClick={() => setActiveLeague(l.id)}
                className={clsx(
                  'flex w-full items-center gap-2 px-3 py-2 text-left text-sm',
                  l.id === activeLeague?.id
                    ? 'bg-(--color-surface-2)'
                    : 'hover:bg-(--color-surface-2)',
                )}
              >
                <span className="min-w-0 flex-1 truncate font-medium">{l.name}</span>
                <span className="text-xs text-(--color-fg-subtle)">
                  {l.teams.length} squadre
                </span>
                <span
                  role="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    if (window.confirm(`Eliminare la lega "${l.name}"?`)) deleteLeague(l.id)
                  }}
                  title="Elimina lega"
                  className="flex h-6 w-6 items-center justify-center rounded text-(--color-fg-subtle) hover:bg-(--color-surface-3) hover:text-(--color-danger)"
                >
                  <Trash2 size={12} />
                </span>
              </button>
            ))}
            {season.leagues.length === 0 && (
              <p className="px-3 py-4 text-center text-xs text-(--color-fg-subtle)">
                Nessuna lega ancora: creane una qui sopra.
              </p>
            )}
          </div>
        </section>

        {activeLeague && (
          <>
            <section>
              <h2 className="mb-3 text-sm font-semibold">
                Impostazioni lega — <span className="text-(--color-fg-muted)">{activeLeague.name}</span>
              </h2>
              <div className="rounded-lg border border-(--color-border) bg-(--color-surface) p-3 space-y-2 mb-4">
                <label className="flex items-center gap-2 text-sm">
                  <span className="w-32 text-(--color-fg-subtle)">Giornata inizio</span>
                  <input
                    type="number"
                    min={1}
                    max={38}
                    value={activeLeague.startGameweek ?? ''}
                    onChange={(e) => {
                      const start = e.target.value ? Number(e.target.value) : undefined
                      setLeagueGameweekRange(activeLeague.id, start, activeLeague.endGameweek)
                    }}
                    placeholder="1"
                    className="h-7 w-16 rounded border border-(--color-border) bg-(--color-surface-2) px-2 text-sm"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <span className="w-32 text-(--color-fg-subtle)">Giornata fine</span>
                  <input
                    type="number"
                    min={1}
                    max={38}
                    value={activeLeague.endGameweek ?? ''}
                    onChange={(e) => {
                      const end = e.target.value ? Number(e.target.value) : undefined
                      setLeagueGameweekRange(activeLeague.id, activeLeague.startGameweek, end)
                    }}
                    placeholder="38"
                    className="h-7 w-16 rounded border border-(--color-border) bg-(--color-surface-2) px-2 text-sm"
                  />
                </label>
              </div>
            </section>

            <section>
              <h2 className="mb-2 text-sm font-semibold">
                Importa le rose
              </h2>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver(false)
                  const file = e.dataTransfer.files[0]
                  if (file) void loadRosterFile(file)
                }}
                className={clsx(
                  'flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-6 text-center transition-colors',
                  dragOver
                    ? 'border-(--color-brand) bg-(--color-surface-2)'
                    : 'border-(--color-border-strong) bg-(--color-surface)',
                )}
              >
                <FileUp size={20} className="text-(--color-fg-subtle)" />
                <p className="text-sm">
                  Trascina qui il file rose (.xlsx), oppure{' '}
                  <button
                    onClick={() => fileInput.current?.click()}
                    className="text-(--color-brand) underline underline-offset-2"
                  >
                    scegli un file
                  </button>
                </p>
                <input
                  ref={fileInput}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void loadRosterFile(file)
                  }}
                  className="hidden"
                />
                <p className="text-xs text-(--color-fg-subtle)">
                  Sostituisce tutte le squadre della lega con quelle del file (i nomi
                  vengono risolti contro il database giocatori).
                </p>
              </div>

              {readError && <Notice>{readError}</Notice>}
              {report && (
                <Notice tone="info">
                  {report.teams} squadre importate · {report.playersResolved} giocatori
                  risolti.
                  {report.unresolved.length > 0 &&
                    ` ${report.unresolved.length} nomi non trovati nel database.`}
                  {report.ambiguous.length > 0 &&
                    ` ${report.ambiguous.length} nomi ambigui (preso il primo).`}
                </Notice>
              )}
            </section>

            <section>
              <h2 className="mb-2 text-sm font-semibold">
                Squadre <span className="font-normal text-(--color-fg-subtle)">({activeLeague.teams.length})</span>
              </h2>
              <div className="space-y-2">
                {activeLeague.teams.map((team) => (
                  <TeamCard
                    key={team.id}
                    team={team}
                    players={season.players}
                    playersByName={playersByName}
                    onSetMe={() => setTeamIsMe(activeLeague.id, team.id)}
                    onResolve={(sourceName, playerId) =>
                      resolveSlot(activeLeague.id, team.id, sourceName, playerId)
                    }
                  />
                ))}
                {activeLeague.teams.length === 0 && (
                  <p className="rounded-lg border border-dashed border-(--color-border) px-4 py-6 text-center text-xs text-(--color-fg-subtle)">
                    Nessuna squadra: importa un file rose qui sopra.
                  </p>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  )
}

function TeamCard({
  team,
  players,
  playersByName,
  onSetMe,
  onResolve,
}: {
  team: LeagueTeam
  players: SeasonPlayer[]
  playersByName: Map<string, SeasonPlayer[]>
  onSetMe: () => void
  onResolve: (sourceName: string, playerId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players])
  const unresolvedCount = team.roster.filter((s) => !s.playerId).length

  return (
    <div className="rounded-lg border border-(--color-border) bg-(--color-surface)">
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex flex-1 items-center gap-2 text-left text-sm"
        >
          <ChevronDown
            size={14}
            className={clsx('shrink-0 transition-transform', !open && '-rotate-90')}
          />
          <span className="font-medium">{team.name}</span>
          <span className="text-xs text-(--color-fg-subtle)">
            {team.roster.length} giocatori
          </span>
          {unresolvedCount > 0 && (
            <span className="text-xs text-(--color-warn)">{unresolvedCount} da risolvere</span>
          )}
        </button>
        <button
          onClick={onSetMe}
          title={team.isMe ? 'La tua squadra' : 'Segna come la tua squadra'}
          className={clsx(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded',
            team.isMe ? 'text-(--color-brand)' : 'text-(--color-fg-subtle) hover:text-(--color-fg-muted)',
          )}
        >
          <Star size={14} fill={team.isMe ? 'currentColor' : 'none'} />
        </button>
      </div>

      {open && (
        <div className="divide-y divide-(--color-border) border-t border-(--color-border)">
          {team.roster.map((slot) => {
            const player = byId.get(slot.playerId)
            const candidates = playersByName.get(slot.sourceName.toLowerCase()) ?? []
            return (
              <div key={slot.sourceName} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                {player ? (
                  <>
                    <span className="min-w-0 flex-1 truncate">{player.name}</span>
                    <ClubBadge club={player.real_team} />
                    <span className="w-16 shrink-0 text-right font-mono text-[11px] text-(--color-fg-subtle)">
                      {player.roles.join(', ')}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 flex-1 truncate text-(--color-warn)">
                      {slot.sourceName}
                    </span>
                    <select
                      defaultValue=""
                      onChange={(e) => e.target.value && onResolve(slot.sourceName, e.target.value)}
                      className="h-7 rounded border border-(--color-border) bg-(--color-surface-2) px-1 text-xs"
                    >
                      <option value="">Risolvi manualmente…</option>
                      {candidates.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.real_team})
                        </option>
                      ))}
                    </select>
                  </>
                )}
                <span className="w-12 shrink-0 text-right tabular-nums text-(--color-fg-subtle)">
                  {slot.cost ?? '—'}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Notice({ children, tone = 'warn' }: { children: React.ReactNode; tone?: 'warn' | 'info' }) {
  return (
    <p
      className="mt-2 flex items-start gap-2 rounded px-2.5 py-2 text-xs leading-snug"
      style={{
        color: `var(--color-${tone})`,
        background: `var(--color-${tone}-bg)`,
      }}
    >
      <AlertTriangle size={13} strokeWidth={2.5} className="mt-px shrink-0" />
      <span>{children}</span>
    </p>
  )
}
