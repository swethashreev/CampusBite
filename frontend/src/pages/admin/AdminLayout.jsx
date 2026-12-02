import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  Package,
  ClipboardList,
  Users,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../api/client';
import AdminAnalyticsBar from './AdminAnalyticsBar';
import InstallAppBanner from '../../components/InstallAppBanner';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState(null);

  const refreshStats = useCallback(async () => {
    try {
      const data = await apiRequest('/api/admin/stats');
      setStats(data);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    refreshStats();
    const timer = setInterval(refreshStats, 10000);
    return () => clearInterval(timer);
  }, [refreshStats]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const navItems = [
    {
      to: '/admin/inventory',
      label: 'Food & Inventory',
      icon: Package,
    },
    {
      to: '/admin/orders',
      label: 'Order Management',
      icon: ClipboardList,
      badge: stats?.pending_orders || 0,
    },
    {
      to: '/admin/students',
      label: 'Students & Settings',
      icon: Users,
    },
  ];

  const linkClass = ({ isActive }) =>
    `flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
      isActive
        ? 'bg-[#E8601C] text-white shadow-lg shadow-[#E8601C]/25'
        : 'text-amber-100/80 hover:bg-[#3D2418] hover:text-white'
    }`;

  const mobileTabClass = ({ isActive }) =>
    `flex-1 flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-bold transition-colors relative ${
      isActive ? 'text-[#E8601C]' : 'text-[#6B4C3B] hover:text-[#2A1810]'
    }`;

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[#FDF7F0]">
      <div className="lg:hidden">
        <InstallAppBanner />
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#2A1810] text-white px-4 h-16 flex items-center justify-between border-b border-[#4A2E20] safe-top">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#E8601C] flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-extrabold text-sm leading-none">CampusBite Admin</div>
            <div className="text-[11px] text-amber-200/75 mt-0.5">{user?.name}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Toggle admin menu"
          className="p-2 rounded-lg hover:bg-[#3D2418]"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Dark Espresso Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'flex' : 'hidden'
        } lg:flex flex-col justify-between w-full lg:w-72 shrink-0 bg-[#2A1810] text-[#FDF7F0] p-5 lg:sticky lg:top-0 lg:h-dvh border-r border-[#4A2E20] z-20`}
      >
        <div className="space-y-8">
          {/* Desktop Brand */}
          <div className="hidden lg:flex items-center gap-3 px-1">
            <div className="w-11 h-11 rounded-2xl bg-[#E8601C] flex items-center justify-center shadow-lg shadow-[#E8601C]/30">
              <UtensilsCrossed className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-lg text-white leading-none">CampusBite</div>
              <div className="text-xs text-amber-200/75 mt-1">Canteen Admin Console</div>
            </div>
          </div>

          {/* 3 Main Navigation Tabs */}
          <nav aria-label="Admin sidebar navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={linkClass}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-white text-[#2A1810] text-xs font-extrabold">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Admin Identity + Logout */}
        <div className="pt-6 border-t border-[#4A2E20] space-y-3">
          <div className="rounded-2xl bg-[#382117] border border-[#533526] p-3.5">
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Administrator
            </div>
            <div className="font-bold text-sm text-white mt-1 truncate">{user?.name}</div>
            <div className="text-[11px] font-mono text-amber-200/70">{user?.register_number}</div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#3D2418] hover:bg-[#533526] text-amber-100 text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#FF9B5E]" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 space-y-6">
        <AdminAnalyticsBar stats={stats} />
        <Outlet context={{ refreshStats }} />
      </main>

      {/* Mobile Admin Bottom Tab Navigation */}
      <nav
        aria-label="Mobile admin navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFBF6]/95 backdrop-blur-md border-t border-[#EEDFCC] safe-bottom flex items-center justify-around shadow-[0_-6px_20px_rgba(42,24,16,0.08)]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className={mobileTabClass}>
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E8601C] text-white text-[10px] font-extrabold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
