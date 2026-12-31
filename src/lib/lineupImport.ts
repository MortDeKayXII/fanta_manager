import * as XLSX from 'xlsx'
import { normalizeTeamCode } from '@/lib/teamCodes'
import type { LineupPlayer, MantraRole, TeamLineup } from '@/types'
import { MANTRA_ROLES } from '@/types'

/**
 * Parse a "Formazioni in campo" (formations/lineups) file and extract each
 * team's actual lineup + scores from the matchday.
 *
 * File structure: each sheet is one gameweek. Two teams side-by-side in columns.
 * Columns: Ruolo (role), Calciatore (name), -, Sq. (team), V (vote), FV (fanta vote),
 * plus event columns (G, GS, AU, RS, RSb, RP, A, AS, AG, PI).
 * A "Panchina" (bench) row marks where bench players start.
 * Team sections: metadata rows at top, then header row, then player rows.
 */

interface ParsedFormation {
  team_name: string
  gameweek: number
  formation: string
  starters: LineupPlayer[]
  bench: LineupPlayer[]
  total_score: number
}

/** Extract team name from early metadata row. */
function extractTeamName(metadataRows: string[][]): string | null {
  // Row 4: ["Ac Denti","","..."] — team name in first column.
  if (metadataRows.length > 0 && metadataRows[0][0]) {
    return metadataRows[0][0]
  }
  return null
}

/** Extract formation string (e.g., "3-4-1-2") from the data. */
function extractFormation(dataRows: string[][]): string {
  // Row 6: ["Modulo","3-5-2","","..."] — formation in second column.
  for (const row of dataRows) {
    if (row[0]?.toLowerCase() === 'modulo' && row[1]) {
      return row[1]
    }
  }
  return 'N/A'
}

/** Find row index where "Panchina" appears (bench section starts). */
function findBenchStart(dataRows: string[][]): number {
  for (let i = 0; i < dataRows.length; i++) {
    if (dataRows[i][0]?.toLowerCase() === 'panchina') {
      return i
    }
  }
  return dataRows.length // No bench found, all players are starters.
}

/** Parse a column block (team data). Columns are 0-based, block width is ~16 columns. */
function parseTeamBlock(
  allRows: string[][],
  startCol: number,
  gameweek: number,
): ParsedFormation | null {
  // Extract top metadata for team name and formation.
  const metadataRows = allRows.slice(0, 10).map((r) => r.slice(startCol, startCol + 2))
  const teamName = extractTeamName(metadataRows)
  if (!teamName) return null

  const formation = extractFormation(allRows.slice(0, 10).map((r) => r.slice(startCol, startCol + 2)))

  // Header row is typically at index 8: Ruolo, Calciatore, "", Sq., V, FV, ...
  const headerRowIdx = 8
  if (headerRowIdx >= allRows.length) return null

  // Find where bench starts.
  const playerRows = allRows.slice(headerRowIdx + 1)
  const benchStartIdx = findBenchStart(playerRows)

  const starters: LineupPlayer[] = []
  const bench: LineupPlayer[] = []
  let total_score = 0

  // Parse starters.
  for (let i = 0; i < benchStartIdx; i++) {
    const row = playerRows[i]
    const role = row[startCol]?.trim()
    const name = row[startCol + 1]?.trim()
    const teamCode = row[startCol + 3]?.trim()
    const vote = parseFloat(row[startCol + 4])
    const fantavote = parseFloat(row[startCol + 5])

    if (role && name && teamCode && !isNaN(vote) && vote > 0) {
      const roles = parseRoles(role)
      if (roles.length > 0) {
        const player: LineupPlayer = {
          player_name: name,
          real_team: normalizeTeamCode(teamCode),
          roles,
          vote: fantavote || vote,
          started: true,
        }
        starters.push(player)
        total_score += player.vote
      }
    }
  }

  // Parse bench.
  for (let i = benchStartIdx + 1; i < playerRows.length; i++) {
    const row = playerRows[i]
    const role = row[startCol]?.trim()
    const name = row[startCol + 1]?.trim()
    const teamCode = row[startCol + 3]?.trim()
    const vote = parseFloat(row[startCol + 4])
    const fantavote = parseFloat(row[startCol + 5])

    if (role && name && teamCode && !isNaN(vote) && vote > 0) {
      const roles = parseRoles(role)
      if (roles.length > 0) {
        const player: LineupPlayer = {
          player_name: name,
          real_team: normalizeTeamCode(teamCode),
          roles,
          vote: fantavote || vote,
          started: false,
        }
        bench.push(player)
      }
    }
  }

  return {
    team_name: teamName,
    gameweek,
    formation,
    starters,
    bench,
    total_score,
  }
}

/** Parse role string (e.g., "Dc", "W/A", "B/Dd/E") into MantraRole[]. */
function parseRoles(roleStr: string): MantraRole[] {
  const parts = roleStr.split('/').map((s) => s.trim())
  const roles: MantraRole[] = []
  for (const part of parts) {
    if ((MANTRA_ROLES as readonly string[]).includes(part)) {
      roles.push(part as MantraRole)
    }
  }
  return roles
}

export async function parseFormationsFile(file: File, gameweek: number): Promise<TeamLineup[]> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
  const rows = aoa.map((r) => r.map((c) => (c === undefined || c === null ? '' : String(c).trim())))

  // Two teams: left block cols 0-15, right block cols 16-31.
  const left = parseTeamBlock(rows, 0, gameweek)
  const right = parseTeamBlock(rows, 16, gameweek)

  const lineups: TeamLineup[] = []
  const now = Date.now()

  if (left) {
    lineups.push({
      team_name: left.team_name,
      gameweek,
      formation: left.formation,
      total_score: left.total_score,
      starters: left.starters,
      bench: left.bench,
      imported_at: now,
    })
  }

  if (right) {
    lineups.push({
      team_name: right.team_name,
      gameweek,
      formation: right.formation,
      total_score: right.total_score,
      starters: right.starters,
      bench: right.bench,
      imported_at: now,
    })
  }

  return lineups
}
