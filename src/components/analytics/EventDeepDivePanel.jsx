import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  ExternalLink,
  Eye,
  Globe,
  MapPin,
  Search,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import CustomSelect from '../CustomSelect';
import Pagination from '../Pagination';
import AnalyticsTimeCalendar from './AnalyticsTimeCalendar';
import { getMarkerColorHex } from '../../utils/markerColors';

const PAGE_SIZE = 10;

function DemoList({ title, icon: Icon, items = [] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="border border-border rounded-xl p-4 bg-white space-y-3">
      <h4 className="font-display font-bold text-sm text-ink flex items-center gap-2">
        <Icon className="w-4 h-4 text-brand" />
        {title}
      </h4>
      {items.length === 0 ? (
        <p className="text-xs text-caption py-4 text-center">No demographic data yet.</p>
      ) : (
        <div className="space-y-2">
          {items.slice(0, 6).map((it) => (
            <div key={it.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-ink truncate">{it.label}</span>
                <span className="text-caption tabular-nums">
                  <strong className="text-ink">{it.pct}%</strong> ({it.count})
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#001A4D]"
                  style={{ width: `${Math.max(4, Math.round((it.count / max) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EventDeepDivePanel({
  totals = {},
  engagement = {},
  eventsList = [],
  filters = {},
  selectedEventId = '',
  onSelectEvent,
  onInspectPoll,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return eventsList;
    return eventsList.filter(
      (ev) =>
        (ev.customTitle || ev.name || '').toLowerCase().includes(q) ||
        (ev.categories || []).some((c) => c.toLowerCase().includes(q))
    );
  }, [eventsList, search]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedEvents = useMemo(
    () => filteredEvents.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredEvents, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [search, eventsList.length]);

  useEffect(() => {
    if (!selectedEventId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    api.analytics
      .event(selectedEventId, {
        startDate: filters.startDate,
        endDate: filters.endDate,
      })
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch(() => {
        if (active) setDetail(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedEventId, filters.startDate, filters.endDate]);

  if (selectedEventId) {
    return (
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectEvent?.('')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Events
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                Event Analytics Deep-Dive
              </p>
              <h3 className="font-display font-bold text-lg sm:text-xl text-ink truncate">
                {detail?.event?.customTitle ||
                  eventsList.find((e) => e._id === selectedEventId)?.customTitle ||
                  'Loading event…'}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="w-64 sm:w-72">
              <CustomSelect
                size="xs"
                value={selectedEventId}
                onChange={(val) => onSelectEvent?.(val)}
                ariaLabel="Select event to inspect"
                options={eventsList.map((e) => ({ value: e._id, label: e.customTitle || e.name }))}
              />
            </div>
            {detail?.event && (
              <Link
                to={`/event/${detail.event.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-border bg-surface text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Public Event Page
              </Link>
            )}
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-caption">Loading event analytics…</div>
        ) : !detail ? (
          <div className="p-8 text-center text-xs text-caption bg-surface rounded-xl border border-border">
            Unable to load analytics for this event.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Event Detail KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-brand" /> Event Views
                </p>
                <p className="font-display font-bold text-2xl text-ink mt-1 tabular-nums">
                  {detail.metrics.eventViews}
                </p>
                <p className="text-[11px] text-caption">
                  {detail.event.cumulativeViews} cumulative
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <BarChart3 className="w-3.5 h-3.5 text-brand" /> Linked Poll Votes
                </p>
                <p className="font-display font-bold text-2xl text-brand-dark mt-1 tabular-nums">
                  {detail.metrics.totalVotes}
                </p>
                <p className="text-[11px] text-caption">
                  {detail.metrics.newVotes} new · {detail.metrics.switches} switch
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption">
                  Linked Polls
                </p>
                <p className="font-display font-bold text-2xl text-ink mt-1 tabular-nums">
                  {detail.metrics.linkedPollsCount}
                </p>
                <p className="text-[11px] text-caption">
                  {detail.metrics.linkedArticlesCount} related articles
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-600" /> Event Markers
                </p>
                <p className="font-display font-bold text-2xl text-ink mt-1 tabular-nums">
                  {detail.metrics.markersCount}
                </p>
                <p className="text-[11px] text-caption">Timeline annotations</p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#001A4D]" /> Participants
                </p>
                <p className="font-display font-bold text-2xl text-ink mt-1 tabular-nums">
                  {detail.metrics.uniqueParticipants}
                </p>
                <p className="text-[11px] text-caption">Unique signed-in users</p>
              </div>
            </div>

            {/* Event Timeline */}
            <AnalyticsTimeCalendar
              timeline={detail.timeline}
              trendSummary={detail.trendSummary}
              calendar={null}
            />

            {/* Marker Before/After Impact */}
            {detail.markerImpacts?.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-display font-bold text-base text-ink flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-rose-600" />
                  Event Marker Impact (48h Before vs 48h After)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {detail.markerImpacts.map((mk) => {
                    const color = getMarkerColorHex(mk.color);
                    const isUp = mk.delta > 0;
                    const isDown = mk.delta < 0;
                    return (
                      <div
                        key={mk._id}
                        className="p-4 rounded-xl bg-surface/65 border border-border space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                              style={{ backgroundColor: color }}
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-ink truncate">
                                {mk.title}
                              </p>
                              <p className="text-[11px] text-caption">
                                {new Date(mk.markerDate).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                              isUp
                                ? 'bg-emerald-50 text-emerald-700'
                                : isDown
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-white text-caption border border-border'
                            }`}
                          >
                            {isUp ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : isDown ? (
                              <TrendingDown className="w-3 h-3" />
                            ) : null}
                            {mk.delta > 0 ? `+${mk.delta}` : mk.delta} votes
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted pl-4">
                          <span>
                            48h before: <strong className="text-ink">{mk.votesBefore48h}</strong>
                          </span>
                          <span>
                            48h after: <strong className="text-brand-dark">{mk.votesAfter48h}</strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Linked Polls Breakdown */}
            {detail.polls?.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-display font-bold text-base text-ink">
                  Polls Linked to This Event
                </h4>
                <div className="border border-border rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface border-b border-border text-caption uppercase">
                      <tr>
                        <th className="py-2.5 px-3.5">Poll Question</th>
                        <th className="py-2.5 px-3.5">Status</th>
                        <th className="py-2.5 px-3.5 text-right">Views</th>
                        <th className="py-2.5 px-3.5 text-right">Votes</th>
                        <th className="py-2.5 px-3.5 text-right">Switches</th>
                        <th className="py-2.5 px-3.5">Leading Option</th>
                        {onInspectPoll && <th className="py-2.5 px-3.5 text-right">Drill-Down</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {detail.polls.map((p) => (
                        <tr key={p._id} className="hover:bg-surface/60">
                          <td className="py-2.5 px-3.5 font-semibold text-ink max-w-[280px]">
                            <p className="truncate">{p.question}</p>
                          </td>
                          <td className="py-2.5 px-3.5">{p.status}</td>
                          <td className="py-2.5 px-3.5 text-right tabular-nums">{p.views}</td>
                          <td className="py-2.5 px-3.5 text-right font-bold text-brand-dark tabular-nums">
                            {p.votes}
                          </td>
                          <td className="py-2.5 px-3.5 text-right tabular-nums">{p.switches}</td>
                          <td className="py-2.5 px-3.5 text-muted">
                            {p.topOption ? `${p.topOption.text} (${p.topOption.pct}%)` : '—'}
                          </td>
                          {onInspectPoll && (
                            <td className="py-2.5 px-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => onInspectPoll(p._id)}
                                className="font-semibold text-brand hover:underline"
                              >
                                Poll Insights →
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Event Audience Demographics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <DemoList
                title="Audience Locations"
                icon={Globe}
                items={detail.audienceDemographics?.locations?.items || []}
              />
              <DemoList
                title="Audience Age Groups"
                icon={Users}
                items={detail.audienceDemographics?.ageGroups?.items || []}
              />
              <DemoList
                title="Audience Gender"
                icon={UserCheck}
                items={detail.audienceDemographics?.genders?.items || []}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Events & Markers KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-caption">
            Total Events
          </p>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {totals.events ?? 0}
          </p>
          <p className="text-xs text-muted">
            {totals.upcomingEvents ?? 0} upcoming · {totals.pastEvents ?? 0} past
          </p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-caption">
            Event Markers
          </p>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {totals.eventMarkers ?? 0}
          </p>
          <p className="text-xs text-muted">Timeline milestones tracked</p>
        </div>

        <div className="bg-white border border-brand-border rounded-xl p-4 space-y-1 bg-gradient-to-br from-white to-[#FFF0F5]">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-dark">
            Event Views (Filtered)
          </p>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {engagement.eventViews ?? 0}
          </p>
          <p className="text-xs text-muted">
            {engagement.cumulativeEventViews ?? 0} all-time cumulative views
          </p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-caption">
            Avg Votes / Poll
          </p>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {engagement.avgVotesPerPoll ?? 0}
          </p>
          <p className="text-xs text-muted">Across scoped polls</p>
        </div>
      </div>

      {/* All Events Paginated Table (Sorted by Recency) */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand" />
              All Events ({filteredEvents.length})
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Sorted by most recent first. Click any event row to view marker impact &amp; poll results.
            </p>
          </div>
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-caption absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        {pagedEvents.length === 0 ? (
          <div className="p-8 text-center text-xs text-caption bg-surface rounded-xl border border-border">
            No events match the selected filters.
          </div>
        ) : (
          <div className="border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-border text-caption uppercase">
                <tr>
                  <th className="py-2.5 px-3.5">#</th>
                  <th className="py-2.5 px-3.5">Event</th>
                  <th className="py-2.5 px-3.5">Event Date</th>
                  <th className="py-2.5 px-3.5 text-right">Polls</th>
                  <th className="py-2.5 px-3.5 text-right">Markers</th>
                  <th className="py-2.5 px-3.5 text-right">Event Views</th>
                  <th className="py-2.5 px-3.5 text-right">Linked Votes</th>
                  <th className="py-2.5 px-3.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedEvents.map((ev, idx) => (
                  <tr
                    key={ev._id}
                    onClick={() => onSelectEvent?.(ev._id)}
                    className="cursor-pointer transition-colors hover:bg-brand-wash/35"
                  >
                    <td className="py-2.5 px-3.5 font-bold text-caption">
                      {(safePage - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="py-2.5 px-3.5 max-w-[260px]">
                      <p className="font-semibold text-ink truncate">{ev.customTitle}</p>
                      {ev.categories?.length > 0 && (
                        <p className="text-[11px] text-caption truncate">
                          {ev.categories.join(', ')}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap text-muted">
                      {new Date(ev.eventDate).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {ev.pollsCount}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {ev.markersCount}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-bold text-ink tabular-nums">
                      {ev.views}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-bold text-brand-dark tabular-nums">
                      {ev.linkedPollVotes}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <span className="text-brand font-semibold">Inspect →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={safePage}
          totalPages={totalPages}
          total={filteredEvents.length}
          limit={PAGE_SIZE}
          itemLabel="events"
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
