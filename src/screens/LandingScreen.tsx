import { Link } from 'react-router-dom'
import { Gavel, LineChart } from 'lucide-react'

const CARDS = [
  {
    to: '/draft',
    icon: Gavel,
    title: 'Draft',
    description:
      "Prepara l'asta: importa il database giocatori, costruisci le strategie e gestisci l'asta live.",
  },
  {
    to: '/season',
    icon: LineChart,
    title: 'Stagione',
    description:
      'A campionato in corso: importa i voti di ogni giornata e scopri come sta andando la tua squadra, chi non rendi e chi puntare per uno scambio.',
  },
] as const

export function LandingScreen() {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="w-full max-w-3xl">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">FantaDraft Assistant</h1>
          <p className="mt-1 text-sm text-(--color-fg-subtle)">
            Scegli cosa vuoi fare
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {CARDS.map(({ to, icon: Icon, title, description }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col gap-3 rounded-xl border border-(--color-border) bg-(--color-surface) p-6 transition-colors hover:border-(--color-brand) hover:bg-(--color-surface-2)"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-(--color-surface-3) text-(--color-brand)">
                <Icon size={20} strokeWidth={2} />
              </div>
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="text-sm text-(--color-fg-muted)">{description}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
