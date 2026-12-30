/**
 * Serie A clubs: full name -> the short code used throughout the app
 * (lib/seasonImport.ts and the draft's own Player.real_team). Source files
 * disagree on spelling — the matchday export writes "Atalanta", the
 * quotazioni export writes "Lazio" — so every season importer normalizes
 * through here to the same key, or name+club matching across them silently
 * never finds anything.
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

/**
 * Maps a full club name to its short code; a cell that's already a short
 * code (or anything unrecognized) passes through uppercased, so this is
 * safe to apply to every source regardless of which spelling it uses.
 */
export function normalizeTeamCode(name: string): string {
  const trimmed = name.trim()
  return TEAM_CODES[trimmed.toLowerCase()] ?? trimmed.toUpperCase().slice(0, 3)
}
