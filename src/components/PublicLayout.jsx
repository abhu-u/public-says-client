import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LayoutDashboard, User, LogIn } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { FooterVectors, PageBeginningVectors, PageEndingVectors } from './HeroVectors';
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
      className="min-h-screen flex flex-col bg-[#F7F8FC] relative overflow-x-clip"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 85% 48% at 12% 0%, rgba(255, 47, 117, 0.08) 0%, transparent 60%), radial-gradient(ellipse 70% 42% at 90% 3%, rgba(253, 64, 64, 0.065) 0%, transparent 55%), radial-gradient(ellipse 60% 38% at 15% 48%, rgba(255, 47, 117, 0.055) 0%, transparent 60%), radial-gradient(ellipse 65% 40% at 85% 62%, rgba(253, 64, 64, 0.05) 0%, transparent 60%), radial-gradient(ellipse 65% 40% at 80% 82%, rgba(0, 26, 77, 0.04) 0%, transparent 60%), linear-gradient(180deg, #F8FAFE 0%, #FFFFFF 45%, #F7F8FC 100%)',
      }}
    >
      {/* Mid/lower ambient background glares */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className="absolute top-[42%] -left-24 w-[460px] h-[380px] rounded-full bg-[#FF2F75]/[0.06] blur-3xl" />
        <div className="absolute top-[56%] -right-24 w-[480px] h-[400px] rounded-full bg-gradient-to-br from-[#FD4040]/[0.055] to-[#FF5A00]/[0.045] blur-3xl" />
      </div>
      {/* Subtle faded architectural dot grid & beginning waves behind top viewport */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[540px] opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgba(0, 26, 77, 0.14) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)',
        }}
      />
      <PageBeginningVectors />
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-border/80 shadow-[0_1px_0_rgba(0,26,77,0.04)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-5 lg:px-6">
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
                      ? 'bg-[#001A4D] text-white shadow-sm'
                      : 'text-ink hover:text-brand hover:bg-brand-wash/70'
                    }`
                  }
                >
                  {cat.name}
                </NavLink>
              ))}
              {featuredEvent && (
                <Link
                  to={`/event/${featuredEvent.slug}`}
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-[#FFF0F5] to-[#FFF5F5] border border-[#FF2F75]/30 text-ink text-xs font-bold whitespace-nowrap hover:border-brand/60 transition-colors ml-1"
                >
                  {featuredEvent.customTitle || featuredEvent.name}
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              {user ? (
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-brand-wash text-brand-dark border border-brand-border text-xs font-semibold hover:bg-[#FF2F75] hover:bg-gradient-to-r hover:from-[#FF2F75] hover:to-[#FD4040] hover:text-white hover:border-transparent transition-all"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{user.name}</span>
                </Link>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-semibold shadow-[0_6px_16px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 transition-opacity"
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

              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-[#001A4D] hover:bg-[#EDF2FA] transition-colors"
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
                  `px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${isActive ? 'bg-[#001A4D] text-white' : 'bg-surface text-muted'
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
                    `px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${isActive ? 'bg-[#001A4D] text-white' : 'bg-surface text-muted'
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
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-5 lg:px-6 py-7">
        {children}
      </main>

      {/* Subtle closing horizon waves transitioning into the footer */}
      <PageEndingVectors />

      {/* Footer */}
      <footer className="bg-[#001A4D] text-white mt-12 relative overflow-hidden">
        <FooterVectors />
        <div className="relative z-10 h-1 w-full bg-gradient-to-r from-[#FF2F75] via-[#FD4040] to-[#FF5A00]" />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-5 lg:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-5 space-y-3">
              <BrandLogo withTagline darkBg compact />
              <p className="text-xs text-white/75 leading-relaxed max-w-sm">
                Independent stories paired with live community polls, transparent sentiment tracking, and civic conversations.
              </p>
              <p className="text-xs text-white/60">
                Editorial &amp; Partnerships:{' '}
                <a
                  href="mailto:hello@publicsays.com"
                  className="text-white/90 hover:text-[#FF6B9D] transition-colors font-medium"
                >
                  hello@publicsays.com
                </a>
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                Explore
              </h3>
              <ul className="space-y-2 text-xs font-medium text-white/75">
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="hover:text-white transition-colors">
                    Upcoming &amp; Ongoing Events
                  </Link>
                </li>
                {categories.slice(0, 5).map((cat) => (
                  <li key={cat._id}>
                    <Link
                      to={`/category/${cat.slug}`}
                      className="hover:text-white transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                Company
              </h3>
              <ul className="space-y-2 text-xs font-medium text-white/75">
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Editorial Guidelines
                  </Link>
                </li>
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Poll Methodology
                  </Link>
                </li>
                <li>
                  <a
                    href="mailto:hello@publicsays.com"
                    className="hover:text-white transition-colors"
                  >
                    Contact
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                Legal
              </h3>
              <ul className="space-y-2 text-xs font-medium text-white/75">
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Community Standards
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-white/60">
            <p>&copy; {new Date().getFullYear()} Public Says Media. All rights reserved.</p>
            <p className="font-medium tracking-wide text-white/70">Be Heard &bull; Stay Ahead</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

