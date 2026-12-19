import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import {
  ArrowRight,
  FileText,
  Mail,
  ShieldCheck,
  Scale,
  Users,
  Info,
  BookOpen,
  BarChart3,
  MessageSquare,
} from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { api } from '../api/client';

const ICON_BY_SLUG = {
  'about-us': Info,
  'privacy-policy': ShieldCheck,
  'terms-of-service': Scale,
  'community-guidelines': Users,
  'editorial-guidelines': BookOpen,
  'poll-methodology': BarChart3,
};

export default function PublicInfoPage({ slug: fixedSlug }) {
  const { slug: routeSlug } = useParams();
  const resolvedSlug = fixedSlug || routeSlug;

  const [page, setPage] = useState(null);
  const [visiblePages, setVisiblePages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    Promise.all([
      api.sitePages.get(resolvedSlug).catch(() => null),
      api.sitePages
        .list()
        .then((res) => (Array.isArray(res) ? res : []))
        .catch(() => []),
    ])
      .then(([pageData, listData]) => {
        if (!active) return;
        setVisiblePages(listData);
        if (!pageData) {
          setPage(null);
          setNotFound(true);
        } else {
          setPage(pageData);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [resolvedSlug]);

  const directoryItems = useMemo(
    () =>
      visiblePages.map((item) => ({
        slug: item.slug,
        to: item.routePath || `/page/${item.slug}`,
        label: item.title,
        icon: ICON_BY_SLUG[item.slug] || FileText,
      })),
    [visiblePages]
  );

  return (
    <PublicLayout>
      <div className="relative isolate rounded-2xl overflow-hidden -mx-1 px-1 sm:mx-0 sm:px-0">
        {/* Lightweight Pink & Coral Ambient Glares Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl z-0"
          style={{
            backgroundImage:
              'radial-gradient(60% 40% at 8% 4%, rgba(255, 47, 117, 0.14) 0%, transparent 72%), radial-gradient(56% 42% at 94% 16%, rgba(253, 64, 64, 0.12) 0%, transparent 72%), radial-gradient(62% 45% at 50% 96%, rgba(255, 90, 0, 0.11) 0%, transparent 72%)',
          }}
        />

        <div className="relative z-10 space-y-5 sm:space-y-6 p-1 sm:p-2">
          {/* Quick Mobile Pills (only visible pages shown) */}
          {directoryItems.length > 0 && (
            <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto max-w-full pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {directoryItems.map((item) => (
                <NavLink
                  key={item.slug}
                  to={item.to}
                  className={({ isActive }) =>
                    `px-3 py-1 rounded-full text-[11.5px] font-semibold border whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#001A4D] border-[#001A4D] text-white'
                        : 'bg-white/90 border-border text-caption hover:border-brand/50 hover:text-brand'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
              <div className="lg:col-span-8 xl:col-span-9 bg-white/80 rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="h-8 w-56 rounded bg-[#E4E8F2]/80" />
                <div className="h-4 w-full rounded bg-[#E4E8F2]/60" />
                <div className="h-4 w-11/12 rounded bg-[#E4E8F2]/60" />
                <div className="h-4 w-5/6 rounded bg-[#E4E8F2]/60" />
                <div className="h-4 w-2/3 rounded bg-[#E4E8F2]/60" />
              </div>
              <div className="lg:col-span-4 xl:col-span-3 bg-white/80 rounded-2xl p-5 space-y-3 h-64" />
            </div>
          ) : notFound || !page ? (
            <div className="bg-white/85 backdrop-blur-md rounded-2xl border border-white/85 ring-1 ring-[#FF2F75]/10 p-10 sm:p-14 text-center space-y-3 shadow-sm">
              <FileText className="w-10 h-10 text-caption/50 mx-auto" />
              <h1 className="font-display text-2xl font-bold text-ink">
                Page Unavailable
              </h1>
              <p className="text-sm text-caption max-w-md mx-auto">
                This page is currently unavailable or has been hidden by the site administrator.
              </p>
              <div className="pt-2">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#001A4D] text-white text-xs font-semibold hover:bg-[#002875] transition-colors"
                >
                  Return Home
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
              {/* Main Wide Document Card */}
              <article className="lg:col-span-8 xl:col-span-9 min-w-0 bg-white/85 sm:bg-white/80 backdrop-blur-md sm:backdrop-blur-xl rounded-2xl border border-white/85 ring-1 ring-[#FF2F75]/10 shadow-[0_14px_40px_-16px_rgba(0,26,77,0.12)] overflow-hidden">
                <div className="h-1 w-full bg-gradient-to-r from-[#FF2F75] via-[#FD4040] to-[#FF5A00]" />

                <div className="px-5 py-6 sm:px-9 sm:py-8">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight pb-4 mb-6 border-b border-border/70">
                    {page.title}
                  </h1>

                  {page.content ? (
                    <div
                      className="prose-article text-ink leading-relaxed text-[15.5px] sm:text-base max-w-none"
                      dangerouslySetInnerHTML={{ __html: page.content }}
                    />
                  ) : (
                    <p className="text-sm text-caption">
                      No content has been added to this page yet.
                    </p>
                  )}
                </div>

                <footer className="px-5 py-4 sm:px-9 border-t border-border/70 bg-white/60 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-caption">
                    Have questions or feedback about {page.title}?
                  </span>
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-1.5 font-semibold text-brand hover:text-brand-dark transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Contact Public Says
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </footer>
              </article>

              {/* Sticky Right Sidebar: Only Visible Tabs & Direct Help */}
              <aside className="lg:col-span-4 xl:col-span-3 space-y-5 lg:sticky lg:top-24 min-w-0">
                {directoryItems.length > 0 && (
                  <div className="bg-white/85 sm:bg-white/75 backdrop-blur-md sm:backdrop-blur-xl rounded-2xl border border-white/85 ring-1 ring-[#FF2F75]/10 shadow-[0_14px_40px_-16px_rgba(0,26,77,0.12)] p-4 sm:p-5 space-y-3">
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-brand">
                        Information Hub
                      </p>
                      <h2 className="font-display text-base font-bold text-ink mt-0.5">
                        Policies &amp; About
                      </h2>
                    </div>

                    <nav className="space-y-1.5">
                      {directoryItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <NavLink
                            key={item.slug}
                            to={item.to}
                            className={({ isActive }) =>
                              `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                                isActive
                                  ? 'bg-[#001A4D] text-white shadow-sm'
                                  : 'bg-white/70 border border-white/90 ring-1 ring-border/60 text-ink hover:ring-brand/40 hover:text-brand'
                              }`
                            }
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            <ArrowRight className="w-3 h-3 shrink-0 opacity-65" />
                          </NavLink>
                        );
                      })}
                    </nav>
                  </div>
                )}

                <div className="bg-white/85 sm:bg-white/75 backdrop-blur-md sm:backdrop-blur-xl rounded-2xl border border-white/85 ring-1 ring-[#FF2F75]/10 shadow-[0_14px_40px_-16px_rgba(0,26,77,0.12)] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF2F75] to-[#FD4040] text-white flex items-center justify-center shrink-0">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-ink">
                        Need Assistance?
                      </p>
                      <p className="text-[11px] text-caption">
                        Reach our editorial or support desk
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-muted leading-relaxed">
                    Send a message through our Contact page or email{' '}
                    <a
                      href="mailto:hello@publicsays.com"
                      className="font-semibold text-brand hover:underline"
                    >
                      hello@publicsays.com
                    </a>
                    .
                  </p>

                  <Link
                    to="/contact"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF2F75] via-[#FD4040] to-[#FF5A00] text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Go to Contact Us
                  </Link>
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
