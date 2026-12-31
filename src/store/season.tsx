/**
 * Data seam for season tracking — parallel to `store/session.tsx` but for the
 * second domain (post-draft performance analysis). Deliberately does not
 * import from, or get imported by, the draft's `store/session.tsx`: the two
 * keep separate providers, separate IndexedDB databases, and only share
 * stateless, static data (lib/formations.ts) — never runtime state.
 *
 * Same persistence shape as the draft: React state is the source of truth
 * per render, IndexedDB (`store/seasonDb.ts`) trails it by a debounced write.
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import type { LeagueRosterTeam } from '@/lib/leagueImport'
import { resolveRosterPlayers } from '@/lib/leagueImport'
import * as seasonDb from '@/store/seasonDb'
import type {
  Gameweek,
  League,
  LeagueTeam,
  MatchdayEntry,
  SeasonData,
  SeasonPlayer,
  TeamLineup,
} from '@/types'

const WRITE_DEBOUNCE_MS = 400

function emptySeason(): SeasonData {
  return {
    id: 'season-default',
    name: 'Stagione 2026/27',
    created_at: Date.now(),
    players: [],
    gameweeks: [],
    lineups: [],
    leagues: [],
  }
}

const playerKey = (name: string, team: string) => `${name.toLowerCase()}|${team}`

interface MergeReport {
  added: number
  updated: number
}

export interface RosterImportReport {
  teams: number
  playersResolved: number
  unresolved: string[]
  ambiguous: string[]
}

interface SeasonContextValue {
  season: SeasonData
  loading: boolean
  activeLeague: League | undefined

  playerKeyOf: (p: Pick<SeasonPlayer, 'name' | 'real_team'>) => string
  newSeasonPlayerId: (index: number, name: string) => string

  /** Non-destructive: matches by name+club. */
  mergePlayers: (incoming: SeasonPlayer[]) => MergeReport
  replacePlayers: (incoming: SeasonPlayer[]) => void

  /** Replaces (or adds) one gameweek's entries wholesale — re-importing the same
   *  giornata is expected to correct earlier numbers, not duplicate them. */
  importGameweek: (gameweekNumber: number, entries: MatchdayEntry[]) => void
  removeGameweek: (gameweekNumber: number) => void

  /** Import lineups for a matchday (replaces any prior import for the same gameweek). */
  importLineups: (lineups: TeamLineup[]) => void

  addLeague: (name: string) => string
  renameLeague: (leagueId: string, name: string) => void
  deleteLeague: (leagueId: string) => void
  setActiveLeague: (leagueId: string) => void
  setLeagueGameweekRange: (leagueId: string, startGameweek?: number, endGameweek?: number) => void

  /** Replaces every team+roster in a league from a freshly parsed roster file,
   *  resolving names against the global player list. Carries over the
   *  previous "isMe" flag for any team name that still exists. */
  importLeagueRoster: (leagueId: string, teams: LeagueRosterTeam[]) => RosterImportReport
  setTeamIsMe: (leagueId: string, teamId: string) => void
  resolveSlot: (leagueId: string, teamId: string, sourceName: string, playerId: string) => void

  resetSeason: () => void
}

const SeasonContext = createContext<SeasonContextValue | null>(null)

