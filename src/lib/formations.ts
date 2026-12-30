/**
 * Mantra formation modules: shared, static data (no store, no domain logic) —
 * safe for both the draft's manual simulation board and the season's
 * best-XI optimizer to import without coupling those two domains together.
 */

import type { MantraRole } from '@/types'

export interface FormationPosition {
  id: string
  label: string
  roles: MantraRole[]
  row: number
}

export interface Formation {
  id: string
  label: string
  positions: FormationPosition[]
}

export const FORMATIONS: Formation[] = [
  // 3-4-3
  {
    id: '3-4-3',
    label: '3-4-3',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dc-1', label: 'DC', roles: ['B', 'Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-3', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'e-1', label: 'E', roles: ['E'], row: 3 },
      { id: 'c-1', label: 'C', roles: ['C'], row: 3 },
      { id: 'm-2', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'e-2', label: 'E', roles: ['E'], row: 3 },
      { id: 'a-1', label: 'W/A', roles: ['W', 'A'], row: 4 },
      { id: 'pc-1', label: 'A/PC', roles: ['A', 'Pc'], row: 4 },
      { id: 'a-2', label: 'W/A', roles: ['W', 'A'], row: 4 },
    ],
  },

  // 3-4-1-2
  {
    id: '3-4-1-2',
    label: '3-4-1-2',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dc-1', label: 'DC', roles: ['B', 'Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-3', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'e-1', label: 'E', roles: ['E'], row: 3 },
      { id: 'c-1', label: 'C', roles: ['C'], row: 3 },
      { id: 'm-2', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'e-2', label: 'E', roles: ['E'], row: 3 },
      { id: 't-1', label: 'T', roles: ['T'], row: 4 },
      { id: 'pc-1', label: 'A/PC', roles: ['A', 'Pc'], row: 5 },
      { id: 'pc-2', label: 'A/PC', roles: ['A', 'Pc'], row: 5 },
    ],
  },

  // 3-4-2-1
  {
    id: '3-4-2-1',
    label: '3-4-2-1',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dc-1', label: 'DC', roles: ['B', 'Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-3', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'e-1', label: 'E', roles: ['E'], row: 3 },
      { id: 'm-1', label: 'M', roles: ['M'], row: 3 },
      { id: 'm-2', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'w-1', label: 'W', roles: ['E', 'W'], row: 3 },
      { id: 't-1', label: 'T', roles: ['T'], row: 4 },
      { id: 't-2', label: 'T/A', roles: ['T', 'A'], row: 4 },
      { id: 'pc-1', label: 'PC', roles: ['A', 'Pc'], row: 4 },
    ],
  },

  // 3-5-2
  {
    id: '3-5-2',
    label: '3-5-2',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dc-1', label: 'DC', roles: ['B', 'Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-3', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'e-1', label: 'E', roles: ['E'], row: 3 },
      { id: 'm-1', label: 'M', roles: ['M'], row: 3 },
      { id: 'm-2', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'c-1', label: 'C', roles: ['C'], row: 3 },
      { id: 'e-2', label: 'E/W', roles: ['E', 'W'], row: 3 },
      { id: 'a-1', label: 'A/PC', roles: ['A', 'Pc'], row: 4 },
      { id: 'a-2', label: 'A/PC', roles: ['A', 'Pc'], row: 4 },
    ],
  },

  // 3-5-1-1
  {
    id: '3-5-1-1',
    label: '3-5-1-1',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dc-1', label: 'DC', roles: ['B', 'Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-3', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'm-1', label: 'M', roles: ['M'], row: 3 },
      { id: 'm-2', label: 'M', roles: ['M'], row: 3 },
      { id: 'c-1', label: 'C', roles: ['C'], row: 3 },
      { id: 'e-1', label: 'E/W', roles: ['E', 'W'], row: 4 },
      { id: 'e-2', label: 'E/W', roles: ['E', 'W'], row: 4 },
      { id: 't-1', label: 'T/A', roles: ['T', 'A'], row: 4 },
      { id: 'a-1', label: 'A/PC', roles: ['A', 'Pc'], row: 5 },
    ],
  },

  // 4-3-3
  {
    id: '4-3-3',
    label: '4-3-3',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dd', label: 'DD', roles: ['Dd'], row: 2 },
      { id: 'dc-1', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'ds', label: 'DS', roles: ['Ds'], row: 2 },
      { id: 'm-1', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'm-2', label: 'M', roles: ['M'], row: 3 },
      { id: 'c-1', label: 'C', roles: ['C'], row: 3 },
      { id: 'w-1', label: 'W/A', roles: ['W', 'A'], row: 4 },
      { id: 'a-1', label: 'A/PC', roles: ['A', 'Pc'], row: 4 },
      { id: 'w-2', label: 'W/A', roles: ['W', 'A'], row: 4 },
    ],
  },

  // 4-3-1-2
  {
    id: '4-3-1-2',
    label: '4-3-1-2',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dd', label: 'DD', roles: ['Dd'], row: 2 },
      { id: 'dc-1', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'ds', label: 'DS', roles: ['Ds'], row: 2 },
      { id: 'm-1', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'm-2', label: 'M', roles: ['M'], row: 3 },
      { id: 'c-1', label: 'C', roles: ['C'], row: 3 },
      { id: 't-1', label: 'T', roles: ['T'], row: 4 },
      { id: 'a-1', label: 'T/A/PC', roles: ['T', 'A', 'Pc'], row: 5 },
      { id: 'a-2', label: 'A/PC', roles: ['A', 'Pc'], row: 5 },
    ],
  },

  // 4-4-2
  {
    id: '4-4-2',
    label: '4-4-2',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dd', label: 'DD', roles: ['Dd'], row: 2 },
      { id: 'dc-1', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'ds', label: 'DS', roles: ['Ds'], row: 2 },
      { id: 'e-1', label: 'E', roles: ['E'], row: 3 },
      { id: 'm-2', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'c-1', label: 'C', roles: ['C'], row: 3 },
      { id: 'e-2', label: 'E/W', roles: ['E', 'W'], row: 3 },
      { id: 'a-1', label: 'A/PC', roles: ['A', 'Pc'], row: 4 },
      { id: 'a-2', label: 'A/PC', roles: ['A', 'Pc'], row: 4 },
    ],
  },

  // 4-1-4-1
  {
    id: '4-1-4-1',
    label: '4-1-4-1',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dd', label: 'DD', roles: ['Dd'], row: 2 },
      { id: 'dc-1', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'ds', label: 'DS', roles: ['Ds'], row: 2 },
      { id: 'm-1', label: 'M', roles: ['M'], row: 3 },
      { id: 'e-1', label: 'E/W', roles: ['E', 'W'], row: 4 },
      { id: 'c-1', label: 'C/T', roles: ['C', 'T'], row: 4 },
      { id: 't-1', label: 'T', roles: ['T'], row: 4 },
      { id: 'w-1', label: 'W', roles: ['W'], row: 4 },
      { id: 'a-1', label: 'A/PC', roles: ['A', 'Pc'], row: 5 },
    ],
  },

  // 4-4-1-1
  {
    id: '4-4-1-1',
    label: '4-4-1-1',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dd', label: 'DD', roles: ['Dd'], row: 2 },
      { id: 'dc-1', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'ds', label: 'DS', roles: ['Ds'], row: 2 },
      { id: 'm-1', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'c-1', label: 'C', roles: ['C'], row: 3 },
      { id: 'e-1', label: 'E/W', roles: ['E', 'W'], row: 4 },
      { id: 't-1', label: 'T/A', roles: ['T', 'A'], row: 4 },
      { id: 'e-2', label: 'E/W', roles: ['E', 'W'], row: 4 },
      { id: 'a-1', label: 'A/PC', roles: ['A', 'Pc'], row: 5 },
    ],
  },

  // 4-2-3-1
  {
    id: '4-2-3-1',
    label: '4-2-3-1',
    positions: [
      { id: 'por', label: 'POR', roles: ['Por'], row: 1 },
      { id: 'dd', label: 'DD', roles: ['Dd'], row: 2 },
      { id: 'dc-1', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'dc-2', label: 'DC', roles: ['Dc'], row: 2 },
      { id: 'ds', label: 'DS', roles: ['Ds'], row: 2 },
      { id: 'm-1', label: 'M', roles: ['M'], row: 3 },
      { id: 'm-2', label: 'M/C', roles: ['M', 'C'], row: 3 },
      { id: 'w-1', label: 'W', roles: ['W', 'T'], row: 4 },
      { id: 't-1', label: 'T', roles: ['T'], row: 4 },
      { id: 'w-2', label: 'W/A', roles: ['W', 'A'], row: 4 },
      { id: 'a-1', label: 'A/PC', roles: ['A', 'Pc'], row: 5 },
    ],
  },
]
