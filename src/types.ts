/**
 * Core domain types. Final shape — steps 2+ add persistence and logic around
 * these without changing them.
 *
 * Spec references: §1 (Mantra roles), §2 (data model), §4.3 (strategies),
 * §4.4 (flags).
 */

// --- Mantra roles (spec §1) -------------------------------------------------

/** The 12 official Mantra role codes. Fixed by the rules — not user-editable. */
export const MANTRA_ROLES = [
  'Por',
  'Dc',
  'B',
  'Dd',
  'Ds',
  'E',
  'M',
  'C',
  'T',
  'W',
  'A',
  'Pc',
] as const

export type MantraRole = (typeof MANTRA_ROLES)[number]

export const ROLE_LABELS: Record<MantraRole, string> = {
  Por: 'Portiere',
  Dc: 'Difensore centrale',
  B: 'Braccetto (difesa a 3)',
  Dd: 'Terzino destro',
  Ds: 'Terzino sinistro',
  E: 'Esterno basso',
  M: 'Mediano',
  C: 'Centrocampista centrale',
  T: 'Trequartista',
  W: 'Ala',
  A: 'Attaccante di supporto',
  Pc: 'Punta centrale',
}

/**
 * Whether a role leans defensive or offensive. Every valid Mantra scheme is
 * 1 GK + 5 defensive-leaning + 5 offensive-leaning (spec §1). Informational
 * only — it does not constrain buckets.
 */
export const ROLE_LEANING: Record<MantraRole, 'gk' | 'def' | 'off'> = {
  Por: 'gk',
  Dc: 'def',
  B: 'def',
  Dd: 'def',
  Ds: 'def',
  E: 'def',
  M: 'def',
  C: 'off',
  T: 'off',
  W: 'off',
  A: 'off',
  Pc: 'off',
}

// --- Role buckets (user-defined) -------------------------------------------

export const BUCKET_COLORS = [
  'amber',
  'sky',
  'violet',
  'teal',
  'rose',
  'lime',
  'slate',
] as const

export type BucketColor = (typeof BUCKET_COLORS)[number]

/**
 * A user-defined grouping of Mantra roles with a squad quota.
 *
 * Buckets are configuration, not code: the user decides how many exist, what
 * each is called, which roles it contains and its quota. Nothing in the app may
 * assume a fixed number of buckets or specific ids. Roles may appear in several
 * buckets, or in none — never assume a total partition of the 12 roles.
 */
export interface RoleBucket {
  id: string
  label: string
  roles: MantraRole[]
  /** Required number of players for this bucket. */
  quota: number
  color: BucketColor
}

// --- Tiers / "fasce" (user-defined, like role buckets) ---------------------

/**
 * A user-defined tier ("fascia" — e.g. Titolare/Panchina/Scommessa by
 * default, but freely editable): an ordered, colored label a player is
 * assigned to. Order matters — it drives the ordinal sort in Prep, so tiers
 * are stored as a list rather than a set.
 */
export interface TierDef {
  id: string
  label: string
  color: BucketColor
}

export type PersonalTag = 'target' | 'avoid'

export interface Player {
  id: string
  name: string
  /** Real-life club, uppercase short code (e.g. "JUV"). */
  real_team: string
  roles: MantraRole[]
  /** "Prezzo Medio Aste" from the source sheet. */
  avg_price: number
  /** References TierDef.id. May dangle if the tier was later deleted. */
  tier: string
  personal_tag?: PersonalTag | null
  personal_note?: string
  personal_max_price?: number
  status: 'available' | 'sold'
  sold_to?: string
  sold_price?: number
}

// --- Teams -----------------------------------------------------------------

export interface Team {
  id: string
  name: string
  budget_total: number
  /** True for the user's own team — highlighted in fit-checks and rosters. */
  isMe?: boolean
}

// --- Strategies (spec §4.3) ------------------------------------------------

export interface StrategySlot {
  id: string
  /** References RoleBucket.id. May dangle if the bucket was later deleted. */
  bucket_id: string
  target_price: number
}

export interface Strategy {
  id: string
  name: string
  description?: string
  slots: StrategySlot[]
}

/**
 * Manual mapping of strategy slots to purchased players (spec §4.2).
 *
 * Deliberately stored apart from `Player`: dragging a player onto a slot must
 * never touch `sold_to` / `sold_price`, budgets or flag computation. Keyed by
 * strategy id, then slot id -> player id.
 */
export type SlotAssignments = Record<string, Record<string, string>>

export type SimulationState = Record<string, Record<string, string>>
export type SimulationFormationState = Record<string, Record<string, string>>

// --- Settings --------------------------------------------------------------

export interface FlagThresholds {
  /** Flag when a team would reach this many players from one club. */
  club_stack: number
  /** Flag an overpay when price exceeds avg_price by more than this %. */
  overpay_pct: number
  /** Minimum credits assumed reserved per remaining open slot. */
  min_credits_per_slot: number
}

export interface Settings {
  buckets: RoleBucket[]
  /** User-defined tiers ("fasce"), in display/sort order. */
  tiers: TierDef[]
  num_teams: number
  budget_per_team: number
  flag_thresholds: FlagThresholds
  /** Soft planned share of budget per bucket id, as a percentage (spec §4.1). */
  budget_allocation: Record<string, number>
}

// --- Draft session ---------------------------------------------------------

