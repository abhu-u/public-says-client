import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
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
  Users,
  TrendingUp,
  Lock,
  LogOut,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from './AuthContext';
import { api } from '../api/client';

const NAV_ITEMS = [
  {
    to: '/admin',
    label: 'Dashboard',
    sub: 'Overview',
    icon: LayoutDashboard,
    end: true,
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
    to: '/admin/sponsorships',
    label: 'Sponsorships',
    sub: 'Manage',
    icon: Megaphone,
  },
  {
    to: '/admin/analytics',
    label: 'Analytics',
    sub: 'Insights',
    icon: TrendingUp,
  },
  {
    to: '/super-admin',
    label: 'Super Admin',
    sub: 'Create Admins',
    icon: Users,
    superAdminOnly: true,
  },
];

export default function AdminLayout({ children }) {
  const { user, authLoading, handleAuthSuccess, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const isSuperAdmin = Boolean(
    user && user.isActive !== false && (user.isSuperAdmin === true || user.role === 'super_admin')
  );
  const isAdmin = Boolean(
    user &&
      user.isActive !== false &&
      (isSuperAdmin || ['admin', 'editor', 'moderator'].includes(user.role))
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6">
        <p className="text-sm text-caption">Verifying admin session…</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-border rounded-2xl shadow-md overflow-hidden">
          <div className="h-1.5 w-full bg-brand-gradient" />
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <BrandLogo compact />
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold">
                <Lock className="w-3 h-3" /> Admin Only
              </span>
            </div>

            {user ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-coral/10 border border-coral/30 space-y-1">
                  <p className="font-display font-bold text-base text-ink">Access Restricted</p>
                  <p className="text-xs text-muted">
                    Signed in as <strong>{user.email || user.phone || user.name}</strong> ({user.role || 'user'}). An admin account is required to open Admin Studio.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={logout}
                    className="flex-1 px-4 py-2.5 rounded-md bg-brand-gradient text-white text-xs font-semibold hover:opacity-95"
                  >
                    Sign Out
                  </button>
                  <Link
                    to="/"
                    className="flex-1 text-center px-4 py-2.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand"
                  >
                    Public Site
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setLoginError('');
                  setLoggingIn(true);
                  try {
                    const res = await api.auth.login({
                      email: loginEmail.trim(),
                      password: loginPassword,
                    });
                    handleAuthSuccess(res.token, res.user);
                  } catch (err) {
                    setLoginError(err.message || 'Sign in failed');
                  } finally {
                    setLoggingIn(false);
                  }
                }}
                className="space-y-3.5"
              >
                <div>
                  <h1 className="font-display font-bold text-xl text-ink">Admin Sign In</h1>
                  <p className="text-xs text-caption mt-0.5">
                    Sign in with your admin credentials to continue.
                  </p>
                </div>
                {loginError && (
                  <p className="text-xs text-coral bg-coral/10 border border-coral/30 rounded-md px-3 py-2">
                    {loginError}
                  </p>
                )}
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Admin email"
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={loggingIn}
                    className="flex-1 px-4 py-2.5 rounded-md bg-brand-gradient text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50"
                  >
                    {loggingIn ? 'Signing in…' : 'Sign In'}
                  </button>
                  <Link
                    to="/"
                    className="px-4 py-2.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand"
                  >
                    Back
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.superAdminOnly || isSuperAdmin);

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-border">
      <div className="px-6 py-6 border-b border-border flex items-center justify-between">
        <Link to="/admin" onClick={() => setMobileOpen(false)}>
          <BrandLogo showSub />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-sm text-caption hover:text-ink"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-5 flex-1">
        <p className="px-3 mb-3 text-xs font-semibold uppercase tracking-wider text-caption">
          Admin Dashboard
        </p>
        <nav className="space-y-1.5">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 px-3.5 py-3 rounded-md transition-colors ${
                    isActive
                      ? 'bg-brand-wash text-brand-dark'
                      : 'text-muted hover:bg-surface hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`w-9 h-9 rounded-sm flex items-center justify-center transition-colors ${
                        isActive
                          ? 'bg-brand text-white'
                          : 'bg-surface text-caption group-hover:text-brand'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold leading-tight">{item.label}</span>
                      <span className="text-xs text-caption">{item.sub}</span>
                    </div>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-border space-y-2">
        <div className="px-3 py-2 rounded-md bg-surface border border-border flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink truncate">{user?.name || 'Admin'}</p>
            <p className="text-[10px] text-caption truncate">
              {isSuperAdmin ? 'Super Admin' : user?.role || 'Admin'}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="p-1.5 rounded text-caption hover:text-coral hover:bg-white transition-colors"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-between px-3.5 py-2.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
        >
          <span>View Public Site</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white flex">
      {/* Desktop LHS Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-50">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* RHS Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-border px-4 py-3 flex items-center justify-between">
          <Link to="/admin">
            <BrandLogo compact />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-md bg-surface text-ink hover:bg-brand-wash transition-colors"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

