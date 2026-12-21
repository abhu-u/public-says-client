import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  FileText,
  BarChart3,
  LayoutDashboard,
  ShieldCheck,
  Calendar,
  Menu,
  X,
  ExternalLink,
  Megaphone,
  ChevronsLeft,
  ChevronsRight,
  Users,
  LogOut,
  Shield,
  ChevronDown,
  TrendingUp,
  Mail,
  Files,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAdminAuth } from './AdminAuthContext';

const NAV_ITEMS = [
  {
    to: '/admin',
    label: 'Dashboard',
    sub: 'Overview',
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: '/admin/analytics',
    label: 'Analytics',
    sub: 'Insights',
    icon: TrendingUp,
  },
  {
    to: '/admin/categories',
    label: 'Categories',
    sub: 'Manage',
    icon: FolderKanban,
  },
  {
    to: '/admin/articles',
    label: 'Manage Articles',
    sub: 'Manage',
    icon: FileText,
  },
  {
    to: '/admin/polls',
    label: 'Manage Polls',
    sub: 'Manage',
    icon: BarChart3,
  },
  {
    to: '/admin/moderation',
    label: 'Moderation',
    sub: 'Manage',
    icon: ShieldCheck,
  },
  {
    to: '/admin/events',
    label: 'Events',
    sub: 'Manage',
    icon: Calendar,
  },
  {
    to: '/admin/prioritization',
    label: 'Prioritization',
    sub: 'Layouts',
    icon: Megaphone,
  },
  {
    to: '/admin/contacts',
    label: 'Contacts',
    sub: 'Messages',
    icon: Mail,
  },
  {
    to: '/admin/misc',
    label: 'Misc',
    sub: 'Site Pages',
    icon: Files,
  },
];

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const { adminUser, logoutAdmin } = useAdminAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('ps_admin_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [accountMenuOpen]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ps_admin_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.superAdminOnly || adminUser?.role === 'super_admin'
  );

  const SidebarContent = ({ isMobile = false }) => {
    const isCompact = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#001A4D] text-white border-r border-white/10">
        <div className="h-1 w-full bg-gradient-to-r from-[#FF2F75] via-[#FD4040] to-[#FF5A00] shrink-0" />
        <div
          className={`border-b border-white/10 flex items-center ${
            isCompact ? 'px-2.5 py-4 justify-center flex-col gap-3' : 'px-4 py-4 justify-between gap-2'
          }`}
        >
          <Link
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className={isCompact ? 'flex justify-center' : 'min-w-0'}
            title="Admin Studio"
          >
            {isCompact ? (
              <BrandLogo variant="icon" darkBg compact />
            ) : (
              <BrandLogo withTagline darkBg compact showSub />
            )}
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-sm text-white/70 hover:text-white"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="p-1.5 rounded-md bg-white/10 text-white/75 hover:bg-white/20 hover:text-white transition-colors shrink-0"
              aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCompact ? (
                <ChevronsRight className="w-4 h-4" />
              ) : (
                <ChevronsLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        <div
          className={`${
            isCompact ? 'px-2 py-3' : 'px-3 py-4'
          } flex-1 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.18)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/15 hover:[&::-webkit-scrollbar-thumb]:bg-white/30`}
        >
          {!isCompact && (
            <p className="px-2.5 mb-2 text-[10px] font-semibold uppercase tracking-wider text-white/50">
              Navigation
            </p>
          )}
          <nav className="space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={isCompact ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center rounded-md transition-all ${
                      isCompact
                        ? 'justify-center p-1.5'
                        : 'gap-2.5 px-2.5 py-1.5'
                    } ${
                      isActive
                        ? 'bg-white/10 text-white border border-white/15 shadow-sm'
                        : 'text-white/75 hover:bg-white/5 hover:text-white border border-transparent'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div
                        className={`w-7 h-7 rounded-sm flex items-center justify-center shrink-0 transition-all ${
                          isActive
                            ? 'bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white shadow-[0_4px_12px_-4px_rgba(255,47,117,0.65)]'
                            : 'bg-white/10 text-white/70 group-hover:bg-white/15 group-hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      {!isCompact && (
                        <span className="text-xs font-semibold leading-tight truncate">
                          {item.label}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    );
  };

  const handleSignOut = () => {
    setAccountMenuOpen(false);
    setMobileOpen(false);
    logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const userInitial = (adminUser?.name || 'A')[0].toUpperCase();

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Desktop LHS Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[85vw] h-full z-50">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* RHS Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Utility Header (Desktop + Mobile) */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-border px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md bg-surface border border-border text-ink hover:border-brand transition-colors"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Link to="/admin" className="lg:hidden shrink-0">
              <BrandLogo compact />
            </Link>
            <div className="hidden lg:flex items-center gap-2">
              <span className="text-xs font-semibold text-muted">Admin Studio</span>
              {adminUser?.role === 'super_admin' && (
                <span className="px-2 py-0.5 rounded-full bg-[#001A4D] text-white text-[10px] font-bold uppercase tracking-wider">
                  Super Admin
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminUser?.role === 'super_admin' && (
              <Link
                to="/super-admin"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#001A4D] text-white text-xs font-semibold hover:opacity-90 transition-opacity"
                title="Open Super Admin Console"
              >
                <Shield className="w-3.5 h-3.5 text-[#FF6B9D]" />
                <span className="hidden sm:inline">Super Admin Console</span>
              </Link>
            )}

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
              title="View Public Site"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden md:inline">View Public Site</span>
            </Link>

            {adminUser && (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-brand-wash border border-brand-border text-xs font-semibold text-brand-dark hover:border-brand transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-[11px] font-bold flex items-center justify-center">
                    {userInitial}
                  </span>
                  <span className="hidden sm:inline max-w-[120px] truncate">{adminUser.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-75" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-border shadow-[0_14px_34px_-10px_rgba(0,26,77,0.18)] py-1.5 z-50">
                    <div className="px-3.5 py-2 border-b border-border">
                      <p className="text-xs font-bold text-ink truncate">{adminUser.name}</p>
                      <p className="text-[11px] text-caption truncate">
                        {adminUser.role === 'super_admin' ? 'Super Admin' : 'Admin'} &middot;{' '}
                        {adminUser.email}
                      </p>
                    </div>
                    {adminUser.role === 'super_admin' && (
                      <Link
                        to="/admin/admins"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface transition-colors"
                      >
                        <Users className="w-3.5 h-3.5 text-brand" />
                        Manage Admins
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-xs font-semibold text-[#D91B5C] hover:bg-[#FFF0F5] transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

