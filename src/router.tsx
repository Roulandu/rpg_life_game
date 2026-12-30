import { createHashRouter, Navigate } from 'react-router-dom'
import { App } from './app/App'
import { GameLayout } from './app/GameLayout'
import { AcademyScreen, CreateCareerScreen } from './ui'
import { DashboardScreen } from './ui'
import { FinanceScreen } from './ui'
import { InboxScreen } from './ui'
import { MatchdayScreen } from './ui'
import { MoveDetailScreen } from './ui'
import { MovesScreen } from './ui'
import { OfficeScreen } from './ui'
import { MoreScreen } from './ui'
import { ProfileScreen } from './ui'
import { ScheduleScreen } from './ui'
import { SettingsScreen } from './ui'
import { StaffScreen } from './ui'
import { TeamPlayerScreen } from './ui'
import { TeamScreen } from './ui'
import { TimelineScreen } from './ui'
import { TitleScreen } from './ui'

export const router = createHashRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <TitleScreen /> },
      { path: 'academy', element: <AcademyScreen /> },
      { path: 'create', element: <CreateCareerScreen /> },
      {
        element: <GameLayout />,
        children: [
          { path: 'game', element: <DashboardScreen /> },
          { path: 'match', element: <MatchdayScreen /> },
          { path: 'schedule', element: <ScheduleScreen /> },
          { path: 'inbox', element: <InboxScreen /> },
          { path: 'team', element: <TeamScreen /> },
          { path: 'team/:playerId', element: <TeamPlayerScreen /> },
          { path: 'moves', element: <MovesScreen /> },
          { path: 'moves/:moveId', element: <MoveDetailScreen /> },
          { path: 'finance', element: <FinanceScreen /> },
          { path: 'staff', element: <StaffScreen /> },
          { path: 'profile', element: <ProfileScreen /> },
          { path: 'office', element: <OfficeScreen /> },
          { path: 'more', element: <MoreScreen /> },
          { path: 'settings', element: <SettingsScreen /> },
          { path: 'timeline', element: <TimelineScreen /> },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
