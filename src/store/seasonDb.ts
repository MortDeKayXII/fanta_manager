/**
 * IndexedDB persistence for season tracking — separate Dexie database from the
 * draft (`store/db.ts`), so the two domains can evolve their schemas
 * independently and a reset of one never touches the other.
 *
 * Single row, whole-object writes, same reasoning as the draft session: a
 * season (players + gameweeks) is read and written in full.
 */

import Dexie, { type EntityTable } from 'dexie'

import type { SeasonData } from '@/types'

const db = new Dexie('fantaseason') as Dexie & {
  seasons: EntityTable<SeasonData, 'id'>
  meta: EntityTable<{ key: string; value: string }, 'key'>
}

db.version(1).stores({
  seasons: 'id, created_at, name',
  meta: 'key',
})

const ACTIVE_KEY = 'active_season_id'

export async function loadActiveSeason(): Promise<SeasonData | undefined> {
  const id = (await db.meta.get(ACTIVE_KEY))?.value
  if (id) {
    const found = await db.seasons.get(id)
    if (found) return found
  }
  const [latest] = await db.seasons.orderBy('created_at').reverse().limit(1).toArray()
  return latest
}

export async function saveSeason(season: SeasonData): Promise<void> {
  await db.seasons.put(season)
  await db.meta.put({ key: ACTIVE_KEY, value: season.id })
}

export async function clearAll(): Promise<void> {
  await db.transaction('rw', db.seasons, db.meta, async () => {
    await db.seasons.clear()
    await db.meta.clear()
  })
}
