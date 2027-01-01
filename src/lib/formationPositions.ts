/**
 * Exact player positions (x, y) for each official Mantra formation (2026/2027).
 * Source: official Mantra formation diagrams.
 *
 * x: 0=left, 100=right, 50=center
 * y: 55=GK (bottom), 40=defenders, ~25=midfielders, ~8=attackers
 *
 * Each slot declares which MantraRoles can fill it. The SoccerField component
 * assigns players to slots greedily in order, so roles must be listed broadly
 * enough to allow fallback yet specific enough to land players in the right row.
 */

import type { MantraRole } from '@/types'

export interface PositionSlot {
  roles: MantraRole[]
  x: number
  y: number
}

// ── Role sets used across backbones ──────────────────────────────────────────
const GK:   MantraRole[] = ['Por']
const CB3:  MantraRole[] = ['Dc', 'B']               // center back in 3-back system
const FB:   MantraRole[] = ['Dd', 'Ds', 'Dc', 'B']  // full back in 4-back system
const CB4:  MantraRole[] = ['Dc', 'B', 'Dd', 'Ds']  // center back in 4-back
const WM:   MantraRole[] = ['E', 'W', 'M', 'C']     // wide midfielder (E primary)
const CM:   MantraRole[] = ['M', 'C', 'E']           // central midfielder
const DM:   MantraRole[] = ['M', 'C']                // holding / defensive mid
const AM:   MantraRole[] = ['T', 'W', 'A']           // attacking mid / second striker
const FW:   MantraRole[] = ['W', 'A', 'T', 'Pc']    // wide forward
const ST:   MantraRole[] = ['A', 'Pc', 'W', 'T']    // central striker

// ── Backbones ─────────────────────────────────────────────────────────────────

