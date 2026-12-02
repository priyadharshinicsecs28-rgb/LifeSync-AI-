import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Calendar,
  CalendarDays,
  Repeat,
  Sparkles,
  CheckSquare,
  Clock,
  Bell,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/setup', label: 'Initial Routine Setup', icon: PlusCircle },
  { to: '/daily', label: 'Daily Planner', icon: Calendar },
  { to: '/weekly', label: 'Weekly Planner (Mon–Fri)', icon: CalendarDays },
  { to: '/routines', label: 'My Routines', icon: Repeat },
  { to: '/detection', label: 'Routine Detection', icon: Sparkles },
  { to: '/tasks', label: 'Task Management', icon: CheckSquare },
  { to: '/reschedule', label: 'Reschedule', icon: Clock },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#FFFFFF] text-[#26354A]">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-[#26354A]/20 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#F3F8FC] border-r border-[#E2ECF5] flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-[#E2ECF5]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#8DB9E8] flex items-center justify-center text-white font-bold shadow-sm">
              LS
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight text-[#26354A]">LifeSync AI</h1>
              <p className="text-[11px] text-[#26354A]/60">Mon–Fri Adaptive Planner</p>
            </div>
          </div>
          <button className="lg:hidden p-1" onClick={() => setMobileOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EDE9FE] text-[#26354A] shadow-xs'
                    : 'text-[#26354A]/75 hover:bg-[#FFFFFF] hover:text-[#26354A]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#E2ECF5] bg-[#FFFFFF]/60">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{user?.name || 'User'}</p>
              <p className="text-xs text-[#26354A]/60 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="p-2 rounded-lg text-[#26354A]/70 hover:bg-[#EDE9FE] hover:text-[#26354A] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-[#E5EEF6] bg-[#FFFFFF] px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-[#F3F8FC]"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="hidden lg:flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full bg-[#E8F5EE] text-[#26354A]">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            5-Day Workweek Active (Monday – Friday)
          </div>
          <div className="flex items-center gap-3">
            <NavLink
              to="/notifications"
              className="p-2 rounded-xl bg-[#F3F8FC] hover:bg-[#EDE9FE] transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
