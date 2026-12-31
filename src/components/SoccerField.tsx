import type { MantraRole } from '@/types'

interface FieldPlayer {
  name: string
  role: MantraRole
  score: number
}

interface SoccerFieldProps {
  teamName: string
  formation: string
  players: FieldPlayer[]
  totalScore: number
}

const ROLE_POSITIONS: Record<MantraRole, { row: number; col: number; color: string }> = {
  Por: { row: 5, col: 1, color: 'bg-amber-100 border-amber-300' },
  Dc: { row: 4, col: 2, color: 'bg-red-100 border-red-300' },
  B: { row: 4, col: 2, color: 'bg-red-100 border-red-300' },
  Dd: { row: 3, col: 1, color: 'bg-red-100 border-red-300' },
  Ds: { row: 3, col: 3, color: 'bg-red-100 border-red-300' },
  E: { row: 3, col: 2, color: 'bg-red-100 border-red-300' },
  M: { row: 2, col: 2, color: 'bg-green-100 border-green-300' },
  C: { row: 2, col: 2, color: 'bg-green-100 border-green-300' },
  T: { row: 1, col: 2, color: 'bg-blue-100 border-blue-300' },
  W: { row: 1, col: 1.5, color: 'bg-blue-100 border-blue-300' },
  A: { row: 1, col: 2.5, color: 'bg-blue-100 border-blue-300' },
  Pc: { row: 0, col: 2, color: 'bg-purple-100 border-purple-300' },
}

export function SoccerField({ teamName, formation, players, totalScore }: SoccerFieldProps) {
  // Position players on the field based on their primary role, spreading horizontally
  // to avoid overlap when multiple players share the same role.
  const positioned = players.map((p, idx) => {
    const basePos = ROLE_POSITIONS[p.role] || { row: 2, col: 2, color: 'bg-gray-100 border-gray-300' }

    // Count how many players before this one have the same role to spread them horizontally.
    const sameRoleBefore = players.slice(0, idx).filter((x) => x.role === p.role).length
    const totalSameRole = players.filter((x) => x.role === p.role).length

    // Spread across columns: for N players of same role, offset each by ±(N-1)*0.3 around baseCol
    const offset = totalSameRole === 1 ? 0 : ((sameRoleBefore + 1) - (totalSameRole + 1) / 2) * 0.4
    const col = Math.max(0.5, Math.min(3.5, basePos.col + offset))

    return {
      ...p,
      pos: { ...basePos, col },
    }
  })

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
          {positioned.map((p, i) => {
            const pct = {
              x: (p.pos.col / 4) * 100,
              y: (p.pos.row / 5.5) * 100,
            }
            return (
              <div
                key={i}
                className="absolute -translate-x-1/2 -translate-y-1/2 transform"
                style={{ left: `${pct.x}%`, top: `${pct.y}%` }}
              >
                <div
                  className={`flex h-10 w-10 flex-col items-center justify-center rounded-full border-2 ${p.pos.color} text-[10px] font-bold leading-tight shadow-sm`}
                >
                  <span>{p.role}</span>
                  <span className="text-xs">{p.score}</span>
                </div>
                <div className="mt-1 w-14 truncate text-center text-[9px] text-(--color-fg-muted)">
                  {p.name}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
