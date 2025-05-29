import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Pill,
  Grid3X3,
  ClipboardList,
  Settings,
  WifiOff,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useData } from '../context/DataContext'

function NavItems() {
  const { t } = useTranslation()
  return [
    { to: '/',              icon: LayoutDashboard, label: t('dashboard') },
    { to: '/patients',      icon: Users,           label: t('patients')  },
    { to: '/medications',   icon: Pill,            label: t('medications')},
    { to: '/silos',         icon: Grid3X3,         label: t('silos')     },
    { to: '/prescriptions', icon: ClipboardList,   label: t('prescriptions')},
    { to: '/wheel',         icon: RotateCcw,       label: t('wheel')     },
    { to: '/settings',      icon: Settings,        label: t('settings')  },
  ]
}

function NavItem({ to, icon: Icon, label }: { to: string; icon: typeof Settings; label: string }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-sky-500/20 text-sky-400'
            : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
        }`
      }
    >
      <Icon size={18} />
      <span>{label}</span>
    </NavLink>
  )
}

export default function Layout() {
  const { online, saving, loading } = useData()
  const { t } = useTranslation()
  const navItems = NavItems()

  return (
    <div className="flex h-screen bg-slate-900 text-slate-100">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex flex-col w-56 border-r border-slate-700 bg-slate-800 p-4 shrink-0">
        <div className="flex items-center gap-2 mb-6 px-1">
          <div className="w-7 h-7 rounded-lg bg-sky-500 flex items-center justify-center text-white font-bold text-sm">P</div>
          <span className="font-semibold text-slate-100">PillDispenser</span>
        </div>

        <nav className="flex flex-col gap-1 flex-1">
          {navItems.map(item => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>

        {/* Status bar */}
        <div className="mt-4 px-1 flex items-center gap-2 text-xs">
          {saving || loading ? (
            <Loader2 size={13} className="animate-spin text-sky-400" />
          ) : !online ? (
            <WifiOff size={13} className="text-rose-400" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          )}
          <span className={`${!online ? 'text-rose-400' : 'text-slate-500'}`}>
            {saving ? t('saving') : loading ? t('loading') : !online ? t('offline') : t('connected')}
          </span>
        </div>
      </aside>

      {/* Contenu principal */}
      <div className="flex flex-col flex-1 min-w-0">
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6">
          <Outlet />
        </main>

        {/* Bottom nav mobile */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-slate-800 border-t border-slate-700 flex justify-around z-10">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center py-2 px-3 text-xs gap-0.5 flex-1 ${
                  isActive ? 'text-sky-400' : 'text-slate-500'
                }`
              }
            >
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
