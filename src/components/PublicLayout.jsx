import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LayoutDashboard, User, LogIn, Menu, X, Calendar, ChevronRight } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { FooterVectors, PageEndingVectors } from './HeroVectors';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

export default function PublicLayout({ children }) {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [featuredEvent, setFeaturedEvent] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
          'radial-gradient(ellipse 75% 42% at 12% 0%, rgba(0, 26, 77, 0.03) 0%, transparent 60%), radial-gradient(ellipse 65% 40% at 88% 4%, rgba(0, 26, 77, 0.025) 0%, transparent 55%), radial-gradient(ellipse 60% 38% at 15% 48%, rgba(255, 47, 117, 0.035) 0%, transparent 60%), radial-gradient(ellipse 65% 40% at 85% 62%, rgba(253, 64, 64, 0.03) 0%, transparent 60%), radial-gradient(ellipse 65% 40% at 80% 82%, rgba(0, 26, 77, 0.035) 0%, transparent 60%), linear-gradient(180deg, #F8FAFE 0%, #FFFFFF 45%, #F7F8FC 100%)',
      }}
    >
      {/* Mid/lower subtle ambient background glares */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className="absolute top-[42%] -left-24 w-[460px] h-[380px] rounded-full bg-[#FF2F75]/[0.04] blur-3xl" />
        <div className="absolute top-[56%] -right-24 w-[480px] h-[400px] rounded-full bg-gradient-to-br from-[#FD4040]/[0.035] to-[#FF5A00]/[0.03] blur-3xl" />
      </div>
      {/* Subtle faded architectural dot grid behind top viewport */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[540px] opacity-35"
        style={{
          backgroundImage: 'radial-gradient(rgba(0, 26, 77, 0.12) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)',
        }}
      />
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-border/80 shadow-[0_1px_0_rgba(0,26,77,0.04)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-5 lg:px-6">
          <div className="h-14 sm:h-16 flex items-center justify-between gap-3 lg:gap-4">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="shrink-0">
              <BrandLogo />
            </Link>

            {/* Desktop Nav (lg+) */}
            <nav className="hidden lg:flex items-center gap-1 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((cat) => (
                <NavLink
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${isActive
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
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FFF0F5] to-[#FFF5F5] border border-[#FF2F75]/30 text-ink text-[13px] font-bold whitespace-nowrap hover:border-brand/60 transition-colors ml-1"
                >
                  {featuredEvent.customTitle || featuredEvent.name}
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {user ? (
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-md bg-brand-wash text-brand-dark border border-brand-border text-xs font-semibold hover:bg-[#FF2F75] hover:bg-gradient-to-r hover:from-[#FF2F75] hover:to-[#FD4040] hover:text-white hover:border-transparent transition-all"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{user.name}</span>
                </Link>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-md bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-semibold shadow-[0_6px_16px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 transition-opacity"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="hidden sm:inline-flex items-center px-3 py-1.5 sm:py-2 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-[#001A4D] hover:bg-[#EDF2FA] transition-colors"
                aria-label="Admin Dashboard"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </Link>

              {/* Mobile & Tablet Menu Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface border border-border text-ink hover:border-[#001A4D] hover:bg-[#EDF2FA] transition-colors"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile & Tablet scrollable quick category + event pill bar */}
          <div className="lg:hidden border-t border-border/60 py-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <NavLink
              to="/"
              end
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `snap-start px-3 py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap border transition-colors ${isActive
                  ? 'bg-[#001A4D] border-[#001A4D] text-white shadow-sm'
                  : 'bg-white border-border/80 text-ink hover:border-brand/50 hover:text-brand'
                }`
              }
            >
              Home
            </NavLink>
            {categories.map((cat) => (
              <NavLink
                key={cat._id}
                to={`/category/${cat.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `snap-start px-3 py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap border transition-colors ${isActive
                    ? 'bg-[#001A4D] border-[#001A4D] text-white shadow-sm'
                    : 'bg-white border-border/80 text-ink hover:border-brand/50 hover:text-brand'
                  }`
                }
              >
                {cat.name}
              </NavLink>
            ))}
            <NavLink
              to="/events"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `snap-start inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap border transition-colors ${isActive
                  ? 'bg-[#001A4D] border-[#001A4D] text-white shadow-sm'
                  : 'bg-white border-border/80 text-ink hover:border-brand/50 hover:text-brand'
                }`
              }
            >
              <Calendar className="w-3 h-3 text-brand" />
              Events
            </NavLink>
            {featuredEvent && (
              <Link
                to={`/event/${featuredEvent.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="snap-start px-3 py-1.5 rounded-full bg-gradient-to-r from-[#FFF0F5] to-[#FFF5F5] border border-[#FF2F75]/35 text-ink text-[12.5px] sm:text-[13px] font-bold whitespace-nowrap hover:border-brand/60 transition-colors"
              >
                {featuredEvent.customTitle || featuredEvent.name}
              </Link>
            )}
          </div>
        </div>

        {/* Expandable Mobile & Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border/80 bg-white/[0.98] backdrop-blur-md shadow-lg">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-5 py-4 space-y-4">
              {categories.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-caption">
                    Browse Categories
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {categories.map((cat) => (
                      <NavLink
                        key={cat._id}
                        to={`/category/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-[13px] font-semibold transition-colors ${isActive
                            ? 'bg-[#001A4D] border-[#001A4D] text-white'
                            : 'bg-surface/80 border-border/80 text-ink hover:border-brand/50 hover:text-brand'
                          }`
                        }
                      >
                        <span className="truncate">{cat.name}</span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </NavLink>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-border/70">
                <Link
                  to="/events"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-[13px] font-semibold text-ink hover:border-brand/50 hover:text-brand transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-brand" />
                    All Upcoming &amp; Ongoing Events
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-60 shrink-0" />
                </Link>

                {featuredEvent && (
                  <Link
                    to={`/event/${featuredEvent.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF0F5] to-[#FFF5F5] border border-[#FF2F75]/30 text-[13px] font-bold text-ink hover:border-brand/60 transition-colors"
                  >
                    <span className="truncate">
                      Featured: {featuredEvent.customTitle || featuredEvent.name}
                    </span>
                    <ChevronRight className="w-4 h-4 text-brand shrink-0" />
                  </Link>
                )}
              </div>

              {!user && (
                <div className="sm:hidden grid grid-cols-2 gap-2 pt-1 border-t border-border/70">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-semibold"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center py-2.5 rounded-xl bg-brand-wash border border-brand-border text-brand-dark text-xs font-semibold"
                  >
                    Create Account
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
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

