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

const RELIABILITY_WINDOW = 6   // calendar matchdays to check for availability
const PERF_WINDOW = 6           // last N played games for performance delta
const RECENT_WINDOW = 5         // used by bench/trade analysis helpers
const BENCH_FORM_THRESHOLD = 5.5
const TARGET_FORM_THRESHOLD = 6.3

/** A player at or above this percentile in their role is a "good starter" quality. */
export const GOOD_STARTER_PCT = 80
/** A player at or above this percentile in their role is a "good player" (tradeable asset). */
export const GOOD_PLAYER_PCT = 60

/** Count how many of the last N calendar matchdays this player appeared in. */
function appsInLastMatchdays(gameweeks: Gameweek[], player: Pick<SeasonPlayer, 'name' | 'real_team'>, n: number): number {
  const k = key(player.name, player.real_team)
  const last = [...gameweeks].sort((a, b) => b.number - a.number).slice(0, n)
  return last.filter((gw) => gw.entries.some((e) => key(e.player_name, e.real_team) === k)).length
}

/**
 * Scoring algorithm:
 * - Base: expected_fanta_vote (draft-day projection — stars have headroom over role players)
 * - Reliability bonus: how often the player showed up in the last 6 calendar matchdays
 * - Performance delta: recent form (last 6 played) vs base, weighted by calendar presence
 *   and asymmetric (upside capped at 9.5, downside small — a cold streak is a warning not a ban)
 * - No gameweeks yet → pure base (pre-season projection only)
 * - 0 appearances in last 6 → score 0 (absent/injured, don't start)
 */
export function scoreOf(gameweeks: Gameweek[], player: SeasonPlayer): number {
  if (gameweeks.length === 0) {
    return player.stats.expected_fanta_vote ?? player.stats.avg_fanta_vote ?? player.stats.avg_vote ?? 6
  }

  const apps = appsInLastMatchdays(gameweeks, player, RELIABILITY_WINDOW)
  if (apps === 0) return 0  // absent from all recent matchdays — don't start

  const base = player.stats.expected_fanta_vote ?? player.stats.avg_fanta_vote ?? player.stats.avg_vote ?? 6

  // Reliability: 5–6 of 6 = consistent; 3–4 = neutral; 1–2 = sporadic
  const reliabilityBonus = apps >= 5 ? 0.3 : apps <= 2 ? -0.3 : 0

  // Performance delta: avg of last PERF_WINDOW played games vs base
  const recentPerf = recentForm(gameweeks, player, PERF_WINDOW)
  const presenceWeight = apps / RELIABILITY_WINDOW  // scales trust in signal by calendar presence

  let perfDelta = 0
  if (recentPerf.avg !== undefined) {
    const rawDelta = recentPerf.avg - base
    if (rawDelta >= 0) {
      // Positive: capped at (9.5 - base) so outlier games don't explode the score
      perfDelta = Math.min(rawDelta, 9.5 - base) * presenceWeight * 0.5
    } else {
      // Negative: capped at -2, light weight — a cold streak is a signal, not a punishment
      perfDelta = Math.max(rawDelta, -2) * presenceWeight * 0.2
    }
  }

  return base + reliabilityBonus + perfDelta
}

export interface ScoreComponents {
  path: 'no_gameweeks' | 'not_playing' | 'scored'
  base: number
  appsInLast6: number
  reliabilityBonus: number
  recentFmv?: number
  rawDelta?: number
  presenceWeight?: number
  perfDelta: number
  score: number
}

