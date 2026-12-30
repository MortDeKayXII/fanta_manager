/**
 * Full player list import for season tracking.
 *
 * Mirrors `lib/import.ts`'s column-mapping approach rather than hardcoding a
 * specific sheet layout: the source is "generic data" the user maintains
 * however they like (an .xlsx export, a pasted CSV), so the importer sniffs
 * headers and lets the user confirm/correct the mapping instead of assuming
 * fixed columns.
 */

import * as XLSX from 'xlsx'

import {
  normalizeClub,
  parsePrice,
  parseRoles,
  parseTable,
  type ParsedTable,
} from '@/lib/import'
import type { SeasonPlayer } from '@/types'

export type SeasonImportField =
  | 'name'
  | 'real_team'
  | 'roles'
  | 'price'
  | 'tier'
  | 'starter_pct'
  | 'reliability'
  | 'note'
  | 'avg_vote'
  | 'avg_fanta_vote'
  | 'appearances'
  | 'expected_fanta_vote'
  | 'minutes'
  | 'goals'
  | 'assists'
  | 'yellow_cards'
  | 'red_cards'
  | 'penalties_scored'
  | 'penalties_missed'
  | 'penalties_saved'
  | 'goals_conceded'
  | ''

export type SeasonColumnMapping = Record<string, SeasonImportField>

export const SEASON_REQUIRED_FIELDS: SeasonImportField[] = ['name', 'roles']

const HEADER_ALIASES: Record<Exclude<SeasonImportField, ''>, string[]> = {
  name: ['nome', 'giocatore', 'name', 'player', 'calciatore'],
  real_team: ['squadra', 'club', 'team', 'realteam', 'sq'],
  roles: ['ruolo', 'ruoli', 'roles', 'r'],
  price: ['prezzo', 'prezzomedioaste', 'quotazione', 'qta', 'qa', 'avgprice'],
  tier: ['fascia', 'tier'],
  starter_pct: ['titolarita', 'titolarità', 'starter'],
  reliability: ['affidabilita', 'affidabilità', 'integrita', 'integrità', 'reliability'],
  note: ['commento', 'nota', 'nota1', 'note'],
  avg_vote: ['mv', 'mediavoto', 'avgvote'],
  avg_fanta_vote: ['fmv', 'mediafantavoto', 'avgfantavote'],
  appearances: ['presenze', 'appearances', 'pg'],
  expected_fanta_vote: ['fmvexp', 'fmvexpected'],
  minutes: ['minuti', 'minutes'],
  goals: ['gol', 'goals', 'reti'],
  assists: ['assist', 'assists'],
  yellow_cards: ['ammonizioni', 'gialli', 'yellowcards'],
  red_cards: ['espulsioni', 'rossi', 'redcards'],
  penalties_scored: ['rigsegnati', 'rigorisegnati'],
  penalties_missed: ['rigsbagliati', 'rigorisbagliati'],
  penalties_saved: ['rigparati', 'rigoriparati'],
  goals_conceded: ['golsubiti', 'goalsconceded'],
}

function normalizeHeader(h: string): string {
  return h
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

export function guessSeasonMapping(headers: string[]): SeasonColumnMapping {
  const mapping: SeasonColumnMapping = {}
  const claimed = new Set<SeasonImportField>()
  const norm = headers.map(normalizeHeader)

  const claim = (i: number, field: Exclude<SeasonImportField, ''>) => {
    mapping[headers[i]] = field
    claimed.add(field)
  }

  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [
    Exclude<SeasonImportField, ''>,
    string[],
  ][]) {
    const i = norm.findIndex((h, idx) => aliases.includes(h) && !mapping[headers[idx]])
    if (i >= 0) claim(i, field)
  }
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [
    Exclude<SeasonImportField, ''>,
    string[],
  ][]) {
    if (claimed.has(field)) continue
    const i = norm.findIndex(
      (h, idx) =>
        !mapping[headers[idx]] && aliases.some((a) => h.includes(a) || a.includes(h)),
    )
    if (i >= 0) claim(i, field)
  }

  for (const h of headers) mapping[h] ??= ''
  return mapping
}

export function missingSeasonFields(mapping: SeasonColumnMapping): SeasonImportField[] {
  const assigned = new Set(Object.values(mapping))
  return SEASON_REQUIRED_FIELDS.filter((f) => !assigned.has(f))
}

