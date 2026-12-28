import { Dices, History, Settings, Users } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const navItems = [
  { to: '/', key: 'nav.play', icon: Dices, end: true },
  { to: '/players', key: 'nav.players', icon: Users, end: false },
  { to: '/history', key: 'nav.history', icon: History, end: false },
  { to: '/settings', key: 'nav.settings', icon: Settings, end: false },
] as const;

export function AppLayout() {
  const { t } = useTranslation();

  return (
    <div className="min-h-dvh flex flex-col md:flex-row bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
        <div className="flex items-center gap-3 px-3 py-2 mb-6">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Dices className="h-5 w-5" />
          </div>
          <span className="font-bold text-lg tracking-tight">{t('app.title')}</span>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Main navigation">
          {navItems.map(({ to, key, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span>{t(key)}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-24 md:pb-8">
        <div className="max-w-3xl mx-auto px-4 py-5 md:px-8 md:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {navItems.map(({ to, key, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{t(key)}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
