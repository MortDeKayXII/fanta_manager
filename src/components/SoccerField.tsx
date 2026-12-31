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

// Classify roles into zones for formation positioning
const ROLE_ZONE: Record<MantraRole, 'gk' | 'def' | 'mid' | 'att'> = {
  Por: 'gk',
  Dc: 'def',
  B: 'def',
  Dd: 'def',
  Ds: 'def',
  E: 'def',
  M: 'mid',
  C: 'mid',
  T: 'mid',
  W: 'att',
  A: 'att',
  Pc: 'att',
}

export function SoccerField({ teamName, formation, players, totalScore }: SoccerFieldProps) {
  // Group players by zone
  const zones = {
    gk: players.filter((p) => ROLE_ZONE[p.role] === 'gk'),
    def: players.filter((p) => ROLE_ZONE[p.role] === 'def'),
    mid: players.filter((p) => ROLE_ZONE[p.role] === 'mid'),
    att: players.filter((p) => ROLE_ZONE[p.role] === 'att'),
  }

  // Position players with zone-based layout
  const positioned = players.map((p) => {
    const zone = ROLE_ZONE[p.role]
    let row: number
    let col: number

    if (zone === 'gk') {
      row = 5
      col = 2
    } else if (zone === 'def') {
      // Defenders: row 3.5, spread horizontally
      row = 3.5
      const count = zones.def.length
      const idx = zones.def.indexOf(p)
      col = count === 1 ? 2 : 0.8 + (idx / (count - 1)) * 2.4
    } else if (zone === 'mid') {
      // Midfielders: row 2.3, spread horizontally
      row = 2.3
      const count = zones.mid.length
      const idx = zones.mid.indexOf(p)
      col = count === 1 ? 2 : 0.8 + (idx / (count - 1)) * 2.4
    } else {
      // Attackers: row 0.8, spread horizontally
      row = 0.8
      const count = zones.att.length
      const idx = zones.att.indexOf(p)
      col = count === 1 ? 2 : 0.8 + (idx / (count - 1)) * 2.4
    }

    return {
      ...p,
      pos: { row, col, color: ROLE_COLOR[p.role] },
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
                  className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 ${p.pos.color} shadow-sm`}
                  title={p.name}
                >
                  <span className="text-sm font-bold">{p.score.toFixed(1)}</span>
                  <span className="text-[10px] font-semibold text-gray-700">{p.role}</span>
                </div>
                <div className="mt-1.5 w-16 truncate text-center text-[10px] font-medium text-(--color-fg-muted)">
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
