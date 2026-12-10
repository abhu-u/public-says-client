import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  ExternalLink,
  Eye,
  Globe,
  MapPin,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import CustomSelect from '../CustomSelect';
import AnalyticsTimeCalendar from './AnalyticsTimeCalendar';
import { getMarkerColorHex } from '../../utils/markerColors';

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
  popularEvents = [],
  allEvents = [],
  filters = {},
  selectedEventId = '',
  onSelectEvent,
  onInspectPoll,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  const effectiveEventId =
    selectedEventId || popularEvents[0]?._id || allEvents[0]?._id || '';

  useEffect(() => {
    if (!effectiveEventId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    api.analytics
      .event(effectiveEventId, {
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
  }, [effectiveEventId, filters.startDate, filters.endDate]);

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

        <div className="bg-white border border-brand-border rounded-xl p-4 space-y-1 bg-gradient-to-br from-white to-[#FFF7F2]">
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

      {/* Popular Events Table */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
            <Calendar className="w-5 h-5 text-brand" />
            Popular Events (Filter-Based)
          </h2>
          <p className="text-xs text-caption mt-0.5">
            Ranked by event page views and linked poll participation. Click any event to inspect marker impact &amp; poll results.
          </p>
        </div>

        {popularEvents.length === 0 ? (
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
                  <th className="py-2.5 px-3.5">Date</th>
                  <th className="py-2.5 px-3.5 text-right">Polls</th>
                  <th className="py-2.5 px-3.5 text-right">Markers</th>
                  <th className="py-2.5 px-3.5 text-right">Event Views</th>
                  <th className="py-2.5 px-3.5 text-right">Linked Votes</th>
                  <th className="py-2.5 px-3.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {popularEvents.map((ev, idx) => {
                  const isSelected = effectiveEventId === ev._id;
                  return (
                    <tr
                      key={ev._id}
                      onClick={() => onSelectEvent?.(ev._id)}
                      className={`cursor-pointer transition-colors hover:bg-surface/75 ${
                        isSelected ? 'bg-brand-wash/50' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3.5 font-bold text-caption">{idx + 1}</td>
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
                        <span className="text-brand font-semibold">
                          {isSelected ? 'Viewing' : 'Inspect →'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Event Deep-Dive Inspector */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
              Event Analytics Deep-Dive
            </p>
            <h3 className="font-display font-bold text-lg sm:text-xl text-ink">
              {detail?.event?.customTitle || 'Select an Event'}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-72 sm:w-80">
              <CustomSelect
                size="xs"
                value={effectiveEventId}
                onChange={(val) => onSelectEvent?.(val)}
                ariaLabel="Select event to inspect"
                options={allEvents.map((e) => ({ value: e._id, label: e.name }))}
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
            Select an event above to view event-level insights and marker impacts.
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
    </div>
  );
}