/**
 * Reads every sheet of a workbook and stacks their rows into one table,
 * assuming each sheet repeats the same header row (true of a player list
 * split into one sheet per role or per tier).
 */
export async function tableFromWorkbookFile(file: File): Promise<ParsedTable> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })

  let headers: string[] = []
  const rows: string[][] = []
  const warnings: string[] = []

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName]
    const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
    const toCell = (c: unknown) => (c === undefined || c === null ? '' : String(c).trim())
    const dataRows = aoa.map((r) => r.map(toCell))

    const headerRowIndex = dataRows.findIndex((r) => r.some((c) => c))
    if (headerRowIndex < 0) continue
    const sheetHeaders = dataRows[headerRowIndex]

    if (headers.length === 0) {
      headers = sheetHeaders
    } else if (sheetHeaders.join('|') !== headers.join('|')) {
      warnings.push(
        `Foglio "${sheetName}": intestazioni diverse dal primo foglio, righe ignorate.`,
      )
      continue
    }

    for (const row of dataRows.slice(headerRowIndex + 1)) {
      if (row.some((c) => c)) rows.push(row)
    }
  }

  return { headers, rows, delimiter: ',', warnings }
}

export interface SeasonImportResult {
  players: SeasonPlayer[]
  skipped: number
  issues: string[]
}

function num(cell: string): number | undefined {
  const n = Number(cell.replace(',', '.').replace('%', '').trim())
  return Number.isFinite(n) && cell.trim() !== '' ? n : undefined
}

export function buildSeasonPlayers(
  table: ParsedTable,
  mapping: SeasonColumnMapping,
  makeId: (index: number, name: string) => string,
): SeasonImportResult {
  const missing = missingSeasonFields(mapping)
  if (missing.length > 0) {
    return { players: [], skipped: table.rows.length, issues: ['Mappa prima nome e ruolo.'] }
  }

  const index: Partial<Record<Exclude<SeasonImportField, ''>, number>> = {}
  table.headers.forEach((h, i) => {
    const field = mapping[h]
    if (field) index[field] ??= i
  })
  const cell = (row: string[], field: Exclude<SeasonImportField, ''>) => {
    const i = index[field]
    return i === undefined ? '' : (row[i] ?? '').trim()
  }

  const players: SeasonPlayer[] = []
  const issues: string[] = []
  let skipped = 0
  const seen = new Set<string>()

  table.rows.forEach((row, i) => {
    const name = cell(row, 'name')
    if (!name) {
      skipped++
      return
    }
    const { roles } = parseRoles(cell(row, 'roles'))
    if (roles.length === 0) {
      skipped++
      return
    }
    const real_team = normalizeClub(cell(row, 'real_team'))
    const key = `${name.toLowerCase()}|${real_team}`
    if (seen.has(key)) return
    seen.add(key)

    players.push({
      id: makeId(i, name),
      name,
      real_team,
      roles,
      price: parsePrice(cell(row, 'price')),
      tier: cell(row, 'tier') || undefined,
      starter_pct: cell(row, 'starter_pct') || undefined,
      reliability: cell(row, 'reliability') || undefined,
      note: cell(row, 'note') || undefined,
      stats: {
        avg_vote: num(cell(row, 'avg_vote')),
        avg_fanta_vote: num(cell(row, 'avg_fanta_vote')),
        appearances: num(cell(row, 'appearances')),
        expected_fanta_vote: num(cell(row, 'expected_fanta_vote')),
        minutes: num(cell(row, 'minutes')),
        goals: num(cell(row, 'goals')),
        assists: num(cell(row, 'assists')),
        yellow_cards: num(cell(row, 'yellow_cards')),
        red_cards: num(cell(row, 'red_cards')),
        penalties_scored: num(cell(row, 'penalties_scored')),
        penalties_missed: num(cell(row, 'penalties_missed')),
        penalties_saved: num(cell(row, 'penalties_saved')),
        goals_conceded: num(cell(row, 'goals_conceded')),
      },
    })
  })

  if (table.rows.length > 0 && players.length === 0) {
    issues.push('Nessuna riga importabile con questa associazione.')
  }

  return { players, skipped, issues }
}

/** Text (CSV/TSV, paste or .csv file) entry point — reuses the generic tokenizer. */
export function tableFromText(text: string): ParsedTable {
  return parseTable(text)
}
