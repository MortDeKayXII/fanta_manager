import { useMemo, useState } from 'react'
import { Check, Flame, Minus, TrendingDown, Users } from 'lucide-react'
import clsx from 'clsx'
import { useNavigate } from 'react-router-dom'

import { ClubBadge } from '@/components/badges'
import { SoccerField } from '@/components/SoccerField'
import { EmptyState } from '@/components/meters'
import type { BestFormationResult } from '@/lib/formationOptimizer'
import {
  GOOD_PLAYER_PCT,
  GOOD_STARTER_PCT,
  bestRolePercentile,
  opponentNeeds,
  playerOwnershipMap,
  rolePercentile,
  rosterPlayers,
  rosteredPlayerIds,
  scoreComponents,
  scoreOf,
  teamBestFormation,
  teamWeeklyPoints,
  tradeTargets,
  weakFormationRoles,
  type WeakSlot,
} from '@/lib/seasonAnalysis'
import { useSeason } from '@/store/season'
import type { Gameweek, LeagueTeam, MantraRole, SeasonPlayer } from '@/types'

export function SeasonAnalysisScreen() {
  const { season, activeLeague } = useSeason()

  if (season.players.length === 0) {
    return <Centered title="Nessun dato ancora" hint='Importa prima la lista giocatori in "Giocatori".' />
  }
  if (!activeLeague) {
    return <Centered title="Nessuna lega selezionata" hint='Crea o seleziona una lega in "Leghe", poi importa le rose.' />
  }
  const myTeam = activeLeague.teams.find((t) => t.isMe)
  if (!myTeam) {
    return <Centered title="Segna la tua squadra" hint={`In "Leghe", apri ${activeLeague.name} e indica quale squadra è la tua.`} />
  }

  return <LeagueAnalysis myTeam={myTeam} />
}

