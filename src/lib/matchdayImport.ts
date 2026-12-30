/**
 * Parser for the official fantacalcio.it "Voti_Fantacalcio_..." matchday
 * export: a fixed, recurring layout (one block per real team — a name row,
 * a `Cod. | Ruolo | Nome | Voto | Gf | Gs | Rp | Rs | Rf | Au | Amm | Esp | Ass`
 * header, then one row per player, a coach row marked "ALL", blank, repeat).
 *
 * Unlike the player-list import this is not generic: the format is stable
 * week to week (that is the whole point of injecting "every match"), so a
 * dedicated block parser pays for itself instead of asking the user to
 * re-map thirteen columns every Sunday.
 */

import * as XLSX from 'xlsx'

import type { MatchdayEntry } from '@/types'

/** Prefer the official "Fantacalcio" voto sheet when the workbook has variants. */
const PREFERRED_SHEET = 'fantacalcio'

/**
 * The voti export spells out club names ("Atalanta"); the player-list import
 * (lib/seasonImport.ts) carries the short codes ("ATA") everyone's used to.
 * Without this, a player's roster entry and their matchday rows never share
 * the same real_team and nothing ever matches up.
 */
const TEAM_CODES: Record<string, string> = {
  atalanta: 'ATA',
  bologna: 'BOL',
  cagliari: 'CAG',
  como: 'COM',
  cremonese: 'CRE',
  empoli: 'EMP',
  fiorentina: 'FIO',
  frosinone: 'FRO',
  genoa: 'GEN',
  inter: 'INT',
  juventus: 'JUV',
  lazio: 'LAZ',
  lecce: 'LEC',
  milan: 'MIL',
  monza: 'MON',
  napoli: 'NAP',
  parma: 'PAR',
  pisa: 'PIS',
  roma: 'ROM',
  salernitana: 'SAL',
  sampdoria: 'SAM',
  sassuolo: 'SAS',
  spezia: 'SPE',
  torino: 'TOR',
  udinese: 'UDI',
  venezia: 'VEN',
  verona: 'VER',
}

function normalizeTeam(name: string): string {
  return TEAM_CODES[name.trim().toLowerCase()] ?? name.trim().toUpperCase().slice(0, 3)
}

function parseVote(raw: unknown): number | undefined {
  if (typeof raw === 'number') return raw
  const s = String(raw ?? '').trim()
  if (!s || s.toUpperCase() === 'SV') return undefined
  const n = Number(s.replace(',', '.').replace('*', ''))
  return Number.isFinite(n) ? n : undefined
}

function num(raw: unknown): number {
  if (typeof raw === 'number') return raw
  const n = Number(String(raw ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

export interface MatchdayParseResult {
  entries: MatchdayEntry[]
  teams: string[]
  issues: string[]
}

export async function parseMatchdayFile(file: File): Promise<MatchdayParseResult> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })

  const sheetName =
    wb.SheetNames.find((n) => n.trim().toLowerCase() === PREFERRED_SHEET) ??
    wb.SheetNames[0]
  if (!sheetName) return { entries: [], teams: [], issues: ['Il file non contiene fogli.'] }

  const sheet = wb.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })

  const entries: MatchdayEntry[] = []
  let currentTeam: string | undefined

  const ROLES = new Set(['P', 'D', 'C', 'A'])

  for (const row of rows) {
    const c0 = String(row[0] ?? '').trim()
    const c1 = String(row[1] ?? '').trim()
    const name = String(row[2] ?? '').trim()

    // A team-name row: first cell filled, nothing meaningful after it.
    if (c0 && !c1 && !name) {
      currentTeam = normalizeTeam(c0)
      continue
    }

    // The repeated column header — recognizable and otherwise harmless to skip.
    if (c0 === 'Cod.' || c1 === 'Ruolo') continue

    if (!currentTeam || c1 === 'ALL' || !ROLES.has(c1) || !name) continue

    const vote = parseVote(row[3])
    const goals_scored = num(row[4])
    const goals_conceded = num(row[5])
    const penalties_saved = num(row[6])
    const penalties_missed = num(row[7])
    const own_goal = num(row[9]) > 0
    const yellow_card = num(row[10]) > 0
    const red_card = num(row[11]) > 0
    const assists = num(row[12])

    const entry: MatchdayEntry = {
      player_name: name,
      real_team: currentTeam,
      role: c1,
      vote,
      goals_scored,
      goals_conceded,
      penalties_saved,
      penalties_missed,
      own_goal,
      yellow_card,
      red_card,
      assists,
      fanta_vote: computeFantaVote({
        vote,
        goals_scored,
        goals_conceded,
        penalties_saved,
        penalties_missed,
        own_goal,
        yellow_card,
        red_card,
        assists,
        role: c1,
      }),
    }
    entries.push(entry)
  }

  const issues: string[] = []
  if (entries.length === 0) {
    issues.push(
      'Nessun giocatore riconosciuto: il file non sembra avere il formato ufficiale fantacalcio.it.',
    )
  }

  const teams = [...new Set(entries.map((e) => e.real_team))]
  return { entries, teams, issues }
}

/**
 * Classic Mantra bonus/malus, applied to the raw vote. An approximation —
 * leagues tweak modifiers — but good enough to rank and trend performances.
 */
export function computeFantaVote(e: {
  vote?: number
  goals_scored: number
  goals_conceded: number
  penalties_saved: number
  penalties_missed: number
  own_goal: boolean
  yellow_card: boolean
  red_card: boolean
  assists: number
  role: string
}): number | undefined {
  if (e.vote === undefined) return undefined
  let v = e.vote
  v += 3 * e.goals_scored
  v += 1 * e.assists
  v -= 0.5 * (e.yellow_card ? 1 : 0)
  v -= 1 * (e.red_card ? 1 : 0)
  v -= 2 * (e.own_goal ? 1 : 0)
  v -= 3 * e.penalties_missed
  v += 3 * e.penalties_saved
  if (e.role === 'P') v -= 1 * e.goals_conceded
  return Math.round(v * 100) / 100
}