export interface DraftLogEntry {
  timestamp: number
  player_id: string
  team_id: string
  price: number
}

export interface DraftSession {
  id: string
  name: string
  created_at: number
  settings: Settings
  teams: Team[]
  players: Player[]
  strategies: Strategy[]

  prep_filters: PrepFilters

  active_strategy_id?: string
  slot_assignments: SlotAssignments
  simulation_state: SimulationState
  simulation_module_id?: string
  simulation_formation_state: SimulationFormationState
  simulation_strategy_id?: string
  log: DraftLogEntry[]
}

// --- Flags (spec §4.4) -----------------------------------------------------

export type FlagSeverity = 'info' | 'warn' | 'danger'

export type FlagKind =
  | 'club_stack'
  | 'role_saturation'
  | 'overpay'
  | 'avoid_tag'
  | 'above_max_price'
  | 'budget_strain'

export interface Flag {
  kind: FlagKind
  severity: FlagSeverity
  message: string
}


export type PrepSortKey = 'name' | 'real_team' | 'avg_price' | 'tier'

export interface PrepFilters {
  query: string
  bucketId: string
  club: string
  role: MantraRole | ''
  tier: string
  tag: PersonalTag | ''
  onlyAvailable: boolean
  sort: {
    key: PrepSortKey
    dir: 'asc' | 'desc'
  }
}

// --- Season tracking ---------------------------------------------------
//
// A second, independent domain from the draft above: once the auction is
// over, the league plays on and the questions change from "who should I bid
// on" to "how is my roster doing, and who else's roster could I raid".
// Identity here is `name + real_team` (there is no stable id from the
// source sheets), matched case-insensitively by the importers.

/** Per-player cumulative season numbers, as published on the stats sheet. */
export interface SeasonPlayerStats {
  avg_vote?: number
  avg_fanta_vote?: number
  appearances?: number
  expected_fanta_vote?: number
  minutes?: number
  goals?: number
  assists?: number
  yellow_cards?: number
  red_cards?: number
  penalties_scored?: number
  penalties_missed?: number
  penalties_saved?: number
  goals_conceded?: number
}

/** A row of the full player list (the "generic data" sheet). */
export interface SeasonPlayer {
  id: string
  name: string
  real_team: string
  roles: MantraRole[]
  price?: number
  tier?: string
  /** "Titolarità" — starting-eleven likelihood, as a free-form cell (e.g. "85%"). */
  starter_pct?: string
  /** "Affidabilità" / "Integrità" scouting notes, kept as text rather than parsed. */
  reliability?: string
  note?: string
  stats: SeasonPlayerStats
}

/** One player's actual performance in a single played matchday. */
export interface MatchdayEntry {
  player_name: string
  real_team: string
  role: string
  /** Undefined when the player did not play ("SV" — senza voto). */
  vote?: number
  goals_scored: number
  goals_conceded: number
  penalties_saved: number
  penalties_missed: number
  own_goal: boolean
  yellow_card: boolean
  red_card: boolean
  assists: number
  /** Computed fantavoto (classic Mantra modifiers) — see lib/matchdayImport.ts. */
  fanta_vote?: number
}

export interface Gameweek {
  number: number
  imported_at: number
  entries: MatchdayEntry[]
}

/** One player in an actual lineup for a matchday, with their score. */
export interface LineupPlayer {
  player_name: string
  real_team: string
  roles: MantraRole[]
  vote: number
  /** Whether this player was in the starting XI (true) or bench (false). */
  started: boolean
}

/** Actual lineup + scores for one team on one matchday. */
export interface TeamLineup {
  team_name: string
  gameweek: number
  formation: string
  total_score: number
  starters: LineupPlayer[]
  bench: LineupPlayer[]
  imported_at: number
}

/**
 * A roster slot: a resolved link into the global player list, kept distinct
 * from `SeasonPlayer.id` because a league roster import only ever gives a
 * name — resolution happens once at import time and is stored here so a
 * later rename/ambiguity in the player list doesn't silently reattach it.
 */
export interface LeaguePlayerSlot {
  playerId: string
  /** As it appeared in the roster file — shown when `playerId` can't be resolved. */
  sourceName: string
  cost?: number
}

export interface LeagueTeam {
  id: string
  name: string
  /** True for the user's own team in this league. Exactly one per league. */
  isMe?: boolean
  roster: LeaguePlayerSlot[]
}

/**
 * One fantasy league: its own set of teams and rosters, drawn from the same
 * global player list and gameweek votes. The user can be in several leagues
 * at once, each with a different roster and different opponents.
 */
export interface League {
  id: string
  name: string
  created_at: number
  teams: LeagueTeam[]
  /** First gameweek of the league (e.g., 3 if the league started in giornata 3). */
  startGameweek?: number
  /** Last gameweek of the league (e.g., 38 for a full season, or 20 for a mid-season cup). */
  endGameweek?: number
}

/** The whole season-tracking dataset. One per browser, no multi-session switcher. */
export interface SeasonData {
  id: string
  name: string
  created_at: number
  /** Global stats database — shared across every league. */
  players: SeasonPlayer[]
  /** Global real-world results — shared across every league. */
  gameweeks: Gameweek[]
  /** Actual lineups per team per matchday — for missed-points analysis. */
  lineups: TeamLineup[]
  leagues: League[]
  activeLeagueId?: string
}