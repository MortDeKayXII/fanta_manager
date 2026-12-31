import { useMemo, useState } from 'react'
import { ChevronDown, Flame, TrendingDown, Users } from 'lucide-react'
import clsx from 'clsx'

import { ClubBadge } from '@/components/badges'
import { SoccerField } from '@/components/SoccerField'
import { EmptyState, StatTile } from '@/components/meters'
import type { BestFormationResult } from '@/lib/formationOptimizer'
import {
  benchAssetsForTrade,
  benchCandidates,
  opponentNeeds,
  rosterPlayers,
  rosteredPlayerIds,
  scoreOf,
  teamBestFormation,
  teamWeeklyPoints,
  THRESHOLDS,
  tradeTargets,
} from '@/lib/seasonAnalysis'
import { useSeason } from '@/store/season'
import type { LeagueTeam, SeasonPlayer } from '@/types'

export function SeasonAnalysisScreen() {
  const { season, activeLeague } = useSeason()

  if (season.players.length === 0) {
    return (
      <Centered
        title="Nessun dato ancora"
        hint='Importa prima la lista giocatori in "Giocatori".'
      />
    )
  }
  if (!activeLeague) {
    return (
      <Centered
        title="Nessuna lega selezionata"
        hint='Crea o seleziona una lega in "Leghe", poi importa le rose.'
      />
    )
  }
  const myTeam = activeLeague.teams.find((t) => t.isMe)
  if (!myTeam) {
    return (
      <Centered
        title="Segna la tua squadra"
        hint={`In "Leghe", apri ${activeLeague.name} e indica quale squadra è la tua.`}
      />
    )
  }

  return <LeagueAnalysis myTeam={myTeam} />
}

