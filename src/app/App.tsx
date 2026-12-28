import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { PlayPage } from '../features/game/PlayPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { PlayersPage } from '../features/players/PlayersPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { SettingsProvider } from './SettingsContext';

export function App() {
  return (
    <SettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<PlayPage />} />
            <Route path="/players" element={<PlayersPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  );
}
