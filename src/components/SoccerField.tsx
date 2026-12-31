import { FORMATION_POSITIONS } from '@/lib/formationPositions'
import type { MantraRole } from '@/types'

interface FieldPlayer {
  name: string
  roles: MantraRole[]
  score: number
}

interface SoccerFieldProps {
  teamName: string
  formation: string
  players: FieldPlayer[]
  totalScore: number
}

const ROLE_COLOR: Record<MantraRole, string> = {
  Por: 'bg-amber-100 border-amber-300',
  Dc: 'bg-red-100 border-red-300',
  B: 'bg-red-100 border-red-300',
  Dd: 'bg-red-100 border-red-300',
  Ds: 'bg-red-100 border-red-300',
  E: 'bg-red-100 border-red-300',
  M: 'bg-green-100 border-green-300',
  C: 'bg-green-100 border-green-300',
  T: 'bg-blue-100 border-blue-300',
  W: 'bg-blue-100 border-blue-300',
  A: 'bg-blue-100 border-blue-300',
  Pc: 'bg-purple-100 border-purple-300',
}

export function SoccerField({ teamName, formation, players, totalScore }: SoccerFieldProps) {
  const positions = FORMATION_POSITIONS[formation]
  if (!positions || positions.length === 0) {
    return (
      <div className="rounded-lg border-2 border-(--color-border) bg-(--color-surface-2) p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">{teamName}</h3>
            <p className="text-xs text-(--color-fg-subtle)">{formation}</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">{totalScore.toFixed(1)}</p>
          </div>
        </div>
        <div className="rounded bg-(--color-surface) p-4 text-xs text-(--color-fg-subtle)">
          Formazione non riconosciuta
        </div>
      </div>
    )
  }

  // Reorganize starters into tactical order matching formation positions
  // Position 0: Por, Positions 1-3: Defenders, Positions 4-7: Midfielders, Positions 8-9: Attacking, Position 10: Striker
  const defRoles: MantraRole[] = ['Dc', 'B', 'Dd', 'Ds', 'E']
  const midRoles: MantraRole[] = ['M', 'C']
  const attRoles: MantraRole[] = ['T', 'W', 'A']
  const strRoles: MantraRole[] = ['Pc']

  const gk = players.find((p) => p.roles.includes('Por'))
  const defenders = players.filter((p) => p.roles.some((r) => defRoles.includes(r)) && p !== gk).slice(0, 3)
  const midfielders = players.filter((p) => p.roles.some((r) => midRoles.includes(r)) && ![gk, ...defenders].includes(p)).slice(0, 4)
  const attacking = players.filter((p) => p.roles.some((r) => attRoles.includes(r)) && ![gk, ...defenders, ...midfielders].includes(p)).slice(0, 2)
  const striker = players.find((p) => p.roles.some((r) => strRoles.includes(r)) && ![gk, ...defenders, ...midfielders, ...attacking].includes(p))

  const orderedStarters = [gk, ...defenders, ...midfielders, ...attacking, striker].filter(Boolean)

  // Map tactically ordered starters to formation positions
  const positioned = orderedStarters
    .filter((p): p is FieldPlayer => p !== undefined)
    .map((player, idx) => ({
      player,
      x: positions[idx]?.x ?? 50,
      y: positions[idx]?.y ?? 30,
    }))

  return (
    <div className="rounded-lg border-2 border-(--color-border) bg-(--color-surface-2) p-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">{teamName}</h3>
          <p className="text-xs text-(--color-fg-subtle)">{formation}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold">{totalScore.toFixed(1)}</p>
        </div>
      </div>

      {/* Soccer Field */}
      <div className="relative mx-auto aspect-video max-w-2xl rounded-lg border-4 border-white bg-gradient-to-b from-green-700 to-green-600 p-4">
        {/* Field lines */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          pointerEvents="none"
        >
          {/* Center line */}
          <line x1="50" y1="0" x2="50" y2="60" stroke="white" strokeWidth="0.5" />
          {/* Center circle */}
          <circle cx="50" cy="30" r="8" stroke="white" strokeWidth="0.5" fill="none" />
          {/* Goal boxes */}
          <rect x="0" y="20" width="16" height="20" stroke="white" strokeWidth="0.5" fill="none" />
          <rect x="84" y="20" width="16" height="20" stroke="white" strokeWidth="0.5" fill="none" />
        </svg>

        {/* Players positioned on field */}
        <div className="relative h-full w-full">
          {positioned.map((p, i) => (
            <div
              key={i}
              className="absolute -translate-x-1/2 -translate-y-1/2 transform"
              style={{ left: `${p.x}%`, top: `${(p.y / 60) * 100}%` }}
            >
              <div
                className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 ${ROLE_COLOR[p.player.roles[0]]} shadow-sm`}
                title={p.player.name}
              >
                <span className="text-sm font-bold">{p.player.score.toFixed(1)}</span>
                <span className="text-[10px] font-semibold text-gray-700">{p.player.roles[0]}</span>
              </div>
              <div className="mt-1.5 w-16 truncate text-center text-[10px] font-medium text-(--color-fg-muted)">
                {p.player.name}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
