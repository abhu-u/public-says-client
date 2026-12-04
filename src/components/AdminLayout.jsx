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
} from 'lucide-react';
import BrandLogo from './BrandLogo';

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
];

export default function AdminLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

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
          {NAV_ITEMS.map((item) => {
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

      <div className="p-4 border-t border-border">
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

