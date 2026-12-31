/**
 * Pure functions over a `SeasonData` + one league's rosters, turning raw
 * imports into the questions the season dashboard answers: how is my team
 * doing, which of my own players aren't earning their spot, who's a trade
 * target for me, and who out there — my bench included — would help an
 * opponent. Heuristic by nature: every threshold is named and adjustable
 * here rather than buried in a screen.
 */

import { bestFormation, type BestFormationResult } from '@/lib/formationOptimizer'
import type { Gameweek, LeagueTeam, MantraRole, MatchdayEntry, SeasonPlayer } from '@/types'

const key = (name: string, team: string) => `${name.toLowerCase()}|${team}`

/** Resolves a league team's roster slots into actual player records. */
export function rosterPlayers(team: LeagueTeam, players: SeasonPlayer[]): SeasonPlayer[] {
  const byId = new Map(players.map((p) => [p.id, p]))
  return team.roster
    .map((slot) => byId.get(slot.playerId))
    .filter((p): p is SeasonPlayer => !!p)
}

/** Every player across a league's teams, for "is this a free agent" checks. */
export function rosteredPlayerIds(league: { teams: LeagueTeam[] }): Set<string> {
  return new Set(league.teams.flatMap((t) => t.roster.map((s) => s.playerId).filter(Boolean)))
}

/** All matchday entries for one player, most recent gameweek last. */
export function entriesFor(
  gameweeks: Gameweek[],
  player: Pick<SeasonPlayer, 'name' | 'real_team'>,
): { gameweek: number; entry: MatchdayEntry }[] {
  const k = key(player.name, player.real_team)
  return [...gameweeks]
    .sort((a, b) => a.number - b.number)
    .flatMap((gw) => {
      const entry = gw.entries.find((e) => key(e.player_name, e.real_team) === k)
      return entry ? [{ gameweek: gw.number, entry }] : []
    })
}

/** Average fantavoto over a player's last N *played* matchdays (SV excluded). */
export function recentForm(
  gameweeks: Gameweek[],
  player: Pick<SeasonPlayer, 'name' | 'real_team'>,
  lastN = 5,
): { avg?: number; played: number; lastPlayedGameweek?: number } {
  const played = entriesFor(gameweeks, player).filter((e) => e.entry.fanta_vote !== undefined)
  const recent = played.slice(-lastN)
  if (recent.length === 0) return { played: 0 }
  const avg = recent.reduce((sum, e) => sum + (e.entry.fanta_vote ?? 0), 0) / recent.length
  return {
    avg: Math.round(avg * 100) / 100,
    played: recent.length,
    lastPlayedGameweek: recent[recent.length - 1].gameweek,
  }
}

const RECENT_WINDOW = 5
const BENCH_FORM_THRESHOLD = 5.5
const TARGET_FORM_THRESHOLD = 6.3

/** Recent form if there's any, else the season's own pre-computed average.
 *  Returns 0 for players who haven't played recently (non-starters, injured, etc.),
 *  preventing them from being selected for the XI. */
export function scoreOf(gameweeks: Gameweek[], player: SeasonPlayer): number {
  const form = recentForm(gameweeks, player, RECENT_WINDOW)
  if (form.avg !== undefined) {
    const appearances = player.stats.appearances ?? form.played
    // Fully trust after appearing in half the uploaded matchdays (adapts to season length).
    const threshold = Math.max(1, gameweeks.length / 2)
    const trust = Math.min(appearances / threshold, 1.0)
    const anchor = player.stats.expected_fanta_vote ?? player.stats.avg_fanta_vote ?? 6
    // Blend: 70% recent form + 30% anchor, then weight toward anchor for low-appearance players.
    const blended = form.avg * 0.7 + anchor * 0.3
    return blended * trust + anchor * (1 - trust)
  }
  // Player has never played or hasn't played in RECENT_WINDOW (e.g., backup GK).
  if (form.played === 0 && gameweeks.length > 0) {
    // Some gameweeks have been imported and this player never appeared — they're benched.
    return 0
  }
  // No gameweeks imported yet — blend expected (stability) with actual avg (performance signal).
  const base = player.stats.expected_fanta_vote ?? player.stats.avg_fanta_vote ?? player.stats.avg_vote ?? 6
  const actual = player.stats.avg_fanta_vote
  if (actual !== undefined && player.stats.expected_fanta_vote !== undefined) {
    const blended = player.stats.expected_fanta_vote * 0.6 + actual * 0.4
    // Small bonus for reliability: up to +0.3 for 30+ appearances
    const appBonus = Math.min((player.stats.appearances ?? 0) / 100, 0.3)
    return blended + appBonus
  }
  return base
}

export interface ScoreComponents {
  path: 'form' | 'no_gameweeks' | 'not_playing'
  form?: number
  appearances: number
  threshold: number
  trust?: number
  anchor?: number
  blended?: number
  appBonus?: number
  score: number
}