function LeagueAnalysis({ myTeam }: { myTeam: LeagueTeam }) {
  const { season, activeLeague } = useSeason()
  const league = activeLeague!
  const [tab, setTab] = useState<'my' | 'opp'>('my')

  const leagueGameweeks = useMemo(() => {
    return season.gameweeks.filter((gw) => {
      return (
        (!league.startGameweek || gw.number >= league.startGameweek) &&
        (!league.endGameweek || gw.number <= league.endGameweek)
      )
    })
  }, [season.gameweeks, league.startGameweek, league.endGameweek])

  const myRoster = useMemo(() => rosterPlayers(myTeam, season.players), [myTeam, season.players])

  const opponents = useMemo(
    () =>
      league.teams
        .filter((t) => t.id !== myTeam.id)
        .map((team) => ({ team, roster: rosterPlayers(team, season.players) })),
    [league.teams, myTeam.id, season.players],
  )

  const myFormation = useMemo(() => teamBestFormation(myRoster, leagueGameweeks), [myRoster, leagueGameweeks])

  const weekly = useMemo(() => teamWeeklyPoints(leagueGameweeks, myRoster), [leagueGameweeks, myRoster])

  const rosteredIds = useMemo(() => rosteredPlayerIds(league), [league])

  const needs = useMemo(
    () => opponentNeeds(opponents, leagueGameweeks, season.players),
    [opponents, leagueGameweeks, season.players],
  )

  const starterIds = useMemo(
    () => new Set(myFormation?.starters.map((s) => s.player.id) ?? []),
    [myFormation],
  )

  const myWeakData = useMemo(
    () => weakFormationRoles(myRoster, leagueGameweeks, season.players),
    [myRoster, leagueGameweeks, season.players],
  )
  const myWeakRoles = myWeakData.weakRoles
  const myWeakSlots = myWeakData.weakSlots

  const ownershipMap = useMemo(() => playerOwnershipMap(league), [league])

  // Bench players ≥ GOOD_PLAYER_PCT in at least one role, tagged with tier
  const myTradeAssets = useMemo(() => {
    const benchPlayers = myRoster.filter((p) => !starterIds.has(p.id))
    return benchPlayers
      .map((p) => {
        const qualifyingRoles = p.roles
          .map((role) => {
            const pct = rolePercentile(p, role, season.players)
            const tier: 'starter' | 'player' | null =
              pct >= GOOD_STARTER_PCT ? 'starter' : pct >= GOOD_PLAYER_PCT ? 'player' : null
            return { role, pct, tier }
          })
          .filter((x): x is { role: MantraRole; pct: number; tier: 'starter' | 'player' } => x.tier !== null)
          .sort((a, b) => b.pct - a.pct)
        if (qualifyingRoles.length === 0) return null
        // "Utile a": starter-quality (≥80th) can fill any weak slot (<80th);
        //            good-player (60-79th) can only fill very-weak slots (<60th)
        const wantedBy = [
          ...new Set(
            needs
              .filter(({ weakRoles, veryWeakRoles }) =>
                qualifyingRoles.some(({ role, tier }) =>
                  (tier === 'starter' && weakRoles.includes(role)) ||
                  (tier === 'player' && veryWeakRoles.includes(role)),
                ),
              )
              .map(({ team }) => team.name),
          ),
        ]
        return { player: p, qualifyingRoles, bestPct: qualifyingRoles[0].pct, wantedBy }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.bestPct - a.bestPct)
  }, [myRoster, starterIds, season.players, needs])

  const enrichedTargets = useMemo(() => {
    return tradeTargets(myRoster, season.players, rosteredIds, leagueGameweeks).map((t) => ({
      ...t,
      pct: bestRolePercentile(t.player, season.players),
      owner: ownershipMap.get(t.player.id),
    }))
  }, [myRoster, season.players, rosteredIds, leagueGameweeks, ownershipMap])

  return (
    <div className="h-full overflow-auto p-4">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Tab switcher */}
        <div className="flex gap-2">
          {(['my', 'opp'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={clsx(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                tab === t
                  ? 'bg-(--color-brand) text-(--color-brand-fg)'
                  : 'border border-(--color-border) text-(--color-fg-muted) hover:bg-(--color-surface-2)',
              )}
            >
              {t === 'my' ? 'La mia squadra' : 'Avversari'}
            </button>
          ))}
        </div>

        {tab === 'my' ? (
          <MyTeamTab
            myTeam={myTeam}
            myRoster={myRoster}
            myFormation={myFormation}
            leagueGameweeks={leagueGameweeks}
            weekly={weekly}
            myTradeAssets={myTradeAssets}
            enrichedTargets={enrichedTargets}
            starterIds={starterIds}
            myWeakRoles={myWeakRoles}
            myWeakSlots={myWeakSlots}
          />
        ) : (
          <OpponentsTab
            opponents={opponents}
            leagueGameweeks={leagueGameweeks}
            allPlayers={season.players}
          />
        )}
      </div>
    </div>
  )
}