export function SeasonProvider({ children }: { children: ReactNode }) {
  const [season, setSeason] = useState<SeasonData>(emptySeason)
  const [loading, setLoading] = useState(true)

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const skipNextWrite = useRef(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const existing = await seasonDb.loadActiveSeason()
        if (cancelled) return
        if (existing) {
          skipNextWrite.current = true
          setSeason({ ...existing, leagues: existing.leagues ?? [] })
        }
      } catch (err) {
        console.error('fantaseason: persistence unavailable, running in memory', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (loading) return
    if (skipNextWrite.current) {
      skipNextWrite.current = false
      return
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      void seasonDb.saveSeason(season).catch((err) => {
        console.error('fantaseason: save failed', err)
      })
    }, WRITE_DEBOUNCE_MS)
    return () => clearTimeout(timer.current)
  }, [season, loading])

  const value = useMemo<SeasonContextValue>(() => {
    const now = () => Date.now()
    const uid = (prefix: string) =>
      `${prefix}-${now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

    return {
      season,
      loading,
      activeLeague: season.leagues.find((l) => l.id === season.activeLeagueId) ?? season.leagues[0],

      playerKeyOf: (p) => playerKey(p.name, p.real_team),
      newSeasonPlayerId: (index, name) =>
        `sp-${now().toString(36)}-${index}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}`,

      mergePlayers: (incoming) => {
        let added = 0
        let updated = 0
        setSeason((s) => {
          const byKey = new Map(s.players.map((p) => [playerKey(p.name, p.real_team), p]))
          for (const np of incoming) {
            const key = playerKey(np.name, np.real_team)
            const existing = byKey.get(key)
            if (existing) {
              updated++
              byKey.set(key, { ...np, id: existing.id })
            } else {
              added++
              byKey.set(key, np)
            }
          }
          return { ...s, players: [...byKey.values()] }
        })
        return { added, updated }
      },

      replacePlayers: (incoming) => setSeason((s) => ({ ...s, players: incoming })),

      importGameweek: (gameweekNumber, entries) =>
        setSeason((s) => {
          const next: Gameweek = { number: gameweekNumber, imported_at: now(), entries }
          const gameweeks = s.gameweeks.filter((g) => g.number !== gameweekNumber)
          gameweeks.push(next)
          gameweeks.sort((a, b) => a.number - b.number)
          return { ...s, gameweeks }
        }),

      removeGameweek: (gameweekNumber) =>
        setSeason((s) => ({
          ...s,
          gameweeks: s.gameweeks.filter((g) => g.number !== gameweekNumber),
        })),

      importLineups: (lineups) =>
        setSeason((s) => {
          const gameweeks = new Set(lineups.map((l) => l.gameweek))
          const existing = s.lineups.filter((l) => !gameweeks.has(l.gameweek))
          return { ...s, lineups: [...existing, ...lineups] }
        }),

      addLeague: (name) => {
        const id = uid('league')
        const league: League = { id, name: name.trim() || 'Lega', created_at: now(), teams: [] }
        setSeason((s) => ({ ...s, leagues: [...s.leagues, league], activeLeagueId: id }))
        return id
      },

      renameLeague: (leagueId, name) =>
        setSeason((s) => ({
          ...s,
          leagues: s.leagues.map((l) => (l.id === leagueId ? { ...l, name: name.trim() || l.name } : l)),
        })),

      setLeagueGameweekRange: (leagueId, startGameweek, endGameweek) =>
        setSeason((s) => ({
          ...s,
          leagues: s.leagues.map((l) =>
            l.id === leagueId ? { ...l, startGameweek, endGameweek } : l,
          ),
        })),

      deleteLeague: (leagueId) =>
        setSeason((s) => {
          const leagues = s.leagues.filter((l) => l.id !== leagueId)
          const activeLeagueId =
            s.activeLeagueId === leagueId ? leagues[0]?.id : s.activeLeagueId
          return { ...s, leagues, activeLeagueId }
        }),

      setActiveLeague: (leagueId) => setSeason((s) => ({ ...s, activeLeagueId: leagueId })),

      importLeagueRoster: (leagueId, parsedTeams) => {
        let report: RosterImportReport = {
          teams: 0,
          playersResolved: 0,
          unresolved: [],
          ambiguous: [],
        }
        setSeason((s) => {
          const league = s.leagues.find((l) => l.id === leagueId)
          if (!league) return s

          const previousIsMe = new Map(league.teams.map((t) => [t.name, t.isMe]))
          const unresolved = new Set<string>()
          const ambiguous = new Set<string>()
          let playersResolved = 0

          const teams: LeagueTeam[] = parsedTeams.map((pt) => {
            const { slots, unresolved: u, ambiguous: a } = resolveRosterPlayers(s.players, pt.players)
            u.forEach((n) => unresolved.add(n))
            a.forEach((n) => ambiguous.add(n))
            playersResolved += slots.filter((sl) => sl.playerId).length
            return {
              id: uid('team'),
              name: pt.name,
              isMe: previousIsMe.get(pt.name) ?? false,
              roster: slots,
            }
          })

          report = {
            teams: teams.length,
            playersResolved,
            unresolved: [...unresolved],
            ambiguous: [...ambiguous],
          }

          return {
            ...s,
            leagues: s.leagues.map((l) => (l.id === leagueId ? { ...l, teams } : l)),
          }
        })
        return report
      },

      setTeamIsMe: (leagueId, teamId) =>
        setSeason((s) => ({
          ...s,
          leagues: s.leagues.map((l) =>
            l.id !== leagueId
              ? l
              : { ...l, teams: l.teams.map((t) => ({ ...t, isMe: t.id === teamId })) },
          ),
        })),

      resolveSlot: (leagueId, teamId, sourceName, playerId) =>
        setSeason((s) => ({
          ...s,
          leagues: s.leagues.map((l) =>
            l.id !== leagueId
              ? l
              : {
                  ...l,
                  teams: l.teams.map((t) =>
                    t.id !== teamId
                      ? t
                      : {
                          ...t,
                          roster: t.roster.map((slot) =>
                            slot.sourceName === sourceName ? { ...slot, playerId } : slot,
                          ),
                        },
                  ),
                },
          ),
        })),

      resetSeason: () => {
        const fresh = emptySeason()
        skipNextWrite.current = false
        setSeason(fresh)
      },
    }
  }, [season, loading])

  return <SeasonContext value={value}>{children}</SeasonContext>
}

export function useSeason(): SeasonContextValue {
  const ctx = useContext(SeasonContext)
  if (!ctx) throw new Error('useSeason must be used inside <SeasonProvider>')
  return ctx
}
