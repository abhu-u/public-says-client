import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  User,
  LogIn,
  Menu,
  X,
  Calendar,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Sparkles,
  Mail,
  ShieldCheck,
  Award,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { FooterVectors, PageEndingVectors } from './HeroVectors';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

function isHomeCategory(cat) {
  return Boolean(cat?.isSystem || cat?.slug === 'home');
}

const PublicNavContext = createContext(null);

export function usePublicNav() {
  return useContext(PublicNavContext);
}

export function PublicNavProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [featuredEvent, setFeaturedEvent] = useState(null);
  const [sitePages, setSitePages] = useState(null);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const eventsPromiseRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.categories
        .list({ activeOnly: 'true' })
        .then((data) => (Array.isArray(data) ? data : data.items || []))
        .catch(() => []),
      api.siteConfig
        .getHomepage()
        .then((cfg) => cfg?.highlightedEvent || null)
        .catch(() => null),
      api.sitePages
        .list()
        .then((data) => (Array.isArray(data) ? data : []))
        .catch(() => null),
    ]).then(([cats, featEv, pagesList]) => {
      if (!active) return;
      setCategories(cats);
      setFeaturedEvent(featEv);
      if (pagesList) setSitePages(pagesList);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Lazy-load upcoming events on demand when user hovers/opens Events or More dropdown
  const ensureUpcomingEvents = useCallback(() => {
    if (eventsLoaded || eventsPromiseRef.current) return eventsPromiseRef.current;
    setEventsLoading(true);
    const req = api.events
      .list({ upcoming: 'true', sort: 'upcoming', page: 1, limit: 6 })
      .then((evRes) => {
        const items = evRes?.items || evRes || [];
        setUpcomingEvents(Array.isArray(items) ? items : []);
        setEventsLoaded(true);
      })
      .catch(() => {
        setUpcomingEvents([]);
        setEventsLoaded(true);
      })
      .finally(() => {
        setEventsLoading(false);
        eventsPromiseRef.current = null;
      });
    eventsPromiseRef.current = req;
    return req;
  }, [eventsLoaded]);

  const value = useMemo(
    () => ({
      categories,
      featuredEvent,
      sitePages,
      upcomingEvents,
      loaded,
      eventsLoading,
      eventsLoaded,
      ensureUpcomingEvents,
    }),
    [
      categories,
      featuredEvent,
      sitePages,
      upcomingEvents,
      loaded,
      eventsLoading,
      eventsLoaded,
      ensureUpcomingEvents,
    ]
  );

  return <PublicNavContext.Provider value={value}>{children}</PublicNavContext.Provider>;
}

const DESKTOP_NAV_SKELETON_WIDTHS = ['w-14', 'w-20', 'w-16', 'w-24', 'w-20', 'w-16'];
const MOBILE_NAV_SKELETON_WIDTHS = ['w-14', 'w-20', 'w-24', 'w-16', 'w-20'];

export default function PublicLayout({ children }) {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const sharedNav = useContext(PublicNavContext);
  const [localCategories, setLocalCategories] = useState([]);
  const [localFeaturedEvent, setLocalFeaturedEvent] = useState(null);
  const [localUpcomingEvents, setLocalUpcomingEvents] = useState([]);
  const [localLoaded, setLocalLoaded] = useState(false);
  const [localEventsLoading, setLocalEventsLoading] = useState(false);
  const [localEventsLoaded, setLocalEventsLoaded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const categories = sharedNav ? sharedNav.categories : localCategories;
  const featuredEvent = sharedNav ? sharedNav.featuredEvent : localFeaturedEvent;
  const sitePages = sharedNav?.sitePages || null;
  const upcomingEvents = sharedNav ? sharedNav.upcomingEvents : localUpcomingEvents;
  const navLoaded = sharedNav ? sharedNav.loaded : localLoaded;
  const eventsLoading = sharedNav ? sharedNav.eventsLoading : localEventsLoading;

  const visiblePageMap = useMemo(() => {
    if (!Array.isArray(sitePages)) return null;
    return new Map(sitePages.map((p) => [p.slug, p]));
  }, [sitePages]);

  const companyFooterLinks = useMemo(() => {
    const base = [
      { slug: 'about-us', to: '/about', label: 'About Us' },
      { slug: 'editorial-guidelines', to: '/editorial-guidelines', label: 'Editorial Guidelines' },
      { slug: 'poll-methodology', to: '/poll-methodology', label: 'Poll Methodology' },
    ];
    if (!visiblePageMap) return base;
    return base
      .filter((item) => visiblePageMap.has(item.slug))
      .map((item) => ({
        ...item,
        label: visiblePageMap.get(item.slug)?.title || item.label,
      }));
  }, [visiblePageMap]);

  const legalFooterLinks = useMemo(() => {
    const base = [
      { slug: 'privacy-policy', to: '/privacy-policy', label: 'Privacy Policy' },
      { slug: 'terms-of-service', to: '/terms-of-service', label: 'Terms of Service' },
      { slug: 'community-guidelines', to: '/community-guidelines', label: 'Community Guidelines' },
    ];
    if (!visiblePageMap) return base;
    return base
      .filter((item) => visiblePageMap.has(item.slug))
      .map((item) => ({
        ...item,
        label: visiblePageMap.get(item.slug)?.title || item.label,
      }));
  }, [visiblePageMap]);

  // Responsive nav & hover dropdown state
  const navContainerRef = useRef(null);
  const mobilePillBarRef = useRef(null);
  const measureItemRefs = useRef([]);
  const measureMoreRef = useRef(null);
  const eventsHoverTimer = useRef(null);
  const moreHoverTimer = useRef(null);

  const [splitIndex, setSplitIndex] = useState(null); // null = show all until measured
  const [eventsDropdownOpen, setEventsDropdownOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    if (sharedNav) return;
    let active = true;
    Promise.all([
      api.categories
        .list({ activeOnly: 'true' })
        .then((data) => (Array.isArray(data) ? data : data.items || []))
        .catch(() => []),
      api.siteConfig
        .getHomepage()
        .then((cfg) => cfg?.highlightedEvent || null)
        .catch(() => null),
    ]).then(([cats, featEv]) => {
      if (!active) return;
      setLocalCategories(cats);
      setLocalFeaturedEvent(featEv);
      setLocalLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [sharedNav]);

  const triggerLazyUpcomingEvents = useCallback(() => {
    if (sharedNav) {
      sharedNav.ensureUpcomingEvents();
      return;
    }
    if (localEventsLoaded || localEventsLoading) return;
    setLocalEventsLoading(true);
    api.events
      .list({ upcoming: 'true', sort: 'upcoming', page: 1, limit: 6 })
      .then((evRes) => {
        const items = evRes?.items || evRes || [];
        setLocalUpcomingEvents(Array.isArray(items) ? items : []);
        setLocalEventsLoaded(true);
      })
      .catch(() => {
        setLocalUpcomingEvents([]);
        setLocalEventsLoaded(true);
      })
      .finally(() => setLocalEventsLoading(false));
  }, [sharedNav, localEventsLoaded, localEventsLoading]);

  // Keep active mobile pill scrolled into view on navigation / load
  useEffect(() => {
    const strip = mobilePillBarRef.current;
    if (!strip) return;
    const raf = requestAnimationFrame(() => {
      const activePill = strip.querySelector('[aria-current="page"]');
      if (activePill && typeof activePill.scrollIntoView === 'function') {
        activePill.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [location.pathname, categories.length]);

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setEventsDropdownOpen(false);
    setMoreDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Adapt number of upcoming events shown side-by-side in hover dropdown to screen size
  const dropdownEventLimit = useMemo(() => {
    if (viewport.width < 1024) return 2;
    if (viewport.width < 1280) return 3;
    return 4;
  }, [viewport.width]);

  const allNavItems = useMemo(() => {
    const items = categories.map((cat) => ({
      id: `cat-${cat._id}`,
      type: 'category',
      category: cat,
      label: cat.name,
      to: isHomeCategory(cat) ? '/' : `/category/${cat.slug}`,
      end: isHomeCategory(cat),
    }));
    items.push({
      id: 'events-tab',
      type: 'events',
      label: 'Events',
      to: '/events',
    });
    if (featuredEvent) {
      items.push({
        id: 'featured-event',
        type: 'featured-event',
        event: featuredEvent,
        label: featuredEvent.customTitle || featuredEvent.name,
        to: `/event/${featuredEvent.slug}`,
      });
    }
    return items;
  }, [categories, featuredEvent]);

  // Dynamically measure how many items fit in the navbar for the current viewport width
  useLayoutEffect(() => {
    const navEl = navContainerRef.current;
    if (!navEl) return;

    const calculateOverflow = () => {
      const containerWidth = navEl.clientWidth;
      if (!containerWidth || allNavItems.length === 0) {
        setSplitIndex(allNavItems.length);
        return;
      }

      const gap = 4; // gap-1
      const itemWidths = allNavItems.map((_, idx) => {
        const el = measureItemRefs.current[idx];
        return el ? el.getBoundingClientRect().width : 0;
      });
      const moreWidth = measureMoreRef.current
        ? measureMoreRef.current.getBoundingClientRect().width
        : 84;

      const totalWidth = itemWidths.reduce(
        (sum, w, idx) => sum + w + (idx > 0 ? gap : 0),
        0
      );

      if (totalWidth <= containerWidth - 2) {
        setSplitIndex(allNavItems.length);
        return;
      }

      const availableForVisible = containerWidth - moreWidth - gap - 4;
      let used = 0;
      let fitCount = 0;
      for (let i = 0; i < itemWidths.length; i++) {
        const nextWidth = itemWidths[i] + (i > 0 ? gap : 0);
        if (used + nextWidth <= availableForVisible) {
          used += nextWidth;
          fitCount++;
        } else {
          break;
        }
      }
      setSplitIndex(fitCount);
    };

    calculateOverflow();

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(calculateOverflow);
      ro.observe(navEl);
    }
    window.addEventListener('resize', calculateOverflow);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', calculateOverflow);
    };
  }, [allNavItems]);

  const effectiveSplit = splitIndex === null ? allNavItems.length : splitIndex;
  const visibleNavItems = allNavItems.slice(0, effectiveSplit);
  const overflowNavItems = allNavItems.slice(effectiveSplit);

  const openEventsHover = () => {
    clearTimeout(eventsHoverTimer.current);
    clearTimeout(moreHoverTimer.current);
    setMoreDropdownOpen(false);
    setEventsDropdownOpen(true);
    triggerLazyUpcomingEvents();
  };
  const closeEventsHover = () => {
    clearTimeout(eventsHoverTimer.current);
    eventsHoverTimer.current = setTimeout(() => setEventsDropdownOpen(false), 140);
  };

  const openMoreHover = () => {
    clearTimeout(moreHoverTimer.current);
    clearTimeout(eventsHoverTimer.current);
    setEventsDropdownOpen(false);
    setMoreDropdownOpen(true);
    if (overflowEventsTab) {
      triggerLazyUpcomingEvents();
    }
  };
  const closeMoreHover = () => {
    clearTimeout(moreHoverTimer.current);
    moreHoverTimer.current = setTimeout(() => setMoreDropdownOpen(false), 140);
  };

  const visibleUpcomingEvents = upcomingEvents.slice(0, dropdownEventLimit);
  const overflowCategories = overflowNavItems.filter((item) => item.type === 'category');
  const overflowEventsTab = overflowNavItems.find((item) => item.type === 'events');
  const overflowFeaturedEvent = overflowNavItems.find((item) => item.type === 'featured-event');

  const renderEventsDropdownBody = (compact = false) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-brand ring-[3px] ring-brand/15 shrink-0" />
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
            Upcoming Events
          </span>
        </div>
        {visibleUpcomingEvents.length > 0 && (
          <Link
            to="/events"
            onClick={() => {
              setEventsDropdownOpen(false);
              setMoreDropdownOpen(false);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark transition-colors shrink-0"
          >
            <span>See more events</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {eventsLoading && visibleUpcomingEvents.length === 0 ? (
        <div
          className={`grid gap-2.5 animate-pulse ${
            compact
              ? 'grid-cols-1 sm:grid-cols-2'
              : dropdownEventLimit <= 2
              ? 'grid-cols-2'
              : dropdownEventLimit === 3
              ? 'grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}
        >
          {Array.from({ length: compact ? 2 : dropdownEventLimit }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface/70 border border-border/80"
            >
              <div className="w-10 h-11 rounded-[4px] bg-[#E4E8F2]/80 shrink-0" />
              <div className="min-w-0 flex-1 space-y-1.5 py-0.5">
                <div className="h-2.5 w-14 rounded bg-[#E4E8F2]/70" />
                <div className="h-3.5 w-full rounded bg-[#E4E8F2]/85" />
                <div className="h-3 w-3/4 rounded bg-[#E4E8F2]/70" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleUpcomingEvents.length === 0 ? (
        <div className="px-3 py-4 text-center space-y-1">
          <p className="text-xs font-medium text-muted">No upcoming events scheduled yet.</p>
          <p className="text-[11px] text-caption">
            Explore past &amp; ongoing events on the Events page.
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-2.5 ${
            compact
              ? 'grid-cols-1 sm:grid-cols-2'
              : visibleUpcomingEvents.length === 1
              ? 'grid-cols-1'
              : visibleUpcomingEvents.length === 2
              ? 'grid-cols-2'
              : visibleUpcomingEvents.length === 3
              ? 'grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}
        >
          {visibleUpcomingEvents.map((ev) => {
            const isOngoing = new Date(ev.eventDate) <= new Date();
            const pollCount = ev.polls?.length || 0;
            return (
              <Link
                key={ev._id}
                to={`/event/${ev.slug}`}
                onClick={() => {
                  setEventsDropdownOpen(false);
                  setMoreDropdownOpen(false);
                }}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface/70 border border-border/80 hover:bg-brand-wash/45 hover:border-brand/45 transition-colors group min-w-0"
              >
                <div className="shrink-0 w-10 text-center rounded-[4px] overflow-hidden bg-white border border-brand-border/80">
                  <p className="bg-[#001A4D] text-[8px] font-bold uppercase tracking-wider text-white py-0.5 leading-none">
                    {new Date(ev.eventDate).toLocaleDateString(undefined, { month: 'short' })}
                  </p>
                  <p className="text-sm font-display font-bold text-ink leading-none py-1">
                    {new Date(ev.eventDate).getDate()}
                  </p>
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isOngoing && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[9px] font-bold">
                        <span className="w-1 h-1 rounded-full bg-brand" />
                        Live
                      </span>
                    )}
                    {pollCount > 0 && (
                      <span className="text-[10px] font-semibold text-brand-dark">
                        {pollCount} poll{pollCount === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <p className="font-display text-[13px] font-semibold text-ink group-hover:text-brand transition-colors line-clamp-2 leading-snug">
                    {ev.customTitle || ev.name}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );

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
      <header className="sticky top-0 z-30 bg-white border-b border-border shadow-[0_1px_0_rgba(0,26,77,0.04)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-5 lg:px-6 relative">
          {/* Hidden measurement strip for exact responsive overflow calculation */}
          <div
            aria-hidden="true"
            className="hidden md:flex items-center gap-1 whitespace-nowrap pointer-events-none opacity-0 fixed -top-[9999px] left-0 -z-50"
          >
            {allNavItems.map((item, idx) => (
              <span
                key={item.id}
                ref={(el) => {
                  measureItemRefs.current[idx] = el;
                }}
                className={
                  item.type === 'featured-event'
                    ? 'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-[13px] font-bold whitespace-nowrap ml-1'
                    : item.type === 'events'
                    ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap'
                    : 'px-3 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap'
                }
              >
                {item.type === 'events' && <Calendar className="w-3.5 h-3.5" />}
                {item.label}
                {item.type === 'events' && <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            ))}
            <span
              ref={measureMoreRef}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap"
            >
              More
              <ChevronDown className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="h-16 sm:h-[76px] lg:h-20 flex items-center justify-between gap-3 lg:gap-4">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="shrink-0">
              <BrandLogo withTagline size="navbar" />
            </Link>

            {/* Tablet & Desktop Responsive Nav (md+) with lazy skeleton loading & dynamic More/Events hover */}
            <nav
              ref={navContainerRef}
              className="hidden md:flex items-center gap-1 flex-1 min-w-0 justify-center"
            >
              {!navLoaded ? (
                <div className="flex items-center gap-1.5 animate-pulse" aria-label="Loading navigation">
                  {DESKTOP_NAV_SKELETON_WIDTHS.map((wClass, idx) => (
                    <span
                      key={idx}
                      className={`h-8 ${wClass} rounded-full bg-[#E4E8F2]/80 shrink-0`}
                    />
                  ))}
                </div>
              ) : (
                <>
                  {visibleNavItems.map((item) => {
                if (item.type === 'category') {
                  return (
                    <NavLink
                      key={item.id}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `px-3 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors shrink-0 ${
                          isActive
                            ? 'text-brand bg-brand-wash/70'
                            : 'text-ink hover:text-brand hover:bg-brand-wash/70'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  );
                }

                if (item.type === 'events') {
                  const isEventsActive =
                    location.pathname === '/events' || location.pathname.startsWith('/event/');
                  return (
                    <div
                      key={item.id}
                      className="shrink-0"
                      onMouseEnter={openEventsHover}
                      onMouseLeave={closeEventsHover}
                    >
                      <NavLink
                        to="/events"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          isEventsActive || eventsDropdownOpen
                            ? 'text-brand bg-brand-wash/70'
                            : 'text-ink hover:text-brand hover:bg-brand-wash/70'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Events</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            eventsDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </NavLink>
                    </div>
                  );
                }

                if (item.type === 'featured-event') {
                  return (
                    <Link
                      key={item.id}
                      to={item.to}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FFF0F5] to-[#FFF5F5] border border-[#FF2F75]/30 text-ink text-[13px] font-bold whitespace-nowrap hover:border-brand/60 transition-colors ml-1 shrink-0"
                    >
                      {item.label}
                    </Link>
                  );
                }

                return null;
              })}

              {/* Dynamic More Button when nav items overflow */}
              {overflowNavItems.length > 0 && (
                <div
                  className="relative shrink-0"
                  onMouseEnter={openMoreHover}
                  onMouseLeave={closeMoreHover}
                >
                  <button
                    type="button"
                    onClick={() => setMoreDropdownOpen((v) => !v)}
                    aria-expanded={moreDropdownOpen}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${
                      moreDropdownOpen
                        ? 'bg-[#001A4D] text-white shadow-sm'
                        : 'text-ink hover:text-brand hover:bg-brand-wash/70'
                    }`}
                  >
                    <span>More</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        moreDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {moreDropdownOpen && (
                    <div
                      onMouseEnter={openMoreHover}
                      onMouseLeave={closeMoreHover}
                      className={`absolute right-0 top-full pt-1.5 z-50 ${
                        overflowEventsTab
                          ? 'w-[min(560px,calc(100vw-2rem))]'
                          : 'w-72'
                      }`}
                    >
                      <div className="bg-white border border-border rounded-2xl p-3.5 shadow-[0_16px_40px_-12px_rgba(0,26,77,0.18)] space-y-3">
                        {overflowCategories.length > 0 && (
                          <div className="space-y-1">
                            <p className="px-2 pb-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-caption">
                              More Sections
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                              {overflowCategories.map((item) => (
                                <NavLink
                                  key={item.id}
                                  to={item.to}
                                  end={item.end}
                                  onClick={() => setMoreDropdownOpen(false)}
                                  className={({ isActive }) =>
                                    `flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
                                      isActive
                                        ? 'bg-brand-wash/60 text-brand'
                                        : 'text-ink hover:bg-brand-wash/60 hover:text-brand'
                                    }`
                                  }
                                >
                                  <span className="truncate">{item.label}</span>
                                  <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                                </NavLink>
                              ))}
                            </div>
                          </div>
                        )}

                        {overflowFeaturedEvent && (
                          <div className={overflowCategories.length > 0 ? 'pt-2.5 border-t border-border' : ''}>
                            <p className="px-2 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-brand">
                              Highlighted Event
                            </p>
                            <Link
                              to={overflowFeaturedEvent.to}
                              onClick={() => setMoreDropdownOpen(false)}
                              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF0F5] to-[#FFF5F5] border border-[#FF2F75]/30 text-[13px] font-bold text-ink hover:border-brand/60 transition-colors"
                            >
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <Sparkles className="w-3.5 h-3.5 text-brand shrink-0" />
                                <span className="truncate">{overflowFeaturedEvent.label}</span>
                              </span>
                              <ChevronRight className="w-4 h-4 text-brand shrink-0" />
                            </Link>
                          </div>
                        )}

                        {overflowEventsTab && (
                          <div
                            className={
                              overflowCategories.length > 0 || overflowFeaturedEvent
                                ? 'pt-2.5 border-t border-border'
                                : ''
                            }
                          >
                            {renderEventsDropdownBody(true)}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
                </>
              )}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {authLoading ? (
                <span
                  className="inline-block h-8 sm:h-9 w-20 sm:w-24 rounded-md bg-[#E4E8F2]/80 animate-pulse"
                  aria-label="Loading account"
                />
              ) : user ? (
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-md bg-brand-wash text-brand-dark border border-brand-border text-xs font-semibold hover:bg-[#FF2F75] hover:bg-gradient-to-r hover:from-[#FF2F75] hover:to-[#FD4040] hover:text-white hover:border-transparent transition-all"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{user.username || user.name}</span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-md bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-semibold shadow-[0_6px_16px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 transition-opacity"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </Link>
              )}

              {/* Mobile Menu Toggle (< md) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface border border-border text-ink hover:border-[#001A4D] hover:bg-[#EDF2FA] transition-colors"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Wide Side-by-Side Events Hover Panel */}
          {eventsDropdownOpen && (() => {
            const panelCount =
              eventsLoading && visibleUpcomingEvents.length === 0
                ? dropdownEventLimit
                : visibleUpcomingEvents.length;
            return (
            <div
              onMouseEnter={openEventsHover}
              onMouseLeave={closeEventsHover}
              className={`hidden md:block absolute left-1/2 -translate-x-1/2 top-full pt-1.5 z-50 ${
                panelCount <= 1
                  ? 'w-[min(420px,calc(100vw-2rem))]'
                  : panelCount === 2
                  ? 'w-[min(600px,calc(100vw-2rem))]'
                  : panelCount === 3
                  ? 'w-[min(800px,calc(100vw-2rem))]'
                  : 'w-[min(980px,calc(100vw-2rem))]'
              }`}
            >
              <div className="bg-white border border-border rounded-2xl p-4 shadow-[0_18px_44px_-12px_rgba(0,26,77,0.18)]">
                {renderEventsDropdownBody(false)}
              </div>
            </div>
            );
          })()}

          {/* Mobile scrollable quick category + event pill bar (< md) */}
          <div
            ref={mobilePillBarRef}
            className="md:hidden border-t border-border/60 py-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {!navLoaded ? (
              <div className="flex items-center gap-1.5 sm:gap-2 animate-pulse" aria-label="Loading categories">
                {MOBILE_NAV_SKELETON_WIDTHS.map((wClass, idx) => (
                  <span
                    key={idx}
                    className={`h-[30px] ${wClass} rounded-full bg-[#E4E8F2]/80 shrink-0`}
                  />
                ))}
              </div>
            ) : (
              <>
                {categories.map((cat) => {
              const isHome = isHomeCategory(cat);
              return (
                <NavLink
                  key={cat._id}
                  to={isHome ? '/' : `/category/${cat.slug}`}
                  end={isHome}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `snap-start px-3 py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap border transition-colors ${
                      isActive
                        ? 'bg-white border-brand/50 text-brand'
                        : 'bg-white border-border/80 text-ink hover:border-brand/50 hover:text-brand'
                    }`
                  }
                >
                  {cat.name}
                </NavLink>
              );
            })}
            <NavLink
              to="/events"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `snap-start inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap border transition-colors ${
                  isActive
                    ? 'bg-white border-brand/50 text-brand'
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
              </>
            )}
          </div>
        </div>

        {/* Concise Mobile Utility Drawer (< md): Account, Events Spotlight & Info (avoids duplicating nav pills) */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-white shadow-lg">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-5 py-4 space-y-4">
              {authLoading ? (
                <div
                  className="h-12 rounded-xl bg-[#E4E8F2]/80 animate-pulse"
                  aria-label="Loading account"
                />
              ) : user ? (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface border border-border/80">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink truncate">
                      {user.username || user.name}
                    </p>
                    <p className="text-[11px] text-caption truncate">
                      {user.email || user.phone || 'Signed in voter'}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold shrink-0"
                  >
                    <Award className="w-3.5 h-3.5" />
                    My Profile
                  </Link>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-semibold"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In / Join Public Says
                </Link>
              )}

              <div className="space-y-2">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-caption">
                  Highlights &amp; Utilities
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Link
                    to="/events"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-[13px] font-semibold text-ink hover:border-brand/50 hover:text-brand transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-brand" />
                      Upcoming &amp; Live Events
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-60 shrink-0" />
                  </Link>

                  {featuredEvent && (
                    <Link
                      to={`/event/${featuredEvent.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF0F5] to-[#FFF5F5] border border-[#FF2F75]/30 text-[13px] font-bold text-ink hover:border-brand/60 transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Sparkles className="w-3.5 h-3.5 text-brand shrink-0" />
                        <span className="truncate">{featuredEvent.customTitle || featuredEvent.name}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-brand shrink-0" />
                    </Link>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 text-ink hover:text-brand transition-colors font-semibold"
                  >
                    <Mail className="w-3.5 h-3.5 text-brand" />
                    Contact Us
                  </Link>
                  <a
                    href="mailto:hello@publicsays.com"
                    className="inline-flex items-center gap-1 hover:text-brand transition-colors font-medium text-caption"
                  >
                    hello@publicsays.com
                  </a>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-caption">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand" />
                  Transparent Civic Polls
                </span>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-5 lg:px-6 pt-3 pb-7 sm:pt-3.5 sm:pb-8">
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
            <div className="md:col-span-6 space-y-3">
              <BrandLogo withTagline darkBg size="footer" />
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
                Company
              </h3>
              <ul className="space-y-2 text-xs font-medium text-white/75">
                {companyFooterLinks.map((item) => (
                  <li key={item.slug}>
                    <Link to={item.to} className="hover:text-white transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/contact" className="hover:text-white transition-colors">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            {legalFooterLinks.length > 0 && (
              <div className="md:col-span-3 space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                  Legal
                </h3>
                <ul className="space-y-2 text-xs font-medium text-white/75">
                  {legalFooterLinks.map((item) => (
                    <li key={item.slug}>
                      <Link to={item.to} className="hover:text-white transition-colors">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
