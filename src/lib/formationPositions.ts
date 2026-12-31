/**
 * Exact player positions (x, y as percentages) for each Mantra formation.
 * Based on official Mantra formation diagrams (édition 2026/2027).
 * Origin: (0,0) = top-left, (100,100) = bottom-right
 * Field layout: width 100, height 60 (aspect ratio 5:3)
 */

import type { MantraRole } from '@/types'

interface PositionSlot {
  roles: MantraRole[] // Which roles can fill this slot
  x: number // Horizontal position (0-100)
  y: number // Vertical position (0-60)
}

interface FormationPositions {
  [formationLabel: string]: PositionSlot[]
}

// Exact positions extracted from Mantra diagrams
const DEF_ROLES: MantraRole[] = ['Dc', 'B', 'Dd', 'Ds', 'E'] // All defensive roles
const MID_ROLES: MantraRole[] = ['M', 'C'] // Central midfielders only
const ATT_ROLES: MantraRole[] = ['W', 'T', 'A', 'Pc'] // Attacking players: wings, trequartista, support, striker

export const FORMATION_POSITIONS: FormationPositions = {
  '3-4-3': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 25, y: 40 },
    { roles: DEF_ROLES, x: 50, y: 40 },
    { roles: DEF_ROLES, x: 75, y: 40 },
    { roles: MID_ROLES, x: 20, y: 28 },
    { roles: MID_ROLES, x: 40, y: 28 },
    { roles: MID_ROLES, x: 60, y: 28 },
    { roles: MID_ROLES, x: 80, y: 28 },
    { roles: ATT_ROLES, x: 15, y: 12 },
    { roles: ATT_ROLES, x: 50, y: 8 },
    { roles: ATT_ROLES, x: 85, y: 12 },
  ],
  '3-4-1-2': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 25, y: 40 },
    { roles: DEF_ROLES, x: 50, y: 40 },
    { roles: DEF_ROLES, x: 75, y: 40 },
    { roles: MID_ROLES, x: 20, y: 28 },
    { roles: MID_ROLES, x: 40, y: 28 },
    { roles: MID_ROLES, x: 60, y: 28 },
    { roles: MID_ROLES, x: 80, y: 28 },
    { roles: ATT_ROLES, x: 50, y: 16 },
    { roles: ATT_ROLES, x: 35, y: 6 },
    { roles: ATT_ROLES, x: 65, y: 6 },
  ],
  '3-4-2-1': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 25, y: 40 },
    { roles: DEF_ROLES, x: 50, y: 40 },
    { roles: DEF_ROLES, x: 75, y: 40 },
    { roles: MID_ROLES, x: 20, y: 28 },
    { roles: MID_ROLES, x: 40, y: 28 },
    { roles: MID_ROLES, x: 60, y: 28 },
    { roles: MID_ROLES, x: 80, y: 28 },
    { roles: ATT_ROLES, x: 35, y: 14 },
    { roles: ATT_ROLES, x: 65, y: 14 },
    { roles: ATT_ROLES, x: 50, y: 4 },
  ],
  '3-5-2': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 25, y: 40 },
    { roles: DEF_ROLES, x: 50, y: 40 },
    { roles: DEF_ROLES, x: 75, y: 40 },
    { roles: MID_ROLES, x: 15, y: 26 },
    { roles: MID_ROLES, x: 35, y: 24 },
    { roles: MID_ROLES, x: 65, y: 24 },
    { roles: MID_ROLES, x: 85, y: 26 },
    { roles: MID_ROLES, x: 50, y: 20 },
    { roles: ATT_ROLES, x: 35, y: 8 },
    { roles: ATT_ROLES, x: 65, y: 8 },
  ],
  '3-5-1-1': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 25, y: 40 },
    { roles: DEF_ROLES, x: 50, y: 40 },
    { roles: DEF_ROLES, x: 75, y: 40 },
    { roles: MID_ROLES, x: 15, y: 26 },
    { roles: MID_ROLES, x: 35, y: 24 },
    { roles: MID_ROLES, x: 65, y: 24 },
    { roles: MID_ROLES, x: 85, y: 26 },
    { roles: MID_ROLES, x: 50, y: 20 },
    { roles: ATT_ROLES, x: 50, y: 10 },
    { roles: ATT_ROLES, x: 50, y: 3 },
  ],
  '4-3-3': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 20, y: 40 },
    { roles: DEF_ROLES, x: 40, y: 40 },
    { roles: DEF_ROLES, x: 60, y: 40 },
    { roles: DEF_ROLES, x: 80, y: 40 },
    { roles: MID_ROLES, x: 25, y: 26 },
    { roles: MID_ROLES, x: 50, y: 26 },
    { roles: MID_ROLES, x: 75, y: 26 },
    { roles: ATT_ROLES, x: 15, y: 12 },
    { roles: ATT_ROLES, x: 50, y: 8 },
    { roles: ATT_ROLES, x: 85, y: 12 },
  ],
  '4-3-1-2': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 20, y: 40 },
    { roles: DEF_ROLES, x: 40, y: 40 },
    { roles: DEF_ROLES, x: 60, y: 40 },
    { roles: DEF_ROLES, x: 80, y: 40 },
    { roles: MID_ROLES, x: 25, y: 26 },
    { roles: MID_ROLES, x: 50, y: 26 },
    { roles: MID_ROLES, x: 75, y: 26 },
    { roles: ATT_ROLES, x: 50, y: 16 },
    { roles: ATT_ROLES, x: 35, y: 6 },
    { roles: ATT_ROLES, x: 65, y: 6 },
  ],
  '4-4-2': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 20, y: 40 },
    { roles: DEF_ROLES, x: 40, y: 40 },
    { roles: DEF_ROLES, x: 60, y: 40 },
    { roles: DEF_ROLES, x: 80, y: 40 },
    { roles: MID_ROLES, x: 20, y: 26 },
    { roles: MID_ROLES, x: 40, y: 26 },
    { roles: MID_ROLES, x: 60, y: 26 },
    { roles: MID_ROLES, x: 80, y: 26 },
    { roles: ATT_ROLES, x: 35, y: 8 },
    { roles: ATT_ROLES, x: 65, y: 8 },
  ],
  '4-1-4-1': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 20, y: 40 },
    { roles: DEF_ROLES, x: 40, y: 40 },
    { roles: DEF_ROLES, x: 60, y: 40 },
    { roles: DEF_ROLES, x: 80, y: 40 },
    { roles: MID_ROLES, x: 50, y: 30 },
    { roles: MID_ROLES, x: 20, y: 20 },
    { roles: MID_ROLES, x: 40, y: 20 },
    { roles: MID_ROLES, x: 60, y: 20 },
    { roles: MID_ROLES, x: 80, y: 20 },
    { roles: ATT_ROLES, x: 50, y: 6 },
  ],
  '4-4-1-1': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 20, y: 40 },
    { roles: DEF_ROLES, x: 40, y: 40 },
    { roles: DEF_ROLES, x: 60, y: 40 },
    { roles: DEF_ROLES, x: 80, y: 40 },
    { roles: MID_ROLES, x: 20, y: 26 },
    { roles: MID_ROLES, x: 40, y: 26 },
    { roles: MID_ROLES, x: 60, y: 26 },
    { roles: MID_ROLES, x: 80, y: 26 },
    { roles: ATT_ROLES, x: 50, y: 14 },
    { roles: ATT_ROLES, x: 50, y: 5 },
  ],
  '4-2-3-1': [
    { roles: ['Por'], x: 50, y: 55 },
    { roles: DEF_ROLES, x: 20, y: 40 },
    { roles: DEF_ROLES, x: 40, y: 40 },
    { roles: DEF_ROLES, x: 60, y: 40 },
    { roles: DEF_ROLES, x: 80, y: 40 },
    { roles: MID_ROLES, x: 30, y: 28 },
    { roles: MID_ROLES, x: 70, y: 28 },
    { roles: MID_ROLES, x: 20, y: 18 },
    { roles: MID_ROLES, x: 50, y: 18 },
    { roles: MID_ROLES, x: 80, y: 18 },
    { roles: ATT_ROLES, x: 50, y: 6 },
  ],
}

/**
 * Find the best position slot for a player given their roles and formation.
 * Returns index into the formation's position array, or -1 if no fit found.
 */
export function findBestSlot(
  formationLabel: string,
  playerRoles: (typeof import('@/types').MANTRA_ROLES)[number][],
  occupiedSlots: Set<number>,
): number {
  const slots = FORMATION_POSITIONS[formationLabel]
  if (!slots) return -1

  // Find first unoccupied slot that accepts at least one of this player's roles
  for (let i = 0; i < slots.length; i++) {
    if (!occupiedSlots.has(i) && playerRoles.some((r) => slots[i].roles.includes(r))) {
      return i
    }
  }

  return -1
}
