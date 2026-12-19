import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, Calendar, Image as ImageIcon, RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import LazyImage from '../components/LazyImage';
import Pagination from '../components/Pagination';
import SponsoredSpotlight from '../components/SponsoredSpotlight';
import CustomSelect from '../components/CustomSelect';

const LIMIT = 12;

export default function PublicEventsListPage() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [showOlderEvents, setShowOlderEvents] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.categories
      .list({ activeOnly: 'true', excludeSystem: 'true' })
      .then((res) =>
        setCategories(
          (Array.isArray(res) ? res : res.items || []).filter(
            (c) => !c.isSystem && c.slug !== 'home'
          )
        )
      )
      .catch(() => {});
  }, []);

  const effectiveLimit = search.trim() ? 100 : LIMIT;

  useEffect(() => {
    setPage(1);
  }, [search, categoryId, showOlderEvents]);

  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.events.list({
          upcoming: showOlderEvents ? 'false' : 'true',
          sort: showOlderEvents ? 'latest' : 'upcoming',
          page,
          limit: effectiveLimit,
          search: search.trim(),
          categoryId,
        });
        if (!active) return;
        setEvents(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch {
        if (active) setEvents([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [page, search, categoryId, showOlderEvents]);

  const hasFilters = search || categoryId;

  return (
    <PublicLayout>
      <div className="space-y-6">
        <SponsoredSpotlight placement="Events Page" />

        {/* Events Directory Header Card */}
        <section className="relative overflow-hidden bg-white/95 backdrop-blur-md border border-border/90 rounded-2xl p-5 sm:p-7 shadow-[0_18px_42px_-22px_rgba(0,26,77,0.14),0_4px_14px_-6px_rgba(0,26,77,0.06)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand">
                <span className="w-2 h-2 rounded-full bg-brand ring-4 ring-brand/15 shrink-0" />
                Civic Calendar &amp; Live Polls
              </span>
              <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink tracking-tight">
                {showOlderEvents ? 'Older Events' : 'Upcoming & Ongoing Events'}
              </h1>
              <p className="text-sm text-muted max-w-2xl">
                {showOlderEvents
                  ? 'Completed and past events, ordered from most recent to oldest.'
                  : 'Browse live ongoing and upcoming events in chronological order, or switch to Older Events for past events.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-end">
              <div className="inline-flex p-1 rounded-full bg-surface border border-border">
                <button
                  type="button"
                  onClick={() => setShowOlderEvents(false)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    !showOlderEvents
                      ? 'bg-[#001A4D] text-white shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Upcoming &amp; Ongoing
                </button>
                <button
                  type="button"
                  onClick={() => setShowOlderEvents(true)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    showOlderEvents
                      ? 'bg-[#001A4D] text-white shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Older Events
                </button>
              </div>
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/95 border border-brand-border/80 text-brand-dark text-xs font-semibold shadow-sm">
                <Calendar className="w-3.5 h-3.5 text-brand" />
                {total} event{total === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        </section>

        {/* Search & Category Filter */}
        <div className="bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl p-4 shadow-[0_6px_20px_-14px_rgba(0,26,77,0.08)]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search events…"
                className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
              />
            </div>

            <CustomSelect
              value={categoryId}
              onChange={setCategoryId}
              ariaLabel="Filter events by category"
              options={[
                { value: '', label: 'All Categories' },
                ...categories.map((c) => ({ value: c._id, label: c.name })),
              ]}
            />
          </div>

          {hasFilters && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryId('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset filters
              </button>
            </div>
          )}
        </div>

        {/* Events Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-border rounded-lg overflow-hidden"
              >
                <div className="h-40 bg-slate-200/80 w-full" />
                <div className="p-4 space-y-2.5">
                  <div className="flex gap-1.5">
                    <div className="h-4 w-16 rounded-full bg-slate-200/80" />
                    <div className="h-4 w-12 rounded-full bg-slate-200/70" />
                  </div>
                  <div className="h-5 w-5/6 rounded bg-slate-200/80" />
                  <div className="h-3.5 w-full rounded bg-slate-200/70" />
                </div>
                <div className="px-4 py-3 border-t border-border flex justify-between">
                  <div className="h-3 w-24 rounded bg-slate-200/70" />
                  <div className="h-3 w-14 rounded bg-slate-200/70" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-surface border border-border rounded-lg p-12 text-center space-y-3">
            <Calendar className="w-8 h-8 text-brand-light mx-auto" />
            <p className="font-display font-semibold text-lg text-ink">
              {showOlderEvents ? 'No older events found' : 'No upcoming events found'}
            </p>
            <p className="text-sm text-caption">
              {hasFilters
                ? 'Try adjusting your search or filter.'
                : showOlderEvents
                ? 'Completed events will appear here.'
                : 'Completed events are archived under Older Events.'}
            </p>
            {!showOlderEvents && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowOlderEvents(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-border hover:border-brand text-xs font-semibold text-ink hover:text-brand transition-colors"
                >
                  View Older Events
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((ev) => {
              const pollsCount = ev.polls?.length || 0;
              const now = new Date();
              const isUpcoming = new Date(ev.endDate || ev.eventDate) >= now;
              const isOngoing = isUpcoming && new Date(ev.eventDate) <= now;
              return (
                <Link
                  key={ev._id}
                  to={`/event/${ev.slug}`}
                  className="bg-white/95 border border-border/90 rounded-2xl overflow-hidden shadow-[0_6px_20px_-14px_rgba(0,26,77,0.08)] hover:border-brand/50 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-14px_rgba(255,47,117,0.2)] transition-all duration-200 flex flex-col justify-between group"
                >
                  <div>
                    <div
                      className={`relative overflow-hidden ${
                        ev.heroImage
                          ? 'h-44 bg-surface'
                          : 'h-24 bg-gradient-to-br from-brand-wash/70 to-surface flex items-center justify-center text-brand-light'
                      }`}
                    >
                      {ev.heroImage ? (
                        <LazyImage
                          src={ev.heroImage}
                          alt={ev.customTitle || ev.name}
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <ImageIcon className="w-7 h-7" />
                      )}
                      {isUpcoming ? (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand text-white text-[10px] font-semibold shadow-sm">
                          {isOngoing && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          {isOngoing ? 'Ongoing' : 'Upcoming'}
                        </span>
                      ) : (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-ink/80 text-white text-[10px] font-semibold shadow-sm">
                          Completed
                        </span>
                      )}
                    </div>

                    <div className="p-4 space-y-2">
                      {(ev.categoryIds?.length > 0 || pollsCount > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ev.categoryIds?.map((cat) => (
                            <span
                              key={cat._id}
                              className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-semibold"
                            >
                              {cat.name}
                            </span>
                          ))}
                          {pollsCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-accent/15 text-ink text-[10px] font-semibold">
                              {pollsCount} poll{pollsCount === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>
                      )}

                      <h2 className="font-display font-bold text-base text-ink group-hover:text-brand transition-colors line-clamp-3">
                        {ev.customTitle || ev.name}
                      </h2>

                      {ev.description && (
                        <p className="text-xs text-muted line-clamp-3">{ev.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-border flex items-center justify-between text-xs text-caption">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(ev.eventDate).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    {ev.hasTime !== false && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(ev.eventDate).toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          limit={effectiveLimit}
          onPageChange={setPage}
          itemLabel="events"
        />
      </div>
    </PublicLayout>
  );
}