function MyTeamTab({
  myTeam,
  myRoster,
  myFormation,
  leagueGameweeks,
  weekly,
  myTradeAssets,
  enrichedTargets,
  starterIds,
  myWeakRoles,
}: {
  myTeam: LeagueTeam
  myRoster: SeasonPlayer[]
  myFormation: BestFormationResult | undefined
  leagueGameweeks: Gameweek[]
  weekly: { gameweek: number; total: number; playersScored: number }[]
  myTradeAssets: { player: SeasonPlayer; qualifyingRoles: { role: MantraRole; pct: number; tier: 'starter' | 'player' }[]; bestPct: number; wantedBy: string[] }[]
  enrichedTargets: { player: SeasonPlayer; form: ReturnType<typeof import('@/lib/seasonAnalysis').recentForm>; pct: number; owner?: string }[]
  starterIds: Set<string>
  myWeakRoles: MantraRole[]
  myWeakSlots: WeakSlot[]
}) {
  const navigate = useNavigate()

  const rosterWithScores = useMemo(() => {
    return myRoster
      .map((p) => { const c = scoreComponents(leagueGameweeks, p); return { player: p, score: c.score, components: c } })
      .sort((a, b) => b.score - a.score)
  }, [myRoster, leagueGameweeks])

  return (
    <>
      {/* Weekly chart */}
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

      {/* Roster completo */}
      <section>
        <h2 className="mb-2 text-sm font-semibold">Rosa completa</h2>
        <div className="overflow-x-auto rounded-lg border border-(--color-border) bg-(--color-surface)">
          <table className="w-full text-sm">
            <thead className="border-b border-(--color-border) bg-(--color-surface-2)">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Nome</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Club</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Ruoli</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-(--color-fg-subtle)">Pres.</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-(--color-fg-subtle)">FMV</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-(--color-fg-subtle)">FMV Att.</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-(--color-fg-subtle)">Score</th>
                <th className="px-3 py-2 text-center text-xs font-semibold text-(--color-fg-subtle)">XI</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle) opacity-60">debug</th>
              </tr>
            </thead>
            <tbody>
              {rosterWithScores.map(({ player: p, score, components: c }) => {
                const scoreColor =
                  score === 0
                    ? 'var(--color-danger)'
                    : score > 6.5
                      ? 'var(--color-ok)'
                      : score >= 5.5
                        ? 'var(--color-warn)'
                        : 'var(--color-danger)'
                const inXI = starterIds.has(p.id)
                const debugText = c.path === 'not_playing'
                  ? 'NP — 0 presenze ultime 6'
                  : c.path === 'no_gameweeks'
                  ? `no-gw: base=${c.base.toFixed(2)}`
                  : `base=${c.base.toFixed(2)} apps=${c.appsInLast6}/6 rel=${c.reliabilityBonus >= 0 ? '+' : ''}${c.reliabilityBonus.toFixed(1)} fmv=${c.recentFmv?.toFixed(2) ?? '—'} Δ=${c.rawDelta !== undefined ? (c.rawDelta >= 0 ? '+' : '') + c.rawDelta.toFixed(2) : '—'} w=${c.presenceWeight?.toFixed(2)} perf=${c.perfDelta >= 0 ? '+' : ''}${c.perfDelta.toFixed(2)}`
                return (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/season/players/${p.id}`)}
                    className="cursor-pointer border-t border-(--color-border) hover:bg-(--color-surface-2)"
                  >
                    <td className="px-3 py-1.5 font-medium">{p.name}</td>
                    <td className="px-3 py-1.5"><ClubBadge club={p.real_team} /></td>
                    <td className="px-3 py-1.5 font-mono text-xs text-(--color-fg-subtle)">{p.roles.join(', ')}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">{p.stats.appearances ?? '—'}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">{p.stats.avg_fanta_vote?.toFixed(2) ?? '—'}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">{p.stats.expected_fanta_vote?.toFixed(2) ?? '—'}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs font-semibold" style={{ color: scoreColor }}>
                      {score > 0 ? score.toFixed(2) : 'NP'}
                    </td>
                    <td className="px-3 py-1.5 text-center">
                      {inXI ? (
                        <Check size={13} style={{ color: 'var(--color-ok)' }} className="inline" />
                      ) : (
                        <Minus size={13} className="inline text-(--color-fg-subtle)" />
                      )}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-[10px] text-(--color-fg-subtle) opacity-70 whitespace-nowrap">
                      {debugText}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Best formation */}
      <section>
        <h2 className="mb-2 text-sm font-semibold">La tua formazione migliore</h2>
        <FormationCard formation={myFormation} gameweeks={leagueGameweeks} highlight teamName={myTeam.name} />
      </section>

      {/* My weak roles */}
      {myWeakSlots.length > 0 && (
        <section>
          <header className="mb-2 flex items-center gap-2">
            <TrendingDown size={15} className="text-(--color-warn)" />
            <h2 className="text-sm font-semibold">Ruoli deboli nella tua formazione</h2>
          </header>
          <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
            Titolari sotto l'80° percentile nel loro ruolo, dal più critico al meno.
          </p>
          <div className="flex flex-wrap gap-2">
            {myWeakSlots.map(({ role, player, pct }) => (
              <div
                key={`${player.id}|${role}`}
                className="flex items-center gap-1.5 rounded-lg border border-(--color-warn) bg-(--color-warn)/10 px-2.5 py-1.5"
              >
                <span className="text-xs font-bold text-(--color-warn)">{role}</span>
                <span className="text-xs text-(--color-fg-muted)">{player.name}</span>
                <span
                  className="text-xs font-semibold"
                  style={{ color: pct < GOOD_PLAYER_PCT ? 'var(--color-danger)' : 'var(--color-warn)' }}
                >
                  {pct}°
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Trade assets — flat table, one row per player, inline per-role percentiles */}
      <section>
        <header className="mb-2 flex items-center gap-2">
          <Users size={15} className="text-(--color-brand)" />
          <h2 className="text-sm font-semibold">Asset da trattare — tuoi giocatori fuori XI ma di valore</h2>
        </header>
        <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
          Non in formazione titolare, al {GOOD_PLAYER_PCT}° percentile o superiore nel loro ruolo.{' '}
          <span className="font-semibold" style={{ color: 'var(--color-ok)' }}>Verde</span> = qualità da titolare (≥{GOOD_STARTER_PCT}°),{' '}
          <span className="font-semibold" style={{ color: 'var(--color-warn)' }}>ambra</span> = buon giocatore ({GOOD_PLAYER_PCT}–{GOOD_STARTER_PCT - 1}°).
        </p>
        {myTradeAssets.length === 0 ? (
          <EmptyState title="Nessun asset evidente fuori dalla formazione." />
        ) : (
          <div className="overflow-auto rounded-lg border border-(--color-border) bg-(--color-surface)">
            <table className="w-full text-sm">
              <tbody>
                {myTradeAssets.map(({ player: p, qualifyingRoles, wantedBy }) => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/season/players/${p.id}`)}
                    className="cursor-pointer border-t border-(--color-border) first:border-t-0 hover:bg-(--color-surface-2)"
                  >
                    <td className="px-3 py-2 font-medium">{p.name}</td>
                    <td className="px-3 py-2"><ClubBadge club={p.real_team} /></td>
                    <td className="px-3 py-2 font-mono text-xs text-(--color-fg-subtle)">{p.roles.join(', ')}</td>
                    <td className="px-3 py-2 tabular-nums text-xs">{p.stats.avg_fanta_vote?.toFixed(2) ?? '—'}</td>
                    <td className="px-3 py-2">
                      <span className="flex flex-wrap gap-x-3 gap-y-1">
                        {qualifyingRoles.map(({ role, pct, tier }) => (
                          <span
                            key={role}
                            className="whitespace-nowrap text-xs font-semibold"
                            style={{ color: tier === 'starter' ? 'var(--color-ok)' : 'var(--color-warn)' }}
                          >
                            {pct}° pct in {role}
                          </span>
                        ))}
                      </span>
                    </td>
                    {wantedBy.length > 0 && (
                      <td className="px-3 py-2 text-xs text-(--color-fg-subtle)">
                        utile a: {wantedBy.join(', ')}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Trade targets */}
      <section>
        <header className="mb-2 flex items-center gap-2">
          <Flame size={15} className="text-(--color-brand)" />
          <h2 className="text-sm font-semibold">Obiettivi da acquistare</h2>
        </header>
        <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
          In forma, nei ruoli dove la tua rosa rende meno.
        </p>
        {enrichedTargets.length === 0 ? (
          <EmptyState title="Nessun obiettivo evidente al momento." />
        ) : (
          <div className="overflow-auto rounded-lg border border-(--color-border) bg-(--color-surface)">
            <table className="w-full text-sm">
              <tbody>
                {enrichedTargets.map(({ player: p, form, pct, owner }) => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/season/players/${p.id}`)}
                    className="cursor-pointer border-t border-(--color-border) first:border-t-0 hover:bg-(--color-surface-2)"
                  >
                    <td className="px-3 py-1.5 font-medium">{p.name}</td>
                    <td className="px-3 py-1.5"><ClubBadge club={p.real_team} /></td>
                    <td className="px-3 py-1.5 font-mono text-xs text-(--color-fg-subtle)">{p.roles.join(', ')}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">{form.avg?.toFixed(2) ?? '—'} ({form.played}g)</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs" style={{ color: 'var(--color-ok)' }}>
                      {pct}° pct
                    </td>
                    <td className="px-3 py-1.5 text-xs text-(--color-fg-subtle)">
                      {owner ?? 'Svincolato'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

function OpponentsTab({
  opponents,
  leagueGameweeks,
  allPlayers,
}: {
  opponents: { team: LeagueTeam; roster: SeasonPlayer[] }[]
  leagueGameweeks: Gameweek[]
  allPlayers: SeasonPlayer[]
}) {
  const navigate = useNavigate()
  const [selectedIdx, setSelectedIdx] = useState(0)

  if (opponents.length === 0) {
    return <EmptyState title="Nessun avversario in questa lega." />
  }

  const { team, roster } = opponents[Math.min(selectedIdx, opponents.length - 1)]
  const formation = useMemo(() => teamBestFormation(roster, leagueGameweeks), [roster, leagueGameweeks])

  const starterIds = useMemo(
    () => new Set(formation?.starters.map((s) => s.player.id) ?? []),
    [formation],
  )

  const rosterWithScores = useMemo(
    () =>
      roster
        .map((p) => ({ player: p, score: scoreOf(leagueGameweeks, p) }))
        .sort((a, b) => b.score - a.score),
    [roster, leagueGameweeks],
  )

  const theirAssets = useMemo(() => {
    const benchPlayers = roster.filter((p) => !starterIds.has(p.id))
    return benchPlayers
      .map((p) => {
        const qualifyingRoles = p.roles
          .map((role) => {
            const pct = rolePercentile(p, role, allPlayers)
            const tier: 'starter' | 'player' | null =
              pct >= GOOD_STARTER_PCT ? 'starter' : pct >= GOOD_PLAYER_PCT ? 'player' : null
            return { role, pct, tier }
          })
          .filter((x): x is { role: MantraRole; pct: number; tier: 'starter' | 'player' } => x.tier !== null)
          .sort((a, b) => b.pct - a.pct)
        if (qualifyingRoles.length === 0) return null
        return { player: p, qualifyingRoles, bestPct: qualifyingRoles[0].pct }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.bestPct - a.bestPct)
  }, [roster, starterIds, allPlayers])

  const weakData = useMemo(
    () => weakFormationRoles(roster, leagueGameweeks, allPlayers),
    [roster, leagueGameweeks, allPlayers],
  )
  const weakRoles = weakData.weakRoles
  const weakSlots = weakData.weakSlots

  return (
    <>
      {/* Opponent switcher */}
      <div className="flex flex-wrap gap-1.5">
        {opponents.map(({ team: t }, i) => (
          <button
            key={t.id}
            onClick={() => setSelectedIdx(i)}
            className={clsx(
              'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
              selectedIdx === i
                ? 'border-(--color-brand) bg-(--color-brand) text-(--color-brand-fg)'
                : 'border-(--color-border) text-(--color-fg-muted) hover:bg-(--color-surface-2)',
            )}
          >
            {t.name}
          </button>
        ))}
      </div>

      {/* Their roster */}
      <section>
        <h2 className="mb-2 text-sm font-semibold">Rosa di {team.name}</h2>
        <div className="overflow-x-auto rounded-lg border border-(--color-border) bg-(--color-surface)">
          <table className="w-full text-sm">
            <thead className="border-b border-(--color-border) bg-(--color-surface-2)">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Nome</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Club</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-(--color-fg-subtle)">Ruoli</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-(--color-fg-subtle)">FMV</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-(--color-fg-subtle)">Score</th>
                <th className="px-3 py-2 text-center text-xs font-semibold text-(--color-fg-subtle)">XI</th>
              </tr>
            </thead>
            <tbody>
              {rosterWithScores.map(({ player: p, score }) => {
                const scoreColor =
                  score === 0
                    ? 'var(--color-danger)'
                    : score > 6.5
                      ? 'var(--color-ok)'
                      : score >= 5.5
                        ? 'var(--color-warn)'
                        : 'var(--color-danger)'
                return (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/season/players/${p.id}`)}
                    className="cursor-pointer border-t border-(--color-border) hover:bg-(--color-surface-2)"
                  >
                    <td className="px-3 py-1.5 font-medium">{p.name}</td>
                    <td className="px-3 py-1.5"><ClubBadge club={p.real_team} /></td>
                    <td className="px-3 py-1.5 font-mono text-xs text-(--color-fg-subtle)">{p.roles.join(', ')}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs">{p.stats.avg_fanta_vote?.toFixed(2) ?? '—'}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-xs font-semibold" style={{ color: scoreColor }}>
                      {score > 0 ? score.toFixed(2) : 'NP'}
                    </td>
                    <td className="px-3 py-1.5 text-center">
                      {starterIds.has(p.id) ? (
                        <Check size={13} style={{ color: 'var(--color-ok)' }} className="inline" />
                      ) : (
                        <Minus size={13} className="inline text-(--color-fg-subtle)" />
                      )}
                    </td>
                  </tr>
                )
              })}
              {rosterWithScores.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-xs text-(--color-fg-subtle)">
                    Rosa non importata.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Their formation */}
      <section>
        <h2 className="mb-2 text-sm font-semibold">Formazione migliore di {team.name}</h2>
        <FormationCard formation={formation} gameweeks={leagueGameweeks} teamName={team.name} />
      </section>

      {/* Their assets — flat table with inline per-role percentiles */}
      {theirAssets.length > 0 && (
        <section>
          <header className="mb-2 flex items-center gap-2">
            <Users size={15} className="text-(--color-brand)" />
            <h2 className="text-sm font-semibold">I loro asset fuori XI</h2>
          </header>
          <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
            Non in formazione titolare, al 60° percentile o superiore — potenziale obiettivo di scambio.
          </p>
          <div className="overflow-auto rounded-lg border border-(--color-border) bg-(--color-surface)">
            <table className="w-full text-sm">
              <tbody>
                {theirAssets.map(({ player: p, qualifyingRoles }) => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/season/players/${p.id}`)}
                    className="cursor-pointer border-t border-(--color-border) first:border-t-0 hover:bg-(--color-surface-2)"
                  >
                    <td className="px-3 py-2 font-medium">{p.name}</td>
                    <td className="px-3 py-2"><ClubBadge club={p.real_team} /></td>
                    <td className="px-3 py-2 font-mono text-xs text-(--color-fg-subtle)">{p.roles.join(', ')}</td>
                    <td className="px-3 py-2 tabular-nums text-xs">{p.stats.avg_fanta_vote?.toFixed(2) ?? '—'}</td>
                    <td className="px-3 py-2">
                      <span className="flex flex-wrap gap-x-3 gap-y-1">
                        {qualifyingRoles.map(({ role, pct, tier }) => (
                          <span
                            key={role}
                            className="whitespace-nowrap text-xs font-semibold"
                            style={{ color: tier === 'starter' ? 'var(--color-ok)' : 'var(--color-warn)' }}
                          >
                            {pct}° pct in {role}
                          </span>
                        ))}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Their weak roles */}
      {weakSlots.length > 0 && (
        <section>
          <header className="mb-2 flex items-center gap-2">
            <TrendingDown size={15} className="text-(--color-warn)" />
            <h2 className="text-sm font-semibold">Dove sono deboli</h2>
          </header>
          <p className="mb-2 text-[11px] text-(--color-fg-subtle)">
            Titolari nella loro formazione sotto l'80° percentile.
          </p>
          <div className="flex flex-wrap gap-2">
            {weakSlots.map(({ role, player, pct }) => (
              <div
                key={`${player.id}|${role}`}
                className="flex items-center gap-1.5 rounded-lg border border-(--color-warn) bg-(--color-warn)/10 px-2.5 py-1.5"
              >
                <span className="text-xs font-bold text-(--color-warn)">{role}</span>
                <span className="text-xs text-(--color-fg-muted)">{player.name}</span>
                <span
                  className="text-xs font-semibold"
                  style={{ color: pct < GOOD_PLAYER_PCT ? 'var(--color-danger)' : 'var(--color-warn)' }}
                >
                  {pct}°
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function FormationCard({
  formation,
  gameweeks,
  highlight,
  teamName,
}: {
  formation: BestFormationResult | undefined
  gameweeks: Gameweek[]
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
          roles: s.player.roles,
          score: s.score,
          row: s.position.row,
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
                <span className="w-14 shrink-0 font-mono text-(--color-fg-subtle)">{position.label}</span>
                <span className="min-w-0 flex-1 truncate">{player.name}</span>
                <ClubBadge club={player.real_team} />
                <span className="w-10 shrink-0 text-right tabular-nums">{typeof score === 'number' ? score.toFixed(2) : score}</span>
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
                  {p.name} ({scoreOf(gameweeks, p).toFixed(2)})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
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
