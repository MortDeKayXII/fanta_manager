import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, FileUp, Merge, Replace, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'

import { ClubBadge } from '@/components/badges'
import {
  buildSeasonPlayers,
  guessSeasonMapping,
  missingSeasonFields,
  tableFromText,
  tableFromWorkbookFile,
  type SeasonColumnMapping,
  type SeasonImportField,
} from '@/lib/seasonImport'
import type { ParsedTable } from '@/lib/import'
import { useSeason } from '@/store/season'

/**
 * Import for the full player list (spec: "generic data for the full player
 * list"). Deliberately format-agnostic: an .xlsx export (one sheet per role,
 * repeated header) or a pasted CSV/TSV both land here as the same column
 * table, mapped by hand exactly like the draft's Setup screen.
 */

const TARGET_FIELDS: { key: SeasonImportField; label: string }[] = [
  { key: 'name', label: 'name' },
  { key: 'real_team', label: 'real_team' },
  { key: 'roles', label: 'roles[]' },
  { key: 'price', label: 'price' },
  { key: 'tier', label: 'tier (fascia)' },
  { key: 'starter_pct', label: 'titolarità' },
  { key: 'reliability', label: 'affidabilità' },
  { key: 'note', label: 'nota' },
  { key: 'avg_vote', label: 'media voto' },
  { key: 'avg_fanta_vote', label: 'media fantavoto' },
  { key: 'appearances', label: 'presenze' },
  { key: 'expected_fanta_vote', label: 'fantavoto atteso' },
  { key: 'minutes', label: 'minuti' },
  { key: 'goals', label: 'gol' },
  { key: 'assists', label: 'assist' },
  { key: 'yellow_cards', label: 'ammonizioni' },
  { key: 'red_cards', label: 'espulsioni' },
  { key: 'penalties_scored', label: 'rigori segnati' },
  { key: 'penalties_missed', label: 'rigori sbagliati' },
  { key: 'penalties_saved', label: 'rigori parati' },
  { key: 'goals_conceded', label: 'gol subiti' },
  { key: '', label: '— ignora —' },
]

export function SeasonPlayersScreen() {
  const { season, newSeasonPlayerId, mergePlayers, replacePlayers } = useSeason()

  const [table, setTable] = useState<ParsedTable>()
  const [mapping, setMapping] = useState<SeasonColumnMapping>({})
  const [dragOver, setDragOver] = useState(false)
  const [paste, setPaste] = useState('')
  const [outcome, setOutcome] = useState<string>()
  const [readError, setReadError] = useState<string>()
  const fileInput = useRef<HTMLInputElement>(null)

  const result = useMemo(
    () => (table ? buildSeasonPlayers(table, mapping, newSeasonPlayerId) : undefined),
    // newSeasonPlayerId reads the clock; re-deriving ids per mapping edit is harmless.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [table, mapping],
  )

  const missing = missingSeasonFields(mapping)
  const canCommit = !!result && result.players.length > 0 && missing.length === 0

  function onParsed(parsed: ParsedTable) {
    if (parsed.headers.length === 0) {
      setReadError('Il file sembra vuoto.')
      setTable(undefined)
      return
    }
    setReadError(undefined)
    setOutcome(undefined)
    setTable(parsed)
    setMapping(guessSeasonMapping(parsed.headers))
  }

  async function loadFile(file: File) {
    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        onParsed(await tableFromWorkbookFile(file))
      } else {
        onParsed(tableFromText(await file.text()))
      }
    } catch {
      setReadError(`Impossibile leggere "${file.name}".`)
    }
  }

  function commit(mode: 'merge' | 'replace') {
    if (!result) return
    if (mode === 'replace') {
      replacePlayers(result.players)
      setOutcome(`Database sostituito: ${result.players.length} giocatori.`)
    } else {
      const r = mergePlayers(result.players)
      setOutcome(`Aggiornati ${r.updated}, aggiunti ${r.added}.`)
    }
    setTable(undefined)
    setPaste('')
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto max-w-5xl space-y-6">
        <section>
          <h2 className="mb-2 text-sm font-semibold">1 · Importa la lista giocatori</h2>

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
              if (file) void loadFile(file)
            }}
            className={clsx(
              'flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-8 text-center transition-colors',
              dragOver
                ? 'border-(--color-brand) bg-(--color-surface-2)'
                : 'border-(--color-border-strong) bg-(--color-surface)',
            )}
          >
            <FileUp size={22} className="text-(--color-fg-subtle)" />
            <p className="text-sm">
              Trascina qui il file .xlsx/.csv, oppure{' '}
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
              accept=".csv,.tsv,.txt,.xlsx,.xls"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void loadFile(file)
              }}
              className="hidden"
            />
            <p className="text-xs text-(--color-fg-subtle)">
              Qualsiasi formato con colonne nome/ruolo/squadra — le colonne si
              associano al passo successivo.
            </p>
          </div>

          <details className="mt-2" open={!table && paste.length > 0}>
            <summary className="cursor-pointer text-xs text-(--color-fg-muted)">
              …oppure incolla direttamente i dati
            </summary>
            <textarea
              rows={4}
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              className="mt-2 w-full rounded-md border border-(--color-border) bg-(--color-surface-2) p-2 font-mono text-xs placeholder:text-(--color-fg-subtle)"
            />
            <button
              onClick={() => onParsed(tableFromText(paste))}
              disabled={paste.trim().length === 0}
              className="mt-1 h-8 rounded-md border border-(--color-border) px-2.5 text-xs text-(--color-fg-muted) hover:bg-(--color-surface-2) disabled:opacity-50"
            >
              Analizza il testo incollato
            </button>
          </details>

          {readError && <Notice>{readError}</Notice>}
          {outcome && <Notice tone="info">{outcome}</Notice>}
        </section>

        {table && result ? (
          <section>
            <div className="mb-2 flex flex-wrap items-baseline gap-2">
              <h2 className="text-sm font-semibold">2 · Associa le colonne</h2>
              <span className="text-xs text-(--color-fg-subtle)">
                {table.rows.length} righe
              </span>
              <button
                onClick={() => setMapping(guessSeasonMapping(table.headers))}
                className="ml-auto h-8 rounded-md border border-(--color-border) px-2.5 text-xs text-(--color-fg-muted) hover:bg-(--color-surface-2)"
              >
                Rileva di nuovo
              </button>
            </div>

            <div className="grid gap-3 rounded-lg border border-(--color-border) bg-(--color-surface) p-4 sm:grid-cols-2 lg:grid-cols-3">
              {table.headers.map((col, i) => (
                <label key={`${col}-${i}`} className="flex flex-col gap-1">
                  <span
                    title={col}
                    className="truncate font-mono text-[11px] text-(--color-fg-subtle)"
                  >
                    {col || `(colonna ${i + 1})`}
                  </span>
                  <select
                    value={mapping[col] ?? ''}
                    onChange={(e) =>
                      setMapping((m) => ({
                        ...m,
                        [col]: e.target.value as SeasonImportField,
                      }))
                    }
                    className="h-8 rounded-md border border-(--color-border) bg-(--color-surface-2) px-2 text-xs"
                  >
                    {TARGET_FIELDS.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <span className="truncate text-[11px] text-(--color-fg-subtle)">
                    es. {table.rows[0]?.[i] || '—'}
                  </span>
                </label>
              ))}
            </div>

            {missing.length > 0 && (
              <Notice>
                Manca l'associazione per: <strong>{missing.join(', ')}</strong>.
              </Notice>
            )}
            {result.issues.map((issue, i) => (
              <Notice key={i}>{issue}</Notice>
            ))}

            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-(--color-fg-subtle)">
                {result.players.length} giocatori pronti
                {result.skipped > 0 && ` · ${result.skipped} righe scartate`}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => commit('merge')}
                disabled={!canCommit}
                className="flex h-9 items-center gap-2 rounded-md bg-(--color-brand) px-3 text-sm font-semibold text-(--color-brand-fg) hover:bg-(--color-brand-strong) disabled:opacity-50"
              >
                <Merge size={14} />
                Aggiorna il database ({result.players.length})
              </button>
              <button
                onClick={() => commit('replace')}
                disabled={!canCommit}
                className="flex h-9 items-center gap-2 rounded-md border border-(--color-border) px-3 text-sm text-(--color-fg-muted) hover:bg-(--color-surface-2) disabled:opacity-50"
              >
                <Replace size={14} />
                Sostituisci tutto
              </button>
              <button
                onClick={() => {
                  setTable(undefined)
                  setOutcome(undefined)
                }}
                className="flex h-9 items-center gap-2 rounded-md border border-(--color-border) px-3 text-sm text-(--color-fg-subtle) hover:bg-(--color-surface-2)"
              >
                <X size={14} />
                Annulla
              </button>
            </div>
          </section>
        ) : (
          <PlayerList players={season.players} />
        )}
      </div>
    </div>
  )
}

