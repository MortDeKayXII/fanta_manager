import { useRef, useState } from 'react'
import { AlertTriangle, FileUp, Trash2, Upload } from 'lucide-react'
import clsx from 'clsx'

import { parseMatchdayFile, type MatchdayParseResult } from '@/lib/matchdayImport'
import { parseFormationsFile } from '@/lib/lineupImport'
import { useSeason } from '@/store/season'
import type { TeamLineup } from '@/types'

/**
 * Weekly import of the official fantacalcio.it voti export (spec: "I inject
 * data about every match"). One file = one gameweek; re-importing the same
 * number overwrites it, since a correction sheet is common mid-week.
 */
export function SeasonMatchdaysScreen() {
  const { season, importGameweek, removeGameweek, importLineups } = useSeason()

  const [gameweekNumber, setGameweekNumber] = useState('')
  const [pending, setPending] = useState<MatchdayParseResult>()
  const [pendingLineups, setPendingLineups] = useState<TeamLineup[]>()
  const [lineupGameweek, setLineupGameweek] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [readError, setReadError] = useState<string>()
  const [outcome, setOutcome] = useState<string>()
  const fileInput = useRef<HTMLInputElement>(null)
  const lineupFileInput = useRef<HTMLInputElement>(null)

  async function loadFile(file: File) {
    setReadError(undefined)
    setOutcome(undefined)
    try {
      const parsed = await parseMatchdayFile(file)
      setPending(parsed)
      const m = file.name.match(/[Gg]iornata[_\s]?(\d+)/)
      if (m) setGameweekNumber(m[1])
    } catch {
      setReadError(`Impossibile leggere "${file.name}".`)
    }
  }

  async function loadLineupFile(file: File, gameweekNum?: string) {
    setReadError(undefined)
    setOutcome(undefined)
    try {
      const gw = gameweekNum ? Number(gameweekNum) : 1
      const lineups = await parseFormationsFile(file, gw)
      setPendingLineups(lineups)
      setLineupGameweek(gw.toString())
    } catch {
      setReadError(`Impossibile leggere "${file.name}".`)
    }
  }

  function commit() {
    const n = Number(gameweekNumber)
    if (!pending || !Number.isInteger(n) || n <= 0) return
    importGameweek(n, pending.entries)
    setOutcome(`Giornata ${n}: ${pending.entries.length} giocatori importati.`)
    setPending(undefined)
    setGameweekNumber('')
    if (fileInput.current) fileInput.current.value = ''
  }

  function commitLineups() {
    if (!pendingLineups || !lineupGameweek) return
    importLineups(pendingLineups)
    setOutcome(`Formazioni giornata ${lineupGameweek}: ${pendingLineups.length} squadre importate.`)
    setPendingLineups(undefined)
    setLineupGameweek('')
    if (lineupFileInput.current) lineupFileInput.current.value = ''
  }

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto max-w-4xl space-y-6">
        <section>
          <h2 className="mb-2 text-sm font-semibold">Importa una giornata</h2>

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
              Trascina qui il file "Voti_Fantacalcio_..." (.xlsx), oppure{' '}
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
                if (file) void loadFile(file)
              }}
              className="hidden"
            />
            <p className="text-xs text-(--color-fg-subtle)">
              Formato ufficiale fantacalcio.it — i voti per squadra sono riconosciuti
              automaticamente.
            </p>
          </div>

          {readError && <Notice>{readError}</Notice>}
          {outcome && <Notice tone="info">{outcome}</Notice>}

          {pending && (
            <div className="mt-3 rounded-lg border border-(--color-border) bg-(--color-surface) p-4">
              {pending.issues.map((issue, i) => (
                <Notice key={i}>{issue}</Notice>
              ))}
              {pending.entries.length > 0 && (
                <>
                  <p className="text-xs text-(--color-fg-muted)">
                    {pending.entries.length} giocatori riconosciuti su {pending.teams.length}{' '}
                    squadre.
                  </p>
                  <label className="mt-3 flex items-center gap-2 text-sm">
                    <span className="text-(--color-fg-subtle)">Numero giornata</span>
                    <input
                      type="number"
                      min={1}
                      value={gameweekNumber}
                      onChange={(e) => setGameweekNumber(e.target.value)}
                      className="h-8 w-20 rounded-md border border-(--color-border) bg-(--color-surface-2) px-2 text-sm tabular-nums"
                    />
                  </label>
                  <button
                    onClick={commit}
                    disabled={!Number.isInteger(Number(gameweekNumber)) || Number(gameweekNumber) <= 0}
                    className="mt-3 flex h-9 items-center gap-2 rounded-md bg-(--color-brand) px-3 text-sm font-semibold text-(--color-brand-fg) hover:bg-(--color-brand-strong) disabled:opacity-50"
                  >
                    <Upload size={14} />
                    Importa giornata {gameweekNumber || '…'}
                  </button>
                </>
              )}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold">Importa formazioni in campo</h2>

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
              if (file) void loadLineupFile(file, lineupGameweek)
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
              Trascina qui il file "formazioni_..." (da fantacalcio.it), oppure{' '}
              <button
                onClick={() => lineupFileInput.current?.click()}
                className="text-(--color-brand) underline underline-offset-2"
              >
                scegli un file
              </button>
            </p>
            <input
              ref={lineupFileInput}
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void loadLineupFile(file, lineupGameweek)
              }}
              className="hidden"
            />
            <p className="text-xs text-(--color-fg-subtle)">
              File "Formazioni in campo" con i dettagli delle rose e dei voti per giornata.
            </p>
          </div>

          {pendingLineups && (
            <div className="mt-3 rounded-lg border border-(--color-border) bg-(--color-surface) p-4">
              <p className="text-xs text-(--color-fg-muted)">
                {pendingLineups.length} squadre riconosciute.
              </p>
              <label className="mt-3 flex items-center gap-2 text-sm">
                <span className="text-(--color-fg-subtle)">Numero giornata</span>
                <input
                  type="number"
                  min={1}
                  value={lineupGameweek}
                  onChange={(e) => setLineupGameweek(e.target.value)}
                  className="h-8 w-20 rounded-md border border-(--color-border) bg-(--color-surface-2) px-2 text-sm tabular-nums"
                />
              </label>
              <button
                onClick={commitLineups}
                disabled={!Number.isInteger(Number(lineupGameweek)) || Number(lineupGameweek) <= 0}
                className="mt-3 flex h-9 items-center gap-2 rounded-md bg-(--color-brand) px-3 text-sm font-semibold text-(--color-brand-fg) hover:bg-(--color-brand-strong) disabled:opacity-50"
              >
                <Upload size={14} />
                Importa formazioni giornata {lineupGameweek || '…'}
              </button>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold">
            Giornate importate
            <span className="ml-1.5 font-normal text-(--color-fg-subtle)">
              {season.gameweeks.length}
            </span>
          </h2>
          <div className="divide-y divide-(--color-border) overflow-hidden rounded-lg border border-(--color-border) bg-(--color-surface)">
            {[...season.gameweeks]
              .sort((a, b) => b.number - a.number)
              .map((gw) => (
                <div key={gw.number} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <span className="font-semibold">Giornata {gw.number}</span>
                  <span className="text-xs text-(--color-fg-subtle)">
                    {gw.entries.length} giocatori
                  </span>
                  <span className="ml-auto text-[11px] text-(--color-fg-subtle)">
                    importata il {new Date(gw.imported_at).toLocaleDateString('it-IT')}
                  </span>
                  <button
                    onClick={() => removeGameweek(gw.number)}
                    title="Rimuovi"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-(--color-border) text-(--color-fg-subtle) hover:bg-(--color-surface-2) hover:text-(--color-danger)"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            {season.gameweeks.length === 0 && (
              <p className="px-3 py-4 text-center text-xs text-(--color-fg-subtle)">
                Nessuna giornata importata.
              </p>
            )}
          </div>
        </section>
      </div>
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
