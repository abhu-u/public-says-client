import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { User, LogIn } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

export default function PublicLayout({ children }) {
  const { user, openAuthModal } = useAuth();
  const [categories, setCategories] = useState([]);
  const [featuredEvent, setFeaturedEvent] = useState(null);

  useEffect(() => {
    api.categories
      .list({ activeOnly: 'true' })
      .then((data) => setCategories(Array.isArray(data) ? data : data.items || []))
      .catch(() => { });

    Promise.all([
      api.siteConfig.getHomepage().catch(() => null),
      api.events.list({ hasPolls: 'true', page: 1, limit: 1 }).catch(() => null),
    ]).then(([cfg, evRes]) => {
      if (cfg?.highlightedEvent) {
        setFeaturedEvent(cfg.highlightedEvent);
        return;
      }
      const items = evRes?.items || evRes || [];
      if (Array.isArray(items) && items.length > 0) setFeaturedEvent(items[0]);
    });
  }, []);

  return (
    <div className="relative min-h-screen bg-[#FFFDFB] flex flex-col overflow-x-clip">
      {/* Ambient LHS & RHS Brand Backdrop (Orbs + Pattern) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-brand-pattern-dots opacity-75" />
        {/* LHS gradients */}
        <div className="absolute -left-28 top-16 w-96 h-96 rounded-full bg-[#FF5A00]/15 blur-3xl" />
        <div className="absolute -left-24 top-[48%] w-80 h-80 rounded-full bg-[#FD4040]/12 blur-3xl" />
        <div className="absolute -left-20 bottom-10 w-80 h-80 rounded-full bg-[#001A4D]/12 blur-3xl" />
        {/* RHS gradients */}
        <div className="absolute -right-28 top-24 w-96 h-96 rounded-full bg-[#FF2F75]/15 blur-3xl" />
        <div className="absolute -right-24 top-[55%] w-80 h-80 rounded-full bg-[#FF5A00]/12 blur-3xl" />
        <div className="absolute -right-20 bottom-12 w-80 h-80 rounded-full bg-[#001A4D]/12 blur-3xl" />
        {/* Subtle vertical accent rails on wide screens */}
        <div className="hidden 2xl:block absolute left-4 top-32 w-1.5 h-48 rounded-full bg-brand-gradient opacity-55" />
        <div className="hidden 2xl:block absolute right-4 top-48 w-1.5 h-48 rounded-full bg-brand-gradient opacity-55" />
      </div>

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-border/90 shadow-sm">
        <div className="h-1 w-full bg-brand-gradient" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-4">
            <Link to="/" className="shrink-0">
              <BrandLogo />
            </Link>

            <nav className="hidden md:flex items-center gap-1 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((cat) => (
                <NavLink
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={({ isActive }) =>
                    `px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${isActive
                      ? 'bg-brand-gradient text-white shadow-sm'
                      : 'text-ink hover:text-brand hover:bg-brand-wash/60'
                    }`
                  }
                >
                  {cat.name}
                </NavLink>
              ))}
              {featuredEvent && (
                <Link
                  to={`/event/${featuredEvent.slug}`}
                  className="px-4 py-2 rounded-full bg-brand-wash text-brand-dark border border-brand-border text-xs font-bold whitespace-nowrap hover:bg-brand-gradient hover:text-white transition-all ml-1 shadow-sm"
                >
                  {featuredEvent.customTitle || featuredEvent.name}
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              {user ? (
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{user.name}</span>
                </Link>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-brand-gradient text-white text-xs font-semibold hover:opacity-95 transition-opacity shadow-sm"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    className="hidden sm:inline-flex items-center px-3 py-2 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile category strip */}
          {categories.length > 0 && (
            <div className="md:hidden pb-3 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${isActive ? 'bg-brand text-white' : 'bg-surface text-muted'
                  }`
                }
              >
                Home
              </NavLink>
              {categories.map((cat) => (
                <NavLink
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${isActive ? 'bg-brand text-white' : 'bg-surface text-muted'
                    }`
                  }
                >
                  {cat.name}
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="relative z-10 bg-gradient-to-r from-[#FFF8F4] via-white to-[#FFF0F5] border-t border-brand-border/70 text-ink mt-12 overflow-hidden">
        <div className="h-1 w-full bg-brand-gradient" />
        <div className="pointer-events-none absolute inset-0 bg-brand-pattern-dots opacity-40" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandLogo compact />
            <p className="text-xs text-caption mt-2">
              Your Voice. Your Opinion. Your Platform.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted">
            <Link to="/" className="hover:text-brand transition-colors">
              Home
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="hover:text-brand transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