/** Same computation as scoreOf, but returns every intermediate value for debugging. */
export function scoreComponents(gameweeks: Gameweek[], player: SeasonPlayer): ScoreComponents {
  const form = recentForm(gameweeks, player, RECENT_WINDOW)
  if (form.avg !== undefined) {
    const appearances = player.stats.appearances ?? form.played
    const threshold = Math.max(1, gameweeks.length / 2)
    const trust = Math.min(appearances / threshold, 1.0)
    const anchor = player.stats.expected_fanta_vote ?? player.stats.avg_fanta_vote ?? 6
    const blended = form.avg * 0.7 + anchor * 0.3
    const score = blended * trust + anchor * (1 - trust)
    return { path: 'form', form: form.avg, appearances, threshold, trust, anchor, blended, score }
  }
  if (form.played === 0 && gameweeks.length > 0) {
    return { path: 'not_playing', appearances: 0, threshold: Math.max(1, gameweeks.length / 2), score: 0 }
  }
  const appearances = player.stats.appearances ?? 0
  const base = player.stats.expected_fanta_vote ?? player.stats.avg_fanta_vote ?? player.stats.avg_vote ?? 6
  const actual = player.stats.avg_fanta_vote
  if (actual !== undefined && player.stats.expected_fanta_vote !== undefined) {
    const blended = player.stats.expected_fanta_vote * 0.6 + actual * 0.4
    const appBonus = Math.min(appearances / 100, 0.3)
    return { path: 'no_gameweeks', form: undefined, appearances, threshold: 0, anchor: base, blended, appBonus, score: blended + appBonus }
  }
  return { path: 'no_gameweeks', form: undefined, appearances, threshold: 0, anchor: base, score: base }
}

export function teamBestFormation(
  roster: SeasonPlayer[],
  gameweeks: Gameweek[],
): BestFormationResult | undefined {
  return bestFormation(roster, (p) => scoreOf(gameweeks, p))
}

/** A team's total + average fantavoto per gameweek, for a simple trend. */
export function teamWeeklyPoints(
  gameweeks: Gameweek[],
  roster: SeasonPlayer[],
): { gameweek: number; total: number; playersScored: number }[] {
  const keys = new Set(roster.map((p) => key(p.name, p.real_team)))
  return [...gameweeks]
    .sort((a, b) => a.number - b.number)
    .map((gw) => {
      const mine = gw.entries.filter(
        (e) => keys.has(key(e.player_name, e.real_team)) && e.fanta_vote !== undefined,
      )
      return {
        gameweek: gw.number,
        total: Math.round(mine.reduce((s, e) => s + (e.fanta_vote ?? 0), 0) * 100) / 100,
        playersScored: mine.length,
      }
    })
}

export interface BenchCandidate {
  player: SeasonPlayer
  form: ReturnType<typeof recentForm>
  reason: 'low_form' | 'not_playing'
}

/** Roster players who likely shouldn't start: poor recent form or benched by their club. */
export function benchCandidates(
  roster: SeasonPlayer[],
  gameweeks: Gameweek[],
): BenchCandidate[] {
  const latestGw = Math.max(0, ...gameweeks.map((g) => g.number))
  return roster
    .map((player) => {
      const form = recentForm(gameweeks, player, RECENT_WINDOW)
      if (form.played === 0 && gameweeks.length > 0) {
        return { player, form, reason: 'not_playing' as const }
      }
      if (form.avg !== undefined && form.avg < BENCH_FORM_THRESHOLD) {
        return { player, form, reason: 'low_form' as const }
      }
      return undefined
    })
    .filter((x): x is BenchCandidate => {
      if (!x) return false
      if (x.reason === 'not_playing') return latestGw > 0
      return true
    })
    .sort((a, b) => (a.form.avg ?? 0) - (b.form.avg ?? 0))
}

/** Average recent form of a roster, grouped by Mantra role. */
export function formByRole(
  roster: SeasonPlayer[],
  gameweeks: Gameweek[],
): Record<string, { avg: number; count: number }> {
  const out: Record<string, { sum: number; count: number }> = {}
  for (const p of roster) {
    const form = recentForm(gameweeks, p, RECENT_WINDOW)
    if (form.avg === undefined) continue
    for (const role of p.roles) {
      out[role] ??= { sum: 0, count: 0 }
      out[role].sum += form.avg
      out[role].count += 1
    }
  }
  return Object.fromEntries(
    Object.entries(out).map(([role, { sum, count }]) => [
      role,
      { avg: Math.round((sum / count) * 100) / 100, count },
    ]),
  )
}

function weakRolesOf(roster: SeasonPlayer[], gameweeks: Gameweek[]): Set<MantraRole> {
  const byRole = formByRole(roster, gameweeks)
  return new Set(
    Object.entries(byRole)
      .filter(([, v]) => v.avg < TARGET_FORM_THRESHOLD)
      .map(([role]) => role as MantraRole),
  )
}

