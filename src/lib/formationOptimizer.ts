/**
 * Best-XI optimizer: given a roster and a scoring function, picks the
 * formation (lib/formations.ts) and starting eleven that maximizes total
 * score, honoring each slot's eligible roles.
 *
 * The per-formation assignment is a constrained-first greedy (fill the
 * slot with the fewest eligible candidates first, taking the best scorer
 * each time) rather than an exact max-weight matching: at eleven slots and
 * a few dozen candidates the two agree in practice, and the heuristic is
 * trivial to reason about when a user asks "why is X on the bench".
 */

import type { Formation, FormationPosition } from '@/lib/formations'
import { FORMATIONS } from '@/lib/formations'
import type { SeasonPlayer } from '@/types'

export interface FormationPick {
  position: FormationPosition
  player: SeasonPlayer
  score: number
}

export interface BestFormationResult {
  formation: Formation
  starters: FormationPick[]
  bench: SeasonPlayer[]
  totalScore: number
}

/** Assigns one roster to one formation, greedily, by least-flexible slot first. */
function assignFormation(
  formation: Formation,
  roster: SeasonPlayer[],
  scoreOf: (p: SeasonPlayer) => number,
): { starters: FormationPick[]; totalScore: number } {
  const candidates = roster
    .map((player) => ({ player, score: scoreOf(player) }))
    .sort((a, b) => b.score - a.score)

  const used = new Set<string>()
  const slotOrder = [...formation.positions].sort((a, b) => a.roles.length - b.roles.length)
  const starters: FormationPick[] = []

  for (const position of slotOrder) {
    const pick = candidates.find(
      (c) => !used.has(c.player.id) && c.player.roles.some((r) => position.roles.includes(r)),
    )
    if (!pick) continue
    used.add(pick.player.id)
    starters.push({ position, player: pick.player, score: pick.score })
  }

  return { starters, totalScore: starters.reduce((s, p) => s + p.score, 0) }
}

export function bestFormation(
  roster: SeasonPlayer[],
  scoreOf: (p: SeasonPlayer) => number,
  formations: Formation[] = FORMATIONS,
): BestFormationResult | undefined {
  if (roster.length === 0) return undefined

  let best: { formation: Formation; starters: FormationPick[]; totalScore: number } | undefined
  for (const formation of formations) {
    const result = assignFormation(formation, roster, scoreOf)
    // Require a full XI — a formation the roster can't fill isn't a candidate.
    if (result.starters.length < formation.positions.length) continue
    if (!best || result.totalScore > best.totalScore) best = { formation, ...result }
  }
  if (!best) return undefined

  const startingIds = new Set(best.starters.map((s) => s.player.id))
  const bench = roster
    .filter((p) => !startingIds.has(p.id))
    .sort((a, b) => scoreOf(b) - scoreOf(a))

  return { formation: best.formation, starters: best.starters, bench, totalScore: best.totalScore }
}
