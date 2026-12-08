import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LayoutDashboard, User, LogIn } from 'lucide-react';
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
    <div
      className="min-h-screen flex flex-col bg-[#F7F6FD]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 85% 48% at 12% 0%, rgba(108, 99, 245, 0.10) 0%, transparent 60%), radial-gradient(ellipse 70% 42% at 90% 3%, rgba(242, 140, 40, 0.075) 0%, transparent 55%), radial-gradient(ellipse 65% 40% at 80% 72%, rgba(108, 99, 245, 0.05) 0%, transparent 60%), linear-gradient(180deg, #F5F4FE 0%, #FAF9FE 42%, #F6F7FC 100%)',
      }}
    >
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-border/80 shadow-[0_1px_0_rgba(15,13,30,0.03)]">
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
                    `px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${isActive
                      ? 'bg-brand text-white'
                      : 'text-ink hover:text-brand hover:bg-surface'
                    }`
                  }
                >
                  {cat.name}
                </NavLink>
              ))}
              {featuredEvent && (
                <Link
                  to={`/event/${featuredEvent.slug}`}
                  className="px-4 py-2 rounded-full bg-accent/15 text-ink text-xs font-bold whitespace-nowrap hover:bg-accent/25 transition-colors ml-1"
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
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-brand text-white text-xs font-semibold hover:bg-brand-dark transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
              )}

              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white/75 backdrop-blur-sm border-t border-border/80 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandLogo compact />
            <p className="text-xs text-caption mt-2">
              Independent stories paired with live community polls.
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
            <Link to="/admin" className="text-brand font-semibold hover:underline">
              Admin Panel
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