export interface FormedPick {
  player: SeasonPlayer
  form: ReturnType<typeof recentForm>
}

/** Players nobody in the league has rostered, in good recent form. */
export function hotFreeAgents(
  allPlayers: SeasonPlayer[],
  rosteredIds: Set<string>,
  gameweeks: Gameweek[],
  limit = 15,
): FormedPick[] {
  return allPlayers
    .filter((p) => !rosteredIds.has(p.id))
    .map((player) => ({ player, form: recentForm(gameweeks, player, RECENT_WINDOW) }))
    .filter((x) => x.form.avg !== undefined && x.form.avg >= TARGET_FORM_THRESHOLD)
    .sort((a, b) => (b.form.avg ?? 0) - (a.form.avg ?? 0))
    .slice(0, limit)
}

/**
 * Free-agent trade targets for one team: hot free agents whose role overlaps
 * a role where the team's roster form is weak. Not a guarantee — a shortlist
 * worth a look before the next deadline.
 */
export function tradeTargets(
  roster: SeasonPlayer[],
  allPlayers: SeasonPlayer[],
  rosteredIds: Set<string>,
  gameweeks: Gameweek[],
  limit = 10,
): FormedPick[] {
  const weak = weakRolesOf(roster, gameweeks)
  return hotFreeAgents(allPlayers, rosteredIds, gameweeks, 200)
    .filter((x) => weak.size === 0 || x.player.roles.some((r) => weak.has(r)))
    .slice(0, limit)
}

export interface OpponentNeed {
  team: LeagueTeam
  weakRoles: MantraRole[]
}

/** For each opponent, the roles their roster is currently weakest in. */
export function opponentNeeds(
  opponents: { team: LeagueTeam; roster: SeasonPlayer[] }[],
  gameweeks: Gameweek[],
): OpponentNeed[] {
  return opponents.map(({ team, roster }) => ({
    team,
    weakRoles: [...weakRolesOf(roster, gameweeks)],
  }))
}

export interface BenchAsset {
  player: SeasonPlayer
  form: ReturnType<typeof recentForm>
  wantedBy: { team: LeagueTeam; role: MantraRole }[]
}

/**
 * My own bench (roster players not in my best XI) who are in good form and
 * match a role at least one opponent is weak in — i.e. what I could offer in
 * a trade, and who might actually want it.
 */
export function benchAssetsForTrade(
  benchRoster: SeasonPlayer[],
  gameweeks: Gameweek[],
  needs: OpponentNeed[],
): BenchAsset[] {
  return benchRoster
    .map((player) => {
      const form = recentForm(gameweeks, player, RECENT_WINDOW)
      if (form.avg === undefined || form.avg < TARGET_FORM_THRESHOLD) return undefined
      const wantedBy = needs.flatMap(({ team, weakRoles }) =>
        player.roles.some((r) => weakRoles.includes(r))
          ? weakRoles.filter((r) => player.roles.includes(r)).map((role) => ({ team, role }))
          : [],
      )
      if (wantedBy.length === 0) return undefined
      return { player, form, wantedBy }
    })
    .filter((x): x is BenchAsset => !!x)
    .sort((a, b) => (b.form.avg ?? 0) - (a.form.avg ?? 0))
}

export const THRESHOLDS = {
  benchForm: BENCH_FORM_THRESHOLD,
  targetForm: TARGET_FORM_THRESHOLD,
  window: RECENT_WINDOW,
}

/** Percentile (0-100) of `value` in `pool` (higher = better). */
export function percentileInPool(value: number, pool: number[]): number {
  if (pool.length === 0) return 50
  const sorted = [...pool].sort((a, b) => a - b)
  const rank = sorted.filter((v) => v <= value).length
  return Math.round((rank / sorted.length) * 100)
}

/** Best percentile of `player.stats.avg_fanta_vote` across their roles in allPlayers. */
export function bestRolePercentile(player: SeasonPlayer, allPlayers: SeasonPlayer[]): number {
  if (player.stats.avg_fanta_vote === undefined) return 0
  let best = 0
  for (const role of player.roles) {
    const pool = allPlayers
      .filter((p) => p.roles.includes(role) && p.stats.avg_fanta_vote !== undefined)
      .map((p) => p.stats.avg_fanta_vote!)
    const pct = percentileInPool(player.stats.avg_fanta_vote, pool)
    if (pct > best) best = pct
  }
  return best
}

/** Percentile of `player.stats.avg_fanta_vote` for a specific role. */
export function rolePercentile(player: SeasonPlayer, role: MantraRole, allPlayers: SeasonPlayer[]): number {
  if (player.stats.avg_fanta_vote === undefined) return 0
  const pool = allPlayers
    .filter((p) => p.roles.includes(role) && p.stats.avg_fanta_vote !== undefined)
    .map((p) => p.stats.avg_fanta_vote!)
  return percentileInPool(player.stats.avg_fanta_vote, pool)
}
