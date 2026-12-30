/**
 * Parser for the league roster export ("ROSE" sheet, fantacalcio app).
 * Teams run side by side in column triples: name, cost, a blank spacer, then
 * repeat — one column group per team, one row per player, ending in a
 * "totale" row. There is no role or club column here, only the player's
 * name, so matching against the global player database (lib/seasonImport.ts)
 * happens by name at the store layer, not here.
 */

import * as XLSX from 'xlsx'

import type { LeaguePlayerSlot, SeasonPlayer } from '@/types'

export interface LeagueRosterPlayer {
  name: string
  cost?: number
}

export interface LeagueRosterTeam {
  name: string
  players: LeagueRosterPlayer[]
}

export interface LeagueRosterParseResult {
  teams: LeagueRosterTeam[]
  issues: string[]
}

export async function parseLeagueRosterFile(file: File): Promise<LeagueRosterParseResult> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  if (!sheet) return { teams: [], issues: ['Il file non contiene fogli.'] }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
  if (rows.length === 0) return { teams: [], issues: ['Il file sembra vuoto.'] }

  const header = rows[0]
  const teams: LeagueRosterTeam[] = []

  for (let col = 0; col < header.length; col += 3) {
    const name = String(header[col] ?? '').trim()
    if (!name) continue

    const players: LeagueRosterPlayer[] = []
    for (let r = 1; r < rows.length; r++) {
      const cellName = String(rows[r][col] ?? '').trim()
      if (!cellName) continue
      if (cellName.toLowerCase() === 'totale') break

      const costRaw = rows[r][col + 1]
      const cost =
        typeof costRaw === 'number'
          ? costRaw
          : Number(String(costRaw ?? '').replace(',', '.')) || undefined
      players.push({ name: cellName, cost })
    }
    teams.push({ name, players })
  }

  const issues: string[] = []
  if (teams.length === 0) {
    issues.push('Nessuna squadra riconosciuta: il file non sembra avere il formato atteso.')
  }

  return { teams, issues }
}

function normalizeName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export interface RosterResolution {
  slots: LeaguePlayerSlot[]
  /** Roster names with no match in the global player list. */
  unresolved: string[]
  /** Roster names matching more than one global player — first match used. */
  ambiguous: string[]
}

/**
 * The roster file only has names, so matching against the global player
 * database (which the user imports separately, keyed by name+club) happens
 * here, once, at import time — not at every read.
 */
export function resolveRosterPlayers(
  players: SeasonPlayer[],
  roster: LeagueRosterPlayer[],
): RosterResolution {
  const byName = new Map<string, SeasonPlayer[]>()
  for (const p of players) {
    const key = normalizeName(p.name)
    const list = byName.get(key) ?? []
    list.push(p)
    byName.set(key, list)
  }

  const slots: LeaguePlayerSlot[] = []
  const unresolved: string[] = []
  const ambiguous: string[] = []

  for (const rp of roster) {
    const matches = byName.get(normalizeName(rp.name)) ?? []
    if (matches.length === 0) {
      unresolved.push(rp.name)
      slots.push({ playerId: '', sourceName: rp.name, cost: rp.cost })
    } else {
      if (matches.length > 1) ambiguous.push(rp.name)
      slots.push({ playerId: matches[0].id, sourceName: rp.name, cost: rp.cost })
    }
  }

  return { slots, unresolved, ambiguous }
}