/** Same computation as scoreOf, but returns every intermediate value for debugging. */
export function scoreComponents(gameweeks: Gameweek[], player: SeasonPlayer): ScoreComponents {
  const base = player.stats.expected_fanta_vote ?? player.stats.avg_fanta_vote ?? player.stats.avg_vote ?? 6

  if (gameweeks.length === 0) {
    return { path: 'no_gameweeks', base, appsInLast6: 0, reliabilityBonus: 0, perfDelta: 0, score: base }
  }

  const apps = appsInLastMatchdays(gameweeks, player, RELIABILITY_WINDOW)
  if (apps === 0) {
    return { path: 'not_playing', base, appsInLast6: 0, reliabilityBonus: 0, perfDelta: 0, score: 0 }
  }

  const reliabilityBonus = apps >= 5 ? 0.3 : apps <= 2 ? -0.3 : 0
  const recentPerf = recentForm(gameweeks, player, PERF_WINDOW)
  const presenceWeight = apps / RELIABILITY_WINDOW

  let perfDelta = 0
  let rawDelta: number | undefined
  if (recentPerf.avg !== undefined) {
    rawDelta = recentPerf.avg - base
    if (rawDelta >= 0) {
      perfDelta = Math.min(rawDelta, 9.5 - base) * presenceWeight * 0.5
    } else {
      perfDelta = Math.max(rawDelta, -2) * presenceWeight * 0.2
    }
  }

  const score = base + reliabilityBonus + perfDelta
  return {
    path: 'scored',
    base,
    appsInLast6: apps,
    reliabilityBonus,
    recentFmv: recentPerf.avg,
    rawDelta,
    presenceWeight,
    perfDelta,
    score,
  }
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

export interface WeakSlot {
  role: MantraRole
  player: SeasonPlayer
  pct: number
}

export interface OpponentNeed {
  team: LeagueTeam
  /** Starters below GOOD_STARTER_PCT (80th) — an upgrade to starter quality would help */
  weakRoles: MantraRole[]
  /** Starters below GOOD_PLAYER_PCT (60th) — even a solid bench player would improve them */
  veryWeakRoles: MantraRole[]
  /** Full details: which player is in each weak slot and their percentile */
  weakSlots: WeakSlot[]
}

/**
 * Formation-aware weak roles: for each starter slot, checks whether the player
 * filling it is below the starter-quality or player-quality thresholds.
 * Returns both the role lists (for quick filtering) and full slot details.
 */
export function weakFormationRoles(
  roster: SeasonPlayer[],
  gameweeks: Gameweek[],
  allPlayers: SeasonPlayer[],
): { weakRoles: MantraRole[]; veryWeakRoles: MantraRole[]; weakSlots: WeakSlot[] } {
  const formation = teamBestFormation(roster, gameweeks)
  if (!formation) return { weakRoles: [], veryWeakRoles: [], weakSlots: [] }
  const weak = new Set<MantraRole>()
  const veryWeak = new Set<MantraRole>()
  const slots: WeakSlot[] = []
  const seenPlayerRole = new Set<string>()  // avoid duplicate entries for dual-role players
  for (const pick of formation.starters) {
    const filledRoles = pick.player.roles.filter((r) => pick.position.roles.includes(r))
    for (const role of filledRoles) {
      const pct = rolePercentile(pick.player, role, allPlayers)
      if (pct < GOOD_STARTER_PCT) {
        weak.add(role)
        const key = `${pick.player.id}|${role}`
        if (!seenPlayerRole.has(key)) {
          seenPlayerRole.add(key)
          slots.push({ role, player: pick.player, pct })
        }
      }
      if (pct < GOOD_PLAYER_PCT) veryWeak.add(role)
    }
  }
  slots.sort((a, b) => a.pct - b.pct)  // most critical first
  return { weakRoles: [...weak], veryWeakRoles: [...veryWeak], weakSlots: slots }
}

/** For each opponent, the formation roles and slots where starter quality is insufficient. */
export function opponentNeeds(
  opponents: { team: LeagueTeam; roster: SeasonPlayer[] }[],
  gameweeks: Gameweek[],
  allPlayers: SeasonPlayer[],
): OpponentNeed[] {
  return opponents.map(({ team, roster }) => {
    const { weakRoles, veryWeakRoles, weakSlots } = weakFormationRoles(roster, gameweeks, allPlayers)
    return { team, weakRoles, veryWeakRoles, weakSlots }
  })
}

/** Map from player ID to the team name that owns them in the league roster. */
export function playerOwnershipMap(league: { teams: LeagueTeam[] }): Map<string, string> {
  const map = new Map<string, string>()
  for (const team of league.teams) {
    for (const slot of team.roster) {
      if (slot.playerId) map.set(slot.playerId, team.name)
    }
  }
  return map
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

/**
 * Credibility-adjusted fanta-avg: shrinks a player's observed avg toward the
 * role mean based on how many appearances they have.
 *
 * k = "virtual appearances" at the prior mean. A player with k real appearances
 * is trusted 50%; with 3k they're trusted 75%; etc.
 * This neutralises single-game outliers without excluding anyone from the pool.
 */
const SHRINK_K = 6  // matches RELIABILITY_WINDOW — 6 virtual appearances at role mean

function roleMeanFmv(role: MantraRole, allPlayers: SeasonPlayer[], minApps = 5): number {
  const vals = allPlayers
    .filter((p) => p.roles.includes(role) && p.stats.avg_fanta_vote !== undefined && (p.stats.appearances ?? 0) >= minApps)
    .map((p) => p.stats.avg_fanta_vote!)
  if (vals.length === 0) return 6
  return vals.reduce((a, b) => a + b, 0) / vals.length
}

function shrinkFmv(fmv: number, apps: number, mean: number): number {
  return (fmv * apps + mean * SHRINK_K) / (apps + SHRINK_K)
}

/** Best percentile of `player.stats.avg_fanta_vote` across their roles in allPlayers.
 *  Uses Bayesian shrinkage to neutralise small-sample outliers. */
export function bestRolePercentile(player: SeasonPlayer, allPlayers: SeasonPlayer[]): number {
  if (player.stats.avg_fanta_vote === undefined) return 0
  let best = 0
  for (const role of player.roles) {
    const pct = rolePercentile(player, role, allPlayers)
    if (pct > best) best = pct
  }
  return best
}

/** Percentile of `player.stats.avg_fanta_vote` for a specific role.
 *  Uses Bayesian shrinkage: players with few appearances are pulled toward
 *  the role mean, preventing single-game outliers from dominating the ranking. */
export function rolePercentile(player: SeasonPlayer, role: MantraRole, allPlayers: SeasonPlayer[]): number {
  if (player.stats.avg_fanta_vote === undefined) return 0
  const mean = roleMeanFmv(role, allPlayers)
  const apps = player.stats.appearances ?? 0
  const pool = allPlayers
    .filter((p) => p.roles.includes(role) && p.stats.avg_fanta_vote !== undefined)
    .map((p) => shrinkFmv(p.stats.avg_fanta_vote!, p.stats.appearances ?? 0, mean))
  const adjusted = shrinkFmv(player.stats.avg_fanta_vote, apps, mean)
  return percentileInPool(adjusted, pool)
}