function PlayerList({ players }: { players: import('@/types').SeasonPlayer[] }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return players
      .filter((p) => {
        if (q && !p.name.toLowerCase().includes(q) && !p.real_team.toLowerCase().includes(q))
          return false
        return true
      })
      .slice(0, 100)
  }, [players, query])

  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline gap-2">
        <h2 className="text-sm font-semibold">
          2 · Database attuale
          <span className="ml-1.5 font-normal text-(--color-fg-subtle)">
            {players.length} giocatori
          </span>
        </h2>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cerca nome o squadra"
          className="ml-auto h-8 w-52 rounded-md border border-(--color-border) bg-(--color-surface-2) px-2 text-xs"
        />
      </div>
      <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
        Database stats globale, condiviso da tutte le leghe. Le rose (chi possiede chi) si
        gestiscono in "Leghe".
      </p>

      <div className="divide-y divide-(--color-border) overflow-hidden rounded-lg border border-(--color-border) bg-(--color-surface)">
        {shown.map((p) => (
          <div
            key={p.id}
            onClick={() => navigate(`/season/players/${p.id}`)}
            className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm hover:bg-(--color-surface-2)"
          >
            <span className="min-w-0 flex-1 truncate">{p.name}</span>
            <ClubBadge club={p.real_team} />
            <span className="w-16 shrink-0 text-right font-mono text-[11px] text-(--color-fg-subtle)">
              {p.roles.join(', ')}
            </span>
            <span className="w-16 shrink-0 text-right text-[11px] text-(--color-fg-subtle)">
              {p.tier ?? '—'}
            </span>
            <span className="w-14 shrink-0 text-right tabular-nums">
              {p.stats.avg_fanta_vote ?? '—'}
            </span>
          </div>
        ))}
        {shown.length === 0 && (
          <p className="px-3 py-4 text-center text-xs text-(--color-fg-subtle)">
            {players.length === 0
              ? 'Nessun giocatore: importa una lista qui sopra.'
              : 'Nessun risultato.'}
          </p>
        )}
      </div>
      {players.length > shown.length && (
        <p className="mt-1 text-[11px] text-(--color-fg-subtle)">
          Mostrati {shown.length} di {players.length} — restringi con la ricerca.
        </p>
      )}
    </section>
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