function LeagueAnalysis({ myTeam }: { myTeam: LeagueTeam }) {
  const { season, activeLeague } = useSeason()
  const league = activeLeague!

  // Filter gameweeks to league's tournament window
  const leagueGameweeks = useMemo(() => {
    return season.gameweeks.filter((gw) => {
      const inRange =
        (!league.startGameweek || gw.number >= league.startGameweek) &&
        (!league.endGameweek || gw.number <= league.endGameweek)
      return inRange
    })
  }, [season.gameweeks, league.startGameweek, league.endGameweek])

  const myRoster = useMemo(
    () => rosterPlayers(myTeam, season.players),
    [myTeam, season.players],
  )
  const opponents = useMemo(
    () =>
      league.teams
        .filter((t) => t.id !== myTeam.id)
        .map((team) => ({ team, roster: rosterPlayers(team, season.players) })),
    [league.teams, myTeam.id, season.players],
  )

  const myFormation = useMemo(
    () => teamBestFormation(myRoster, leagueGameweeks),
    [myRoster, leagueGameweeks],
  )
  const weekly = useMemo(
    () => teamWeeklyPoints(leagueGameweeks, myRoster),
    [leagueGameweeks, myRoster],
  )
  const bench = useMemo(
    () => benchCandidates(myRoster, leagueGameweeks),
    [myRoster, leagueGameweeks],
  )

  const rosteredIds = useMemo(() => rosteredPlayerIds(league), [league])
  const targets = useMemo(
    () => tradeTargets(myRoster, season.players, rosteredIds, leagueGameweeks),
    [myRoster, season.players, rosteredIds, leagueGameweeks],
  )

  const needs = useMemo(
    () => opponentNeeds(opponents, leagueGameweeks),
    [opponents, leagueGameweeks],
  )
  const myBench = myFormation
    ? myFormation.bench
    : myRoster
  const benchAssets = useMemo(
    () => benchAssetsForTrade(myBench, leagueGameweeks, needs),
    [myBench, leagueGameweeks, needs],
  )

  const lastWeek = weekly[weekly.length - 1]
  const avgWeekly =
    weekly.length > 0
      ? Math.round((weekly.reduce((s, w) => s + w.total, 0) / weekly.length) * 100) / 100
      : undefined

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile
            label="Giocatori in rosa"
            value={myRoster.length}
            hint={`lega: ${league.name}`}
          />
          <StatTile
            label="Ultima giornata"
            value={lastWeek ? `${lastWeek.total}` : '—'}
            hint={lastWeek ? `giornata ${lastWeek.gameweek} · ${lastWeek.playersScored} in campo` : 'nessuna giornata'}
          />
          <StatTile label="Media a giornata" value={avgWeekly ?? '—'} />
          <StatTile
            label="Da valutare in panchina"
            value={bench.length}
            tone={bench.length > 0 ? 'warn' : 'neutral'}
          />
        </div>

        {weekly.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold">Andamento punti per giornata</h2>
            <div className="rounded-lg border border-(--color-border) bg-(--color-surface) p-4">
              <div className="flex items-end gap-1.5" style={{ height: 96 }}>
                {weekly.map((w) => {
                  const max = Math.max(1, ...weekly.map((x) => x.total))
                  const h = Math.max(4, (w.total / max) * 100)
                  return (
                    <div key={w.gameweek} className="flex flex-1 flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t"
                        style={{ height: `${h}%`, background: 'var(--color-brand)' }}
                        title={`Giornata ${w.gameweek}: ${w.total} pt`}
                      />
                      <span className="text-[10px] text-(--color-fg-subtle)">{w.gameweek}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-2 text-sm font-semibold">La tua formazione migliore</h2>
          <FormationCard formation={myFormation} gameweeks={leagueGameweeks} highlight teamName={myTeam.name} />
        </section>

        <section>
          <header className="mb-2 flex items-center gap-2">
            <TrendingDown size={15} className="text-(--color-warn)" />
            <h2 className="text-sm font-semibold">
              Da valutare in panchina — tuoi giocatori sotto forma
            </h2>
          </header>
          <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
            Media fantavoto {'<'} {THRESHOLDS.benchForm} nelle ultime {THRESHOLDS.window}{' '}
            giornate giocate, oppure nessuna presenza recente.
          </p>
          <ListTable
            rows={bench.map((b) => ({
              name: b.player.name,
              team: b.player.real_team,
              roles: b.player.roles.join(', '),
              value: b.reason === 'not_playing' ? 'non gioca' : `${b.form.avg} (${b.form.played}g)`,
            }))}
            emptyLabel="Nessun giocatore sotto forma: la rosa sta rendendo."
          />
        </section>

        <section>
          <header className="mb-2 flex items-center gap-2">
            <Flame size={15} className="text-(--color-brand)" />
            <h2 className="text-sm font-semibold">Obiettivi per te</h2>
          </header>
          <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
            Svincolati (non in nessuna rosa della lega) in forma (media fantavoto ≥{' '}
            {THRESHOLDS.targetForm}) nei ruoli dove la tua rosa rende meno.
          </p>
          <ListTable
            rows={targets.map((t) => ({
              name: t.player.name,
              team: t.player.real_team,
              roles: t.player.roles.join(', '),
              value: `${t.form.avg} (${t.form.played}g)`,
            }))}
            emptyLabel="Nessun obiettivo evidente al momento."
          />
        </section>

        {benchAssets.length > 0 && (
          <section>
            <header className="mb-2 flex items-center gap-2">
              <Users size={15} className="text-(--color-brand)" />
              <h2 className="text-sm font-semibold">
                I tuoi giocatori utili ai tuoi avversari
              </h2>
            </header>
            <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
              Fuori dalla tua formazione migliore, in forma, in un ruolo dove un avversario
              è debole — possibili monete di scambio.
            </p>
            <div className="overflow-auto rounded-lg border border-(--color-border) bg-(--color-surface)">
              <table className="w-full text-sm">
                <tbody>
                  {benchAssets.map((a) => (
                    <tr key={a.player.id} className="border-t border-(--color-border) first:border-t-0">
                      <td className="px-3 py-1.5">{a.player.name}</td>
                      <td className="px-3 py-1.5">
                        <ClubBadge club={a.player.real_team} />
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{a.form.avg}</td>
                      <td className="px-3 py-1.5 text-[11px] text-(--color-fg-subtle)">
                        utile a: {[...new Set(a.wantedBy.map((w) => w.team.name))].join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {opponents.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold">Formazioni degli avversari</h2>
            <div className="space-y-2">
              {opponents.map(({ team, roster }) => (
                <OpponentFormation key={team.id} team={team} roster={roster} gameweeks={leagueGameweeks} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

function OpponentFormation({
  team,
  roster,
  gameweeks,
}: {
  team: LeagueTeam
  roster: SeasonPlayer[]
  gameweeks: import('@/types').Gameweek[]
}) {
  const [open, setOpen] = useState(false)
  const formation = useMemo(() => teamBestFormation(roster, gameweeks), [roster, gameweeks])

  return (
    <div className="rounded-lg border border-(--color-border) bg-(--color-surface)">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
      >
        <ChevronDown size={14} className={clsx('shrink-0 transition-transform', !open && '-rotate-90')} />
        <span className="font-medium">{team.name}</span>
        <span className="text-xs text-(--color-fg-subtle)">
          {formation ? formation.formation.label : 'rosa incompleta'}
        </span>
        <span className="ml-auto text-xs tabular-nums text-(--color-fg-subtle)">
          {formation ? `${formation.totalScore.toFixed(1)} pt stimati` : ''}
        </span>
      </button>
      {open && (
        <div className="border-t border-(--color-border) p-3">
          <FormationCard formation={formation} gameweeks={gameweeks} teamName={team.name} />
        </div>
      )}
    </div>
  )
}

function FormationCard({
  formation,
  gameweeks,
  highlight,
  teamName,
}: {
  formation: BestFormationResult | undefined
  gameweeks: import('@/types').Gameweek[]
  highlight?: boolean
  teamName?: string
}) {
  if (!formation) {
    return <EmptyState title="Rosa insufficiente per completare una formazione." />
  }

  return (
    <div className="space-y-4">
      <SoccerField
        teamName={teamName || formation.formation.label}
        formation={formation.formation.label}
        players={formation.starters.map((s) => ({
          name: s.player.name,
          role: s.player.roles[0],
          score: s.score,
        }))}
        totalScore={formation.totalScore}
      />
      <div
        className={clsx(
          'rounded-lg border p-4',
          highlight ? 'border-(--color-brand) bg-(--color-surface)' : 'border-(--color-border)',
        )}
      >
        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-sm font-semibold">{formation.formation.label}</span>
          <span className="text-xs tabular-nums text-(--color-fg-subtle)">
            {formation.totalScore.toFixed(1)} pt stimati (media per titolare{' '}
            {(formation.totalScore / formation.starters.length).toFixed(2)})
          </span>
        </div>
        <div className="grid gap-1.5 sm:grid-cols-2">
        {formation.starters
          .slice()
          .sort((a, b) => a.position.row - b.position.row)
          .map(({ position, player, score }) => (
            <div
              key={position.id}
              className="flex items-center gap-2 rounded bg-(--color-surface-2) px-2 py-1 text-xs"
            >
              <span className="w-14 shrink-0 font-mono text-(--color-fg-subtle)">
                {position.label}
              </span>
              <span className="min-w-0 flex-1 truncate">{player.name}</span>
              <ClubBadge club={player.real_team} />
              <span className="w-10 shrink-0 text-right tabular-nums">{score}</span>
            </div>
          ))}
        </div>
        {formation.bench.length > 0 && (
          <div className="mt-3 border-t border-(--color-border) pt-2">
            <p className="mb-1 text-[11px] text-(--color-fg-subtle)">Panchina</p>
            <div className="flex flex-wrap gap-1.5">
              {formation.bench.map((p) => (
                <span
                  key={p.id}
                  className="rounded bg-(--color-surface-3) px-1.5 py-0.5 text-[11px] text-(--color-fg-muted)"
                >
                  {p.name} ({scoreOf(gameweeks, p)})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ListTable({
  rows,
  emptyLabel,
}: {
  rows: { name: string; team: string; roles: string; value: string }[]
  emptyLabel: string
}) {
  if (rows.length === 0) {
    return <EmptyState title={emptyLabel} />
  }
  return (
    <div className="overflow-auto rounded-lg border border-(--color-border) bg-(--color-surface)">
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-(--color-border) first:border-t-0">
              <td className="px-3 py-1.5">
                <Users size={11} className="mr-1.5 inline text-(--color-fg-subtle)" />
                {r.name}
              </td>
              <td className="px-3 py-1.5">
                <ClubBadge club={r.team} />
              </td>
              <td className="px-3 py-1.5 font-mono text-xs text-(--color-fg-subtle)">
                {r.roles}
              </td>
              <td className="px-3 py-1.5 text-right tabular-nums">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Centered({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="h-full overflow-auto p-4">
      <EmptyState className="mx-auto mt-10 max-w-lg" title={title} hint={hint} />
    </div>
  )
}
