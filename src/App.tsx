import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'

import { AppShell } from '@/components/AppShell'
import { SeasonShell } from '@/components/SeasonShell'
import { SessionProvider } from '@/store/session'
import { SeasonProvider } from '@/store/season'
import { DashboardScreen } from '@/screens/DashboardScreen'
import { LandingScreen } from '@/screens/LandingScreen'
import { LiveDraftScreen } from '@/screens/LiveDraftScreen'
import { PrepBoardScreen } from '@/screens/PrepBoardScreen'
import { SettingsScreen } from '@/screens/SettingsScreen'
import { SetupScreen } from '@/screens/SetupScreen'
import { StrategyBuilderScreen } from '@/screens/StrategyBuilderScreen'
import SimulationDraftScreen from '@/screens/SimulationDraftScreen'
import { SeasonPlayersScreen } from '@/screens/season/SeasonPlayersScreen'
import { SeasonMatchdaysScreen } from '@/screens/season/SeasonMatchdaysScreen'
import { SeasonLeaguesScreen } from '@/screens/season/SeasonLeaguesScreen'
import { SeasonAnalysisScreen } from '@/screens/season/SeasonAnalysisScreen'
import { SeasonRankingsScreen } from '@/screens/season/SeasonRankingsScreen'
import { PlayerDetailScreen } from '@/screens/season/PlayerDetailScreen'

function DraftRoot() {
  return (
    <SessionProvider>
      <AppShell />
    </SessionProvider>
  )
}

function SeasonRoot() {
  return (
    <SeasonProvider>
      <SeasonShell />
    </SeasonProvider>
  )
}

/** Landing picks a mode (spec §6); each mode keeps its own provider and nav. */
const router = createBrowserRouter(
  [
    { path: '/', element: <LandingScreen /> },
    {
      path: '/draft',
      element: <DraftRoot />,
      children: [
        { index: true, element: <Navigate to="live" replace /> },
        { path: 'setup', element: <SetupScreen /> },
        { path: 'prep', element: <PrepBoardScreen /> },
        { path: 'strategy', element: <StrategyBuilderScreen /> },
        { path: 'simulate', element: <SimulationDraftScreen /> },
        { path: 'live', element: <LiveDraftScreen /> },
        { path: 'dashboard', element: <DashboardScreen /> },
        { path: 'settings', element: <SettingsScreen /> },
      ],
    },
    {
      path: '/season',
      element: <SeasonRoot />,
      children: [
        { index: true, element: <Navigate to="analysis" replace /> },
        { path: 'players', element: <SeasonPlayersScreen /> },
        { path: 'players/:playerId', element: <PlayerDetailScreen /> },
        { path: 'rankings', element: <SeasonRankingsScreen /> },
        { path: 'matchdays', element: <SeasonMatchdaysScreen /> },
        { path: 'leagues', element: <SeasonLeaguesScreen /> },
        { path: 'analysis', element: <SeasonAnalysisScreen /> },
      ],
    },
  ],
  {
    basename: import.meta.env.BASE_URL,
  },
)

export default function App() {
  return <RouterProvider router={router} />
}