export const FORMATION_POSITIONS: Record<string, PositionSlot[]> = {

  // 3-4-3: three DC/B ─ E M/C C E ─ W/A A/PC W/A
  '3-4-3': [
    { roles: GK,  x: 50, y: 55 },
    { roles: CB3, x: 25, y: 40 },
    { roles: CB3, x: 50, y: 40 },
    { roles: CB3, x: 75, y: 40 },
    { roles: WM,  x: 12, y: 27 },  // E left
    { roles: CM,  x: 37, y: 27 },  // M/C
    { roles: CM,  x: 63, y: 27 },  // C
    { roles: WM,  x: 88, y: 27 },  // E right
    { roles: FW,  x: 20, y: 12 },  // W/A left
    { roles: ST,  x: 50, y:  7 },  // A/PC center
    { roles: FW,  x: 80, y: 12 },  // W/A right
  ],

  // 3-4-1-2: three DC/B ─ E M/C C E ─ T ─ A/PC A/PC
  '3-4-1-2': [
    { roles: GK,  x: 50, y: 55 },
    { roles: CB3, x: 25, y: 40 },
    { roles: CB3, x: 50, y: 40 },
    { roles: CB3, x: 75, y: 40 },
    { roles: WM,  x: 12, y: 27 },  // E left
    { roles: CM,  x: 37, y: 27 },  // M/C
    { roles: CM,  x: 63, y: 27 },  // C
    { roles: WM,  x: 88, y: 27 },  // E right
    { roles: AM,  x: 50, y: 15 },  // T (trequartista)
    { roles: ST,  x: 33, y:  6 },  // A/PC left
    { roles: ST,  x: 67, y:  6 },  // A/PC right
  ],

  // 3-4-2-1: three DC/B ─ E/W M M/C E ─ T T/A ─ A/PC
  '3-4-2-1': [
    { roles: GK,  x: 50, y: 55 },
    { roles: CB3, x: 25, y: 40 },
    { roles: CB3, x: 50, y: 40 },
    { roles: CB3, x: 75, y: 40 },
    { roles: WM,  x: 12, y: 27 },  // E/W left wide
    { roles: CM,  x: 37, y: 27 },  // M
    { roles: CM,  x: 63, y: 27 },  // M/C
    { roles: WM,  x: 88, y: 27 },  // E right wide
    { roles: AM,  x: 33, y: 15 },  // T left
    { roles: AM,  x: 67, y: 15 },  // T/A right
    { roles: ST,  x: 50, y:  6 },  // A/PC striker
  ],

  // 3-5-2: three DC/B ─ E/W M/C M C E ─ A/PC A/PC
  '3-5-2': [
    { roles: GK,  x: 50, y: 55 },
    { roles: CB3, x: 25, y: 40 },
    { roles: CB3, x: 50, y: 40 },
    { roles: CB3, x: 75, y: 40 },
    { roles: WM,  x: 10, y: 27 },  // E/W left
    { roles: CM,  x: 30, y: 24 },  // M/C
    { roles: CM,  x: 50, y: 22 },  // M (center)
    { roles: CM,  x: 70, y: 24 },  // C
    { roles: WM,  x: 90, y: 27 },  // E right
    { roles: ST,  x: 35, y:  8 },  // A/PC left
    { roles: ST,  x: 65, y:  8 },  // A/PC right
  ],

  // 3-5-1-1: three DC/B ─ E/W M C M E/W ─ T/A ─ A/PC
  '3-5-1-1': [
    { roles: GK,  x: 50, y: 55 },
    { roles: CB3, x: 25, y: 40 },
    { roles: CB3, x: 50, y: 40 },
    { roles: CB3, x: 75, y: 40 },
    { roles: WM,  x: 10, y: 27 },  // E/W left
    { roles: CM,  x: 30, y: 24 },  // M
    { roles: CM,  x: 50, y: 22 },  // C
    { roles: CM,  x: 70, y: 24 },  // M
    { roles: WM,  x: 90, y: 27 },  // E/W right
    { roles: AM,  x: 50, y: 13 },  // T/A second striker
    { roles: ST,  x: 50, y:  5 },  // A/PC striker
  ],

  // 4-3-3: DD DC DC DS ─ M/C M C ─ W/A A/PC W/A
  '4-3-3': [
    { roles: GK,  x: 50, y: 55 },
    { roles: FB,  x: 15, y: 40 },  // DD
    { roles: CB4, x: 37, y: 40 },  // DC
    { roles: CB4, x: 63, y: 40 },  // DC
    { roles: FB,  x: 85, y: 40 },  // DS
    { roles: CM,  x: 25, y: 27 },  // M/C
    { roles: CM,  x: 50, y: 27 },  // M
    { roles: CM,  x: 75, y: 27 },  // C
    { roles: FW,  x: 15, y: 12 },  // W/A left
    { roles: ST,  x: 50, y:  7 },  // A/PC center
    { roles: FW,  x: 85, y: 12 },  // W/A right
  ],

  // 4-3-1-2: DD DC DC DS ─ M/C M C ─ T ─ A/PC A/PC
  '4-3-1-2': [
    { roles: GK,  x: 50, y: 55 },
    { roles: FB,  x: 15, y: 40 },
    { roles: CB4, x: 37, y: 40 },
    { roles: CB4, x: 63, y: 40 },
    { roles: FB,  x: 85, y: 40 },
    { roles: CM,  x: 25, y: 27 },  // M/C
    { roles: CM,  x: 50, y: 27 },  // M
    { roles: CM,  x: 75, y: 27 },  // C
    { roles: AM,  x: 50, y: 16 },  // T (trequartista)
    { roles: ST,  x: 33, y:  6 },  // A/PC left
    { roles: ST,  x: 67, y:  6 },  // A/PC right
  ],

  // 4-4-2: DD DC DC DS ─ E/W M/C C E ─ A/PC A/PC
  '4-4-2': [
    { roles: GK,  x: 50, y: 55 },
    { roles: FB,  x: 15, y: 40 },
    { roles: CB4, x: 37, y: 40 },
    { roles: CB4, x: 63, y: 40 },
    { roles: FB,  x: 85, y: 40 },
    { roles: WM,  x: 12, y: 27 },  // E/W left
    { roles: CM,  x: 37, y: 27 },  // M/C
    { roles: CM,  x: 63, y: 27 },  // C
    { roles: WM,  x: 88, y: 27 },  // E right
    { roles: ST,  x: 35, y:  8 },  // A/PC left
    { roles: ST,  x: 65, y:  8 },  // A/PC right
  ],

  // 4-1-4-1: DD DC DC DS ─ M ─ E/W C/T T W ─ A/PC
  '4-1-4-1': [
    { roles: GK,  x: 50, y: 55 },
    { roles: FB,  x: 15, y: 40 },
    { roles: CB4, x: 37, y: 40 },
    { roles: CB4, x: 63, y: 40 },
    { roles: FB,  x: 85, y: 40 },
    { roles: DM,  x: 50, y: 32 },  // M holding
    { roles: WM,  x: 10, y: 21 },  // E/W left
    { roles: CM,  x: 35, y: 21 },  // C/T left center
    { roles: AM,  x: 65, y: 21 },  // T right center
    { roles: WM,  x: 90, y: 21 },  // W right
    { roles: ST,  x: 50, y:  6 },  // A/PC
  ],

  // 4-4-1-1: DD DC DC DS ─ E/W M C E/W ─ T/A ─ A/PC
  '4-4-1-1': [
    { roles: GK,  x: 50, y: 55 },
    { roles: FB,  x: 15, y: 40 },
    { roles: CB4, x: 37, y: 40 },
    { roles: CB4, x: 63, y: 40 },
    { roles: FB,  x: 85, y: 40 },
    { roles: WM,  x: 12, y: 27 },  // E/W left
    { roles: CM,  x: 37, y: 27 },  // M
    { roles: CM,  x: 63, y: 27 },  // C
    { roles: WM,  x: 88, y: 27 },  // E/W right
    { roles: AM,  x: 50, y: 15 },  // T/A second striker
    { roles: ST,  x: 50, y:  5 },  // A/PC
  ],

  // 4-2-3-1: DD DC DC DS ─ M M/C ─ W/T T W/A ─ A/PC
  '4-2-3-1': [
    { roles: GK,  x: 50, y: 55 },
    { roles: FB,  x: 15, y: 40 },
    { roles: CB4, x: 37, y: 40 },
    { roles: CB4, x: 63, y: 40 },
    { roles: FB,  x: 85, y: 40 },
    { roles: DM,  x: 33, y: 30 },  // M (left holding)
    { roles: DM,  x: 67, y: 30 },  // M/C (right holding)
    { roles: FW,  x: 15, y: 18 },  // W/T left
    { roles: AM,  x: 50, y: 16 },  // T center
    { roles: FW,  x: 85, y: 18 },  // W/A right
    { roles: ST,  x: 50, y:  5 },  // A/PC
  ],
}

/**
 * Find the best position slot for a player given their roles and formation.
 * Returns index into the formation's position array, or -1 if no fit found.
 */
export function findBestSlot(
  formationLabel: string,
  playerRoles: MantraRole[],
  occupiedSlots: Set<number>,
): number {
  const slots = FORMATION_POSITIONS[formationLabel]
  if (!slots) return -1
  for (let i = 0; i < slots.length; i++) {
    if (!occupiedSlots.has(i) && playerRoles.some((r) => slots[i].roles.includes(r))) {
      return i
    }
  }
  return -1
}
