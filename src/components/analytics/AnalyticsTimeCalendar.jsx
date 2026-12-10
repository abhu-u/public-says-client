import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  LineChart,
  MapPin,
  Minus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { api } from '../../api/client';
import CustomSelect from '../CustomSelect';
import { getMarkerColorHex } from '../../utils/markerColors';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const SERIES_MODES = [
  { key: 'combined', label: 'Views & Votes' },
  { key: 'views_split', label: 'Views Breakdown' },
  { key: 'votes_split', label: 'Votes (New vs Switch)' },
];

function formatShortDate(dateKey) {
  if (!dateKey) return '';
  const dt = new Date(`${dateKey}T00:00:00Z`);
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatFullDate(dateKey) {
  if (!dateKey) return '';
  const dt = new Date(`${dateKey}T00:00:00Z`);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatMonthLabel(monthStr) {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function shiftMonth(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function DeltaBadge({ pct, label }) {
  if (pct === null || pct === undefined) return null;
  const isUp = pct > 0;
  const isDown = pct < 0;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
        isUp
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : isDown
            ? 'bg-rose-50 border-rose-200 text-rose-700'
            : 'bg-surface border-border text-caption'
      }`}
    >
      {isUp ? (
        <TrendingUp className="w-3.5 h-3.5" />
      ) : isDown ? (
        <TrendingDown className="w-3.5 h-3.5" />
      ) : (
        <Minus className="w-3.5 h-3.5" />
      )}
      <span>
        {isUp ? `+${pct}%` : `${pct}%`} {label}
      </span>
    </span>
  );
}

/**
 * Self-contained Growth Trend & Monthly Activity Calendar.
 * Supports independent Month switching and optional Specific Article / Specific Poll focus
 * without resetting or reloading the rest of the dashboard.
 */
export default function AnalyticsTimeCalendar({
  timeline: initialTimeline = [],
  trendSummary: initialTrendSummary = {},
  calendar: initialCalendar = null,
  availableMonths: initialMonths = [],
  globalFilters = null,
  articles = [],
  polls = [],
  enableScopePicker = false,
}) {
  const hasCalendar = Boolean(initialCalendar);
  const [viewTab, setViewTab] = useState(hasCalendar ? 'both' : 'chart');
  const [seriesMode, setSeriesMode] = useState('combined');
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [calendarMetric, setCalendarMetric] = useState('all');

  // Local scope filter (All Platform vs Specific Article vs Specific Poll) + Month
  const [scopeType, setScopeType] = useState('all'); // 'all' | 'article' | 'poll'
  const [scopeId, setScopeId] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(
    () => initialCalendar?.month || new Date().toISOString().slice(0, 7)
  );
  const [localData, setLocalData] = useState(null);
  const [fetching, setFetching] = useState(false);

  // Reset local override whenever global filters refresh base data and scope is 'all' with matching month
  const isCustomLocal =
    enableScopePicker &&
    ((scopeType !== 'all' && scopeId) ||
      (initialCalendar?.month && calendarMonth !== initialCalendar.month));

  useEffect(() => {
    if (!enableScopePicker) return;
    if (!isCustomLocal) {
      setLocalData(null);
      return;
    }

    let active = true;
    setFetching(true);
    api.analytics
      .timeline({
        ...(globalFilters || {}),
        articleId: scopeType === 'article' ? scopeId : '',
        pollId: scopeType === 'poll' ? scopeId : '',
        calendarMonth,
      })
      .then((res) => {
        if (active) setLocalData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [
    enableScopePicker,
    isCustomLocal,
    scopeType,
    scopeId,
    calendarMonth,
    globalFilters?.startDate,
    globalFilters?.endDate,
    globalFilters?.categoryId,
    globalFilters?.location,
    globalFilters?.ageGroup,
    globalFilters?.gender,
  ]);

  const timeline = localData?.timeline ?? initialTimeline;
  const trendSummary = localData?.trendSummary ?? initialTrendSummary;
  const calendar = localData?.calendar ?? initialCalendar;
  const availableMonths = localData?.availableMonths ?? initialMonths;

  const maxSeriesVal = useMemo(() => {
    let maxV = 1;
    for (const d of timeline) {
      if (seriesMode === 'combined') {
        maxV = Math.max(maxV, d.totalViews || 0, d.totalVotes || 0);
      } else if (seriesMode === 'views_split') {
        maxV = Math.max(maxV, d.articleViews || 0, d.pollViews || 0, d.eventViews || 0);
      } else {
        maxV = Math.max(maxV, d.newVotes || 0, d.switches || 0, d.totalVotes || 0);
      }
    }
    return maxV;
  }, [timeline, seriesMode]);

  const seriesLines = useMemo(() => {
    if (seriesMode === 'views_split') {
      return [
        { key: 'articleViews', label: 'Article Views', color: '#001A4D' },
        { key: 'pollViews', label: 'Poll Views', color: '#FF5A00' },
        { key: 'eventViews', label: 'Event Views', color: '#FF2F75' },
      ];
    }
    if (seriesMode === 'votes_split') {
      return [
        { key: 'totalVotes', label: 'Total Votes', color: '#001A4D' },
        { key: 'newVotes', label: 'New Voters', color: '#10B981' },
        { key: 'switches', label: 'Option Switches', color: '#FF2F75' },
      ];
    }
    return [
      { key: 'totalViews', label: 'Total Views', color: '#001A4D' },
      { key: 'totalVotes', label: 'Poll Votes', color: '#FF5A00' },
    ];
  }, [seriesMode]);

  const width = 820;
  const height = 240;
  const padL = 44;
  const padR = 20;
  const padT = 24;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const getX = (idx) => {
    if (timeline.length <= 1) return padL + innerW / 2;
    return padL + (idx / (timeline.length - 1)) * innerW;
  };
  const getY = (val) =>
    padT + innerH - (Math.max(0, val) / Math.max(1, maxSeriesVal)) * innerH;

  const hoveredDay = hoveredIdx !== null && timeline[hoveredIdx] ? timeline[hoveredIdx] : null;
  const calDays = calendar?.days || [];
  const firstWeekday = calendar?.firstWeekday ?? 0;
  const activeMonth = calendar?.month || calendarMonth;

  const maxCalIntensity = useMemo(() => {
    let m = 1;
    for (const d of calDays) {
      const score =
        calendarMetric === 'views'
          ? d.totalViews
          : calendarMetric === 'votes'
            ? d.totalVotes
            : d.totalViews + d.totalVotes * 2;
      if (score > m) m = score;
    }
    return m;
  }, [calDays, calendarMetric]);

  const activeDayDetail =
    selectedDay && calDays.find((d) => d.date === selectedDay.date)
      ? calDays.find((d) => d.date === selectedDay.date)
      : selectedDay;

  return (
    <section className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg sm:text-xl text-ink flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-brand" />
            Views &amp; Votes Over Time
            {fetching && (
              <span className="text-[11px] font-semibold text-brand ml-1">Updating…</span>
            )}
          </h2>
          <p className="text-xs text-caption mt-0.5">
            Track daily momentum and inspect any date or specific article/poll.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DeltaBadge pct={trendSummary.viewsChangePct} label="Views" />
          <DeltaBadge pct={trendSummary.votesChangePct} label="Votes" />
          {hasCalendar && (
            <div className="inline-flex p-1 rounded-lg bg-surface border border-border">
              {[
                { id: 'both', label: 'Chart & Calendar' },
                { id: 'chart', label: 'Trend Line' },
                { id: 'calendar', label: 'Calendar' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewTab(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    viewTab === tab.id ? 'bg-[#001A4D] text-white' : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Single Clean Scope Switcher (All Platform / Specific Article / Specific Poll) */}
      {enableScopePicker && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl bg-surface/75 border border-border">
          <div className="inline-flex p-1 rounded-lg bg-white border border-border shrink-0 self-start">
            {[
              { id: 'all', label: 'All Platform' },
              { id: 'article', label: 'Specific Article' },
              { id: 'poll', label: 'Specific Poll' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setScopeType(s.id);
                  if (s.id === 'all') setScopeId('');
                  else if (s.id === 'article') setScopeId(articles[0]?._id || '');
                  else if (s.id === 'poll') setScopeId(polls[0]?._id || '');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  scopeType === s.id
                    ? 'bg-brand text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {scopeType === 'article' && (
            <div className="flex-1 min-w-0">
              <CustomSelect
                size="xs"
                value={scopeId}
                onChange={setScopeId}
                ariaLabel="Choose article for calendar and trend"
                options={articles.map((a) => ({ value: a._id, label: a.title }))}
              />
            </div>
          )}

          {scopeType === 'poll' && (
            <div className="flex-1 min-w-0">
              <CustomSelect
                size="xs"
                value={scopeId}
                onChange={setScopeId}
                ariaLabel="Choose poll for calendar and trend"
                options={polls.map((p) => ({ value: p._id, label: p.question }))}
              />
            </div>
          )}

          {scopeType === 'all' && (
            <p className="text-xs text-caption">
              Showing combined daily views and poll votes for your active filters.
            </p>
          )}
        </div>
      )}

      {/* Key Daily Averages & Peaks */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-surface border border-border">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-caption">
            Avg Daily Views
          </p>
          <p className="font-display font-bold text-xl text-ink mt-0.5 tabular-nums">
            {trendSummary.avgDailyViews ?? 0}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-surface border border-border">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-caption">
            Avg Daily Votes
          </p>
          <p className="font-display font-bold text-xl text-ink mt-0.5 tabular-nums">
            {trendSummary.avgDailyVotes ?? 0}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-brand-wash/60 border border-brand-border">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-dark">
            Peak Views Day
          </p>
          <p className="font-display font-bold text-sm sm:text-base text-ink mt-0.5 truncate">
            {trendSummary.peakViewsDay
              ? `${trendSummary.peakViewsDay.totalViews} on ${formatShortDate(
                  trendSummary.peakViewsDay.date
                )}`
              : '—'}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#FFF0F5] border border-[#FF2F75]/20">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D91B5C]">
            Peak Voting Day
          </p>
          <p className="font-display font-bold text-sm sm:text-base text-ink mt-0.5 truncate">
            {trendSummary.peakVotesDay
              ? `${trendSummary.peakVotesDay.totalVotes} on ${formatShortDate(
                  trendSummary.peakVotesDay.date
                )}`
              : '—'}
          </p>
        </div>
      </div>

      {/* 1. Trend Chart */}
      {(viewTab === 'both' || viewTab === 'chart') && (
        <div className="border border-border rounded-xl p-4 bg-surface/35 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                <LineChart className="w-4 h-4 text-brand" />
                Daily Trend
              </span>
              {seriesLines.map((s) => (
                <span
                  key={s.key}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-ink"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.label}
                </span>
              ))}
            </div>

            <div className="inline-flex p-1 rounded-lg bg-white border border-border self-start sm:self-auto">
              {SERIES_MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setSeriesMode(m.key)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    seriesMode === m.key ? 'bg-brand text-white' : 'text-muted hover:text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {timeline.length === 0 ? (
            <div className="bg-white border border-border rounded-lg p-8 text-center text-xs text-caption">
              No activity recorded in this window yet.
            </div>
          ) : (
            <div className="bg-white border border-border rounded-lg p-3 sm:p-4">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-56 overflow-visible"
                role="img"
                aria-label="Daily views and poll votes trend over time"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const val = Math.round(maxSeriesVal * ratio);
                  const y = getY(val);
                  return (
                    <g key={ratio}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={width - padR}
                        y2={y}
                        stroke="#E4E8F2"
                        strokeDasharray={ratio === 0 ? undefined : '4 4'}
                      />
                      <text
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="#5C6D91"
                        fontSize="10"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {timeline.map((day, idx) => {
                  if (!day.markers || day.markers.length === 0) return null;
                  const x = getX(idx);
                  const color = getMarkerColorHex(day.markers[0].color);
                  return (
                    <g key={`mk-${day.date}`}>
                      <line
                        x1={x}
                        y1={padT - 4}
                        x2={x}
                        y2={padT + innerH}
                        stroke={color}
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        opacity="0.7"
                      />
                      <circle
                        cx={x}
                        cy={padT - 6}
                        r="4"
                        fill={color}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}

                {seriesLines.map((line) => {
                  const pts = timeline.map((d, idx) => ({
                    x: getX(idx),
                    y: getY(d[line.key] || 0),
                  }));
                  const pathD = pts
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                    .join(' ');
                  return (
                    <g key={line.key}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={line.color}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {pts.map((p, idx) => (
                        <circle
                          key={`${line.key}-${idx}`}
                          cx={p.x}
                          cy={p.y}
                          r={hoveredIdx === idx ? '5' : timeline.length <= 18 ? '3' : '1.8'}
                          fill={line.color}
                          stroke="#FFFFFF"
                          strokeWidth="1.4"
                        />
                      ))}
                    </g>
                  );
                })}

                {hoveredIdx !== null && timeline[hoveredIdx] && (
                  <line
                    x1={getX(hoveredIdx)}
                    y1={padT}
                    x2={getX(hoveredIdx)}
                    y2={padT + innerH}
                    stroke="#FF5A00"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                    opacity="0.6"
                  />
                )}

                {timeline.map((day, idx) => {
                  const x = getX(idx);
                  const colW =
                    timeline.length <= 1
                      ? innerW
                      : Math.max(10, innerW / Math.max(1, timeline.length - 1));
                  return (
                    <rect
                      key={`hit-${day.date}`}
                      x={x - colW / 2}
                      y={padT - 10}
                      width={colW}
                      height={innerH + 16}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => setSelectedDay(day)}
                    />
                  );
                })}

                {[
                  0,
                  ...(timeline.length > 4 ? [Math.floor((timeline.length - 1) / 3)] : []),
                  ...(timeline.length > 4 ? [Math.floor(((timeline.length - 1) * 2) / 3)] : []),
                  ...(timeline.length > 1 ? [timeline.length - 1] : []),
                ]
                  .filter((v, i, arr) => arr.indexOf(v) === i)
                  .map((idx) => (
                    <text
                      key={`xl-${idx}`}
                      x={getX(idx)}
                      y={height - 10}
                      textAnchor={
                        idx === 0
                          ? 'start'
                          : idx === timeline.length - 1
                            ? 'end'
                            : 'middle'
                      }
                      fill="#5C6D91"
                      fontSize="10"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {formatShortDate(timeline[idx].date)}
                    </text>
                  ))}
              </svg>

              <div className="mt-2 pt-2.5 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs min-h-[28px]">
                {hoveredDay ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold text-ink">{formatFullDate(hoveredDay.date)}</span>
                      <span className="text-muted">
                        Views: <strong className="text-ink">{hoveredDay.totalViews}</strong>
                      </span>
                      <span className="text-muted">
                        Votes: <strong className="text-brand-dark">{hoveredDay.totalVotes}</strong>{' '}
                        <span className="text-[11px] text-caption">
                          ({hoveredDay.newVotes} new · {hoveredDay.switches} switch)
                        </span>
                      </span>
                      <span className="text-muted">
                        Active Users: <strong className="text-ink">{hoveredDay.activeUsers}</strong>
                      </span>
                    </div>
                    <span className="text-[11px] text-caption">
                      vs prev day:{' '}
                      <strong className={hoveredDay.viewsDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                        {hoveredDay.viewsDelta >= 0 ? `+${hoveredDay.viewsDelta}` : hoveredDay.viewsDelta} views
                      </strong>{' '}
                      ·{' '}
                      <strong className={hoveredDay.votesDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                        {hoveredDay.votesDelta >= 0 ? `+${hoveredDay.votesDelta}` : hoveredDay.votesDelta} votes
                      </strong>
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] text-caption">
                    Hover any point for exact daily numbers, or click a day to inspect full breakdown.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Monthly Calendar Grid */}
      {hasCalendar && (viewTab === 'both' || viewTab === 'calendar') && (
        <div className="border border-border rounded-xl p-4 bg-white space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalendarMonth(shiftMonth(activeMonth, -1))}
                className="p-1.5 rounded-md border border-border bg-surface hover:border-brand text-ink transition-colors"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3 className="font-display font-bold text-base text-ink min-w-[144px] text-center">
                {formatMonthLabel(activeMonth)}
              </h3>
              <button
                type="button"
                onClick={() => setCalendarMonth(shiftMonth(activeMonth, 1))}
                className="p-1.5 rounded-md border border-border bg-surface hover:border-brand text-ink transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {availableMonths.length > 1 && (
                <CustomSelect
                  size="compact"
                  value={activeMonth}
                  onChange={setCalendarMonth}
                  ariaLabel="Jump to month"
                  options={availableMonths.map((m) => ({
                    value: m,
                    label: formatMonthLabel(m),
                  }))}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {calendar?.totals && (
                <span className="text-xs text-muted mr-1">
                  Month: <strong className="text-ink">{calendar.totals.totalViews}</strong> views ·{' '}
                  <strong className="text-brand-dark">{calendar.totals.totalVotes}</strong> votes
                </span>
              )}
              <div className="inline-flex p-0.5 rounded-lg bg-surface border border-border">
                {[
                  { id: 'all', label: 'Both' },
                  { id: 'views', label: 'Views' },
                  { id: 'votes', label: 'Votes' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCalendarMetric(opt.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                      calendarMetric === opt.id
                        ? 'bg-brand text-white'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[580px]">
              <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="text-center text-[11px] font-semibold uppercase tracking-wider text-caption py-1"
                  >
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstWeekday }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-20 rounded-lg bg-surface/40" />
                ))}

                {calDays.map((day) => {
                  const score =
                    calendarMetric === 'views'
                      ? day.totalViews
                      : calendarMetric === 'votes'
                        ? day.totalVotes
                        : day.totalViews + day.totalVotes * 2;
                  const ratio = maxCalIntensity > 0 ? score / maxCalIntensity : 0;
                  const bgTone =
                    score === 0
                      ? 'bg-surface/60 border-border/70'
                      : ratio >= 0.75
                        ? 'bg-[#FFF0E6] border-[#FF8533]'
                        : ratio >= 0.45
                          ? 'bg-[#FFF5EE] border-[#FFB68A]'
                          : ratio >= 0.2
                            ? 'bg-[#FFF9F5] border-[#FFD6BF]'
                            : 'bg-white border-border';
                  const isSelected = activeDayDetail?.date === day.date;
                  const mainDelta =
                    calendarMetric === 'votes' ? day.votesDelta : day.viewsDelta;

                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`h-20 p-2 rounded-lg border text-left flex flex-col justify-between transition-all hover:border-brand ${bgTone} ${
                        isSelected ? 'ring-2 ring-brand border-brand shadow-sm' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span className="text-xs font-bold text-ink tabular-nums">
                          {day.dayOfMonth}
                        </span>
                        <div className="flex items-center gap-1">
                          {day.markers?.length > 0 && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{
                                backgroundColor: getMarkerColorHex(day.markers[0].color),
                              }}
                              title={day.markers.map((m) => m.title).join(', ')}
                            />
                          )}
                          {mainDelta !== 0 && score > 0 && (
                            <span
                              className={`inline-flex items-center text-[9px] font-bold ${
                                mainDelta > 0 ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {mainDelta > 0 ? (
                                <ArrowUpRight className="w-3 h-3" />
                              ) : (
                                <ArrowDownRight className="w-3 h-3" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-0.5 w-full">
                        {calendarMetric !== 'votes' && (
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-caption">Views</span>
                            <span className="font-bold text-ink tabular-nums">
                              {day.totalViews}
                            </span>
                          </div>
                        )}
                        {calendarMetric !== 'views' && (
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-caption">Votes</span>
                            <span className="font-bold text-brand-dark tabular-nums">
                              {day.totalVotes}
                            </span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Day Breakdown */}
          {activeDayDetail && (
            <div className="p-4 rounded-xl bg-surface border border-brand-border/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                    Day Breakdown
                  </p>
                  <h4 className="font-display font-bold text-base text-ink">
                    {formatFullDate(activeDayDetail.date)}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="text-xs font-semibold text-caption hover:text-ink"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                <div className="bg-white rounded-lg border border-border p-2.5">
                  <p className="text-[10px] text-caption uppercase font-semibold">Article Views</p>
                  <p className="font-display font-bold text-lg text-ink tabular-nums">
                    {activeDayDetail.articleViews}
                  </p>
                </div>
                <div className="bg-white rounded-lg border border-border p-2.5">
                  <p className="text-[10px] text-caption uppercase font-semibold">Poll Views</p>
                  <p className="font-display font-bold text-lg text-ink tabular-nums">
                    {activeDayDetail.pollViews}
                  </p>
                </div>
                <div className="bg-white rounded-lg border border-border p-2.5">
                  <p className="text-[10px] text-caption uppercase font-semibold">Event Views</p>
                  <p className="font-display font-bold text-lg text-ink tabular-nums">
                    {activeDayDetail.eventViews}
                  </p>
                </div>
                <div className="bg-white rounded-lg border border-border p-2.5">
                  <p className="text-[10px] text-caption uppercase font-semibold">New Votes</p>
                  <p className="font-display font-bold text-lg text-brand-dark tabular-nums">
                    {activeDayDetail.newVotes}
                  </p>
                </div>
                <div className="bg-white rounded-lg border border-border p-2.5">
                  <p className="text-[10px] text-caption uppercase font-semibold">Switches</p>
                  <p className="font-display font-bold text-lg text-[#D91B5C] tabular-nums">
                    {activeDayDetail.switches}
                  </p>
                </div>
                <div className="bg-white rounded-lg border border-border p-2.5">
                  <p className="text-[10px] text-caption uppercase font-semibold">Active Users</p>
                  <p className="font-display font-bold text-lg text-ink tabular-nums">
                    {activeDayDetail.activeUsers}
                  </p>
                </div>
              </div>

              {activeDayDetail.markers?.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-caption flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-600" />
                    Event Markers on this date
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {activeDayDetail.markers.map((m) => (
                      <div
                        key={m._id}
                        className="px-3 py-1.5 rounded-lg bg-white border border-border text-xs flex items-start gap-2"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                          style={{ backgroundColor: getMarkerColorHex(m.color) }}
                        />
                        <div>
                          <p className="font-semibold text-ink">{m.title}</p>
                          {m.description && <p className="text-[11px] text-muted">{m.description}</p>}
                          <p className="text-[10px] text-caption flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {new Date(m.markerDate).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
