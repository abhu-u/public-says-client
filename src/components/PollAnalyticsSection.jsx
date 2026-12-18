import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  GitCompareArrows,
  Globe,
  Info,
  LineChart,
  MapPin,
  Table2,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { getPollOptionColor } from '../utils/pollColors';
import { getMarkerColorHex } from '../utils/markerColors';
import AudienceBreakdownCharts, {
  AUDIENCE_CHART_MODES,
  DEFAULT_CHART_BY_TAB,
} from './AudienceBreakdownCharts';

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

function formatMarkerDateTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const datePart = d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

function formatMarkerTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PollAnalyticsSection({ pollId, isAdmin = false, refreshKey = 0 }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('chart'); // 'chart' | 'table'
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [hoveredMarkerDayIdx, setHoveredMarkerDayIdx] = useState(null);
  const [hoveredTagMarkerId, setHoveredTagMarkerId] = useState(null);
  const [pinnedMarkerId, setPinnedMarkerId] = useState(null);
  const [focusedOptionId, setFocusedOptionId] = useState(null);
  const [audienceTab, setAudienceTab] = useState('locations'); // 'locations' | 'ageGroups' | 'genders'
  const [audienceChartMode, setAudienceChartMode] = useState(null); // null -> smart default per tab

  useEffect(() => {
    if (!pinnedMarkerId) return;
    const handleOutside = (e) => {
      if (e.target.closest?.('[data-marker-tag]')) return;
      setPinnedMarkerId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [pinnedMarkerId]);

  useEffect(() => {
    if (!pollId) return;
    let active = true;
    setLoading(true);
    api.polls
      .analytics(pollId, isAdmin)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pollId, isAdmin, refreshKey]);

  const timeline = data?.timeline || [];
  const options = data?.options || [];
  const switchFlow = data?.switchFlow || { totalSwitches: 0, uniqueSwitchers: 0, pairs: [] };
  const crowdSummary = data?.crowdSummary || {
    totalUniqueVoters: 0,
    newVotersTotal: 0,
    switchersTotal: 0,
    totalSwitchActions: 0,
  };
  const eventMarkers = data?.eventMarkers || [];
  const answerInsight = data?.answerInsight || null;
  const answerPending = data?.answerPending || null;
  const audienceInsights = data?.audienceInsights || null;

  const optionColorMap = useMemo(() => {
    const map = new Map();
    options.forEach((opt, idx) => {
      const isCorrect =
        Boolean(answerInsight?.correctOptionId) &&
        String(answerInsight.correctOptionId) === String(opt._id);
      map.set(opt._id, getPollOptionColor(idx, { isCorrect }));
    });
    return map;
  }, [options, answerInsight?.correctOptionId]);

  const markerColorMap = useMemo(() => {
    const map = new Map();
    eventMarkers.forEach((m) => {
      map.set(m._id, getMarkerColorHex(m.color));
    });
    return map;
  }, [eventMarkers]);

  if (loading) {
    return (
      <div className="bg-white border border-border rounded-2xl p-6 text-sm text-caption">
        Loading poll insights…
      </div>
    );
  }

  if (!data || data.hidden) return null;

  // Chart dimensions
  const width = 760;
  const height = 240;
  const padL = 42;
  const padR = 20;
  const padT = 24;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const getX = (idx) => {
    if (timeline.length <= 1) return padL + innerW / 2;
    return padL + (idx / (timeline.length - 1)) * innerW;
  };
  const getY = (pct) => padT + innerH - (Math.max(0, Math.min(100, pct)) / 100) * innerH;

  const hoveredDay = hoveredIdx !== null && timeline[hoveredIdx] ? timeline[hoveredIdx] : null;
  const maxSwitchCount = Math.max(1, ...switchFlow.pairs.map((p) => p.count));
  const totalCrowdActions = crowdSummary.newVotersTotal + crowdSummary.totalSwitchActions;
  const newSharePct =
    totalCrowdActions > 0
      ? Math.round((crowdSummary.newVotersTotal / totalCrowdActions) * 100)
      : 100;

  const buildPollExportRows = () => {
    const question = data?.question || 'Poll';
    const rows = [];
    if (timeline.length > 0) {
      for (const day of timeline) {
        for (const share of day.shares || []) {
          rows.push([
            question,
            share.text || '',
            share.votes ?? 0,
            `${share.pct ?? 0}%`,
            day.date || '',
          ]);
        }
      }
    } else {
      for (const opt of options) {
        rows.push([
          question,
          opt.text || '',
          opt.currentVotes ?? 0,
          `${opt.currentPct ?? 0}%`,
          '—',
        ]);
      }
    }
    return rows;
  };

  const handleExportCsv = () => {
    const headers = ['Poll Question', 'Option', 'Vote Count', '% of Votes', 'Date of Vote'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(esc).join(','), ...buildPollExportRows().map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poll-results-${pollId}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    const headers = ['Poll Question', 'Option', 'Vote Count', '% of Votes', 'Date of Vote'];
    const escHtml = (v) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const thead = `<tr>${headers.map((h) => `<th>${escHtml(h)}</th>`).join('')}</tr>`;
    const tbody = buildPollExportRows()
      .map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join('')}</tr>`)
      .join('');
    const html = `<html><head><meta charset="utf-8" /></head><body><table border="1"><thead>${thead}</thead><tbody>${tbody}</tbody></table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poll-results-${pollId}-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="poll-insights"
      className="bg-white border border-border rounded-2xl p-4 sm:p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-ink flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-brand" />
            Poll Insights &amp; Timeline
          </h2>
          <p className="text-xs text-caption mt-0.5">
            Track option share shifts over time, separate new voters from option switchers, and inspect event markers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-wash border border-brand-border text-xs font-semibold text-brand-dark hover:bg-brand hover:text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Excel
              </button>
            </>
          )}

          <div className="inline-flex p-1 rounded-md bg-surface border border-border">
          <button
            type="button"
            onClick={() => setViewMode('chart')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
              viewMode === 'chart'
                ? 'bg-brand text-white'
                : 'text-muted hover:text-ink'
            }`}
          >
            <LineChart className="w-3.5 h-3.5" />
            Trend Line
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
              viewMode === 'table'
                ? 'bg-brand text-white'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            Table View
          </button>
        </div>
        </div>
      </div>

      {/* 1. Trend Line (Vote Share per Option Over Time) + Table View */}
      <div className="border border-border rounded-xl p-4 sm:p-5 bg-surface/40 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-semibold text-base text-ink">
              Vote Share Over Time
            </h3>
            <p className="text-xs text-caption">
              Percentage share held by each option at the end of each day.
            </p>
          </div>

          {/* Interactive Legend */}
          <div className="flex flex-wrap items-center gap-2">
            {options.map((opt) => {
              const color = optionColorMap.get(opt._id);
              const isDimmed = focusedOptionId && focusedOptionId !== opt._id;
              const isCorrectOpt = answerInsight?.correctOptionId === opt._id;
              return (
                <button
                  key={opt._id}
                  type="button"
                  onClick={() =>
                    setFocusedOptionId((prev) => (prev === opt._id ? null : opt._id))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border text-xs font-medium transition-opacity ${
                    focusedOptionId === opt._id
                      ? 'border-brand ring-1 ring-brand/25 font-semibold'
                      : isCorrectOpt
                        ? 'border-emerald-500/60 bg-emerald-50/40'
                        : 'border-border'
                  } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="truncate max-w-[140px] text-ink">{opt.text}</span>
                  {isCorrectOpt && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" title="Correct answer" />
                  )}
                  <span className="text-[11px] font-semibold text-caption">
                    {opt.currentPct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {timeline.length === 0 ? (
          <div className="bg-white border border-border rounded-lg p-8 text-center text-xs text-caption">
            No votes recorded yet—the trend line will appear as soon as votes come in.
          </div>
        ) : viewMode === 'chart' ? (
          <div className="relative bg-white border border-border rounded-lg p-3 sm:p-4 overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full min-w-[600px] h-64 sm:h-60 overflow-visible"
              role="img"
              aria-label="Vote share per option over time"
            >
              {/* Y-axis percentage grid */}
              {[0, 25, 50, 75, 100].map((pct) => {
                const y = getY(pct);
                return (
                  <g key={pct}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={width - padR}
                      y2={y}
                      stroke="#E4E8F2"
                      strokeDasharray={pct === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#5C6D91"
                      fontSize="10"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {pct}%
                    </text>
                  </g>
                );
              })}

              {/* Event vertical markers on timeline (visual layer) */}
              {timeline.map((day, idx) => {
                if (!day.events || day.events.length === 0) return null;
                const x = getX(idx);
                const primaryColor = markerColorMap.get(day.events[0]._id) || '#E11D48';
                const isMarkerHovered = hoveredMarkerDayIdx === idx || hoveredIdx === idx;
                return (
                  <g key={`ev-line-${day.date}`}>
                    <line
                      x1={x}
                      y1={padT - 6}
                      x2={x}
                      y2={padT + innerH}
                      stroke={primaryColor}
                      strokeWidth={isMarkerHovered ? '2' : '1.5'}
                      strokeDasharray="3 3"
                    />
                    {isMarkerHovered && (
                      <circle
                        cx={x}
                        cy={padT - 8}
                        r="9"
                        fill={primaryColor}
                        opacity="0.18"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={padT - 8}
                      r={isMarkerHovered ? '6' : '4.5'}
                      fill={primaryColor}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}

              {/* Option trend lines */}
              {options.map((opt) => {
                const color = optionColorMap.get(opt._id);
                const isDimmed = focusedOptionId && focusedOptionId !== opt._id;
                const pts = timeline.map((day, idx) => {
                  const share = day.shares.find((s) => s.optionId === opt._id);
                  return { x: getX(idx), y: getY(share?.pct ?? 0), pct: share?.pct ?? 0 };
                });
                const d = pts
                  .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                  .join(' ');

                return (
                  <g
                    key={opt._id}
                    opacity={isDimmed ? 0.2 : 1}
                    className="transition-opacity duration-150"
                  >
                    <path
                      d={d}
                      fill="none"
                      stroke={color}
                      strokeWidth={focusedOptionId === opt._id ? '3.5' : '2.5'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {pts.map((p, idx) => (
                      <circle
                        key={`${opt._id}-${idx}`}
                        cx={p.x}
                        cy={p.y}
                        r={hoveredIdx === idx ? '5' : timeline.length <= 12 ? '3.5' : '2.2'}
                        fill={color}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                    ))}
                  </g>
                );
              })}

              {/* Hovered vertical crosshair */}
              {hoveredIdx !== null && timeline[hoveredIdx] && (
                <line
                  x1={getX(hoveredIdx)}
                  y1={padT}
                  x2={getX(hoveredIdx)}
                  y2={padT + innerH}
                  stroke="#FF2F75"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.5"
                />
              )}

              {/* Interactive hover columns */}
              {timeline.map((day, idx) => {
                const x = getX(idx);
                const colW =
                  timeline.length <= 1
                    ? innerW
                    : Math.max(14, innerW / Math.max(1, timeline.length - 1));
                return (
                  <rect
                    key={`hit-${day.date}`}
                    x={x - colW / 2}
                    y={padT - 12}
                    width={colW}
                    height={innerH + 20}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                );
              })}

              {/* Interactive hit targets on top for event marker pins & lines */}
              {timeline.map((day, idx) => {
                if (!day.events || day.events.length === 0) return null;
                const x = getX(idx);
                return (
                  <g
                    key={`ev-hit-${day.date}`}
                    className="cursor-pointer"
                    onMouseEnter={() => {
                      setHoveredMarkerDayIdx(idx);
                      setHoveredIdx(idx);
                    }}
                    onMouseLeave={() => {
                      setHoveredMarkerDayIdx(null);
                      setHoveredIdx(null);
                    }}
                  >
                    <line
                      x1={x}
                      y1={padT - 12}
                      x2={x}
                      y2={padT + innerH}
                      stroke="transparent"
                      strokeWidth="14"
                    />
                    <circle cx={x} cy={padT - 8} r="12" fill="transparent" />
                  </g>
                );
              })}

              {/* X-axis labels (first, middle, last) */}
              {timeline.length > 0 &&
                [
                  0,
                  ...(timeline.length > 2 ? [Math.floor((timeline.length - 1) / 2)] : []),
                  ...(timeline.length > 1 ? [timeline.length - 1] : []),
                ].map((idx) => (
                  <text
                    key={`xlabel-${idx}`}
                    x={getX(idx)}
                    y={height - 10}
                    textAnchor={
                      idx === 0
                        ? 'start'
                        : idx === timeline.length - 1 && timeline.length > 1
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

            {/* Floating Event Marker Popover on Chart Hover */}
            {hoveredMarkerDayIdx !== null &&
              timeline[hoveredMarkerDayIdx]?.events?.length > 0 &&
              (() => {
                const xPct = (getX(hoveredMarkerDayIdx) / width) * 100;
                const translateX =
                  xPct < 24 ? '-10%' : xPct > 76 ? '-90%' : '-50%';
                const dayMarkers = timeline[hoveredMarkerDayIdx].events;
                return (
                  <div
                    style={{
                      left: `${xPct}%`,
                      transform: `translateX(${translateX})`,
                    }}
                    className="pointer-events-none absolute top-3 z-20 w-64 sm:w-72 rounded-lg bg-white border border-border shadow-[0_12px_28px_-6px_rgba(0,26,77,0.2)] p-3 space-y-2"
                  >
                    {dayMarkers.map((m, mIdx) => {
                      const color = markerColorMap.get(m._id) || '#E11D48';
                      return (
                        <div
                          key={m._id}
                          className={mIdx > 0 ? 'pt-2 border-t border-border space-y-1' : 'space-y-1'}
                        >
                          <div className="flex items-start gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 mt-1"
                              style={{ backgroundColor: color }}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-ink leading-snug">
                                {m.title}
                              </p>
                              <p className="text-[11px] text-caption flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3 shrink-0" />
                                {formatMarkerDateTime(m.markerDate)}
                              </p>
                            </div>
                          </div>
                          {m.description && (
                            <p className="text-[11px] text-muted leading-relaxed pl-4">
                              {m.description}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

            {/* Hover Inspector Strip */}
            {hoveredDay && (
              <div className="mt-2 pt-2.5 border-t border-border space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold text-ink">
                      {formatFullDate(hoveredDay.date)}
                    </span>
                    {hoveredDay.shares.map((s) => (
                      <span key={s.optionId} className="inline-flex items-center gap-1.5 text-muted">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: optionColorMap.get(s.optionId) }}
                        />
                        <span className="font-medium text-ink">{s.text}:</span>
                        <span className="font-semibold text-ink">{s.pct}%</span>
                        <span className="text-caption">({s.votes})</span>
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="text-brand-dark font-semibold">
                      +{hoveredDay.newVoters} new
                    </span>
                    <span className="text-accent font-semibold">
                      {hoveredDay.switchers} switched
                    </span>
                  </div>
                </div>

                {hoveredDay.events?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {hoveredDay.events.map((m) => {
                      const color = markerColorMap.get(m._id) || '#E11D48';
                      return (
                        <span
                          key={m._id}
                          style={{
                            borderColor: `${color}45`,
                            backgroundColor: `${color}12`,
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] text-ink"
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span className="font-semibold">{m.title}</span>
                          {m.markerDate && (
                            <span className="text-caption">
                              ({formatMarkerDateTime(m.markerDate)})
                            </span>
                          )}
                          {m.description && (
                            <span className="text-muted">· {m.description}</span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Table View */
          <div className="bg-white border border-border rounded-lg overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-border text-caption uppercase">
                <tr>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Date</th>
                  {options.map((opt) => (
                    <th key={opt._id} className="py-2.5 px-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: optionColorMap.get(opt._id) }}
                        />
                        {opt.text}
                        {answerInsight?.correctOptionId === opt._id && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                      </span>
                    </th>
                  ))}
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">New Voters</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Switchers</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Total</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Event Markers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {timeline.map((day) => (
                  <tr key={day.date} className="hover:bg-surface/60">
                    <td className="py-2.5 px-3.5 font-medium text-ink whitespace-nowrap">
                      {formatShortDate(day.date)}
                    </td>
                    {options.map((opt) => {
                      const share = day.shares.find((s) => s.optionId === opt._id);
                      return (
                        <td key={opt._id} className="py-2.5 px-3.5 whitespace-nowrap">
                          <span className="font-semibold text-ink">{share?.pct ?? 0}%</span>{' '}
                          <span className="text-caption">({share?.votes ?? 0})</span>
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3.5 text-right font-semibold text-brand-dark">
                      {day.newVoters}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-semibold text-accent">
                      {day.switchers}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-semibold text-ink">
                      {day.totalVotes}
                    </td>
                    <td className="py-2.5 px-3.5">
                      {day.events?.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {day.events.map((m) => {
                            const color = markerColorMap.get(m._id) || '#E11D48';
                            return (
                              <span
                                key={m._id}
                                title={m.description || m.title}
                                style={{
                                  borderColor: `${color}45`,
                                  backgroundColor: `${color}12`,
                                }}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-ink font-semibold"
                              >
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: color }}
                                />
                                <span>{m.title}</span>
                                {m.markerDate && (
                                  <span className="text-[10px] font-normal text-caption">
                                    ({formatMarkerTime(m.markerDate)})
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-caption">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Compact Event Marker Tags with Hover / Info Popover */}
        {eventMarkers.length > 0 && (
          <div className="pt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-caption flex items-center gap-1 mr-1">
              <MapPin className="w-3.5 h-3.5 text-rose-600" />
              Event Markers:
            </span>
            {eventMarkers.map((m) => {
              const color = markerColorMap.get(m._id) || '#E11D48';
              const isPinned = pinnedMarkerId === m._id;
              const isOpen = isPinned || hoveredTagMarkerId === m._id;
              const assignLabel =
                m.targetType === 'poll'
                  ? 'Poll'
                  : m.targetType === 'category'
                    ? `Category: ${m.targetLabel}`
                    : `Event: ${m.targetLabel}`;

              return (
                <div
                  key={m._id}
                  data-marker-tag
                  className="relative inline-flex"
                  onMouseEnter={() => setHoveredTagMarkerId(m._id)}
                  onMouseLeave={() =>
                    setHoveredTagMarkerId((prev) => (prev === m._id ? null : prev))
                  }
                >
                  <div
                    style={{
                      borderColor: isOpen ? color : `${color}45`,
                      backgroundColor: isOpen ? `${color}14` : '#FFFFFF',
                    }}
                    className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-0.5 rounded-full border text-[11px] font-semibold text-ink transition-colors"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="max-w-[180px] truncate">{m.title}</span>
                    <span className="text-[10px] font-normal text-caption">
                      {formatShortDate(m.dateKey)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPinnedMarkerId((prev) => (prev === m._id ? null : m._id))
                      }
                      aria-label={`View details for ${m.title}`}
                      aria-expanded={isOpen}
                      className={`p-0.5 rounded-full transition-colors ${
                        isPinned
                          ? 'bg-ink/10 text-ink'
                          : 'text-caption hover:text-ink hover:bg-surface'
                      }`}
                    >
                      <Info className="w-3 h-3" />
                    </button>
                  </div>

                  {isOpen && (
                    <div
                      role="tooltip"
                      className="absolute left-0 bottom-full pb-2 z-30 w-64 sm:w-72 max-w-[calc(100vw-3rem)]"
                    >
                      <div className="rounded-lg bg-white border border-border shadow-[0_12px_28px_-6px_rgba(0,26,77,0.2)] p-3 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 mt-1"
                              style={{ backgroundColor: color }}
                            />
                            <p className="text-xs font-bold text-ink leading-snug">
                              {m.title}
                            </p>
                          </div>
                          {m.url && (
                            <Link
                              to={m.url}
                              className="p-1 rounded-sm text-brand hover:bg-brand-wash shrink-0"
                              title={`Open event: ${m.targetLabel}`}
                            >
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          )}
                        </div>

                        <p className="text-[11px] text-caption flex items-center gap-1 pl-4">
                          <Clock className="w-3 h-3 shrink-0" />
                          {formatMarkerDateTime(m.markerDate)}
                        </p>

                        {m.description && (
                          <p className="text-[11px] text-muted leading-relaxed pl-4">
                            {m.description}
                          </p>
                        )}

                        <div className="pl-4 pt-0.5 flex flex-wrap gap-1">
                          {(m.assignments?.length > 0
                            ? m.assignments
                            : [{ type: m.targetType, label: assignLabel, url: m.url }]
                          ).map((a, idx) =>
                            a.url ? (
                              <Link
                                key={`${m._id}-asg-${idx}`}
                                to={a.url}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-medium text-brand hover:underline"
                              >
                                {a.label}
                                <ExternalLink className="w-2.5 h-2.5" />
                              </Link>
                            ) : (
                              <span
                                key={`${m._id}-asg-${idx}`}
                                className="inline-block px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-medium text-muted"
                              >
                                {a.label}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Official Answer Breakdown (for polls with a defined & revealed answer) */}
      {answerInsight ? (
        <div className="border border-emerald-500/35 rounded-xl p-4 sm:p-5 bg-emerald-50/40 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Official Answer: {answerInsight.correctOptionText}
              </span>
              <h3 className="font-display font-semibold text-base text-ink flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600" />
                How Voters Did on This Poll
              </h3>
            </div>

            {answerInsight.userPickedCorrect !== null && (
              <div
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 border ${
                  answerInsight.userPickedCorrect
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                {answerInsight.userPickedCorrect ? (
                  <>Your pick: &ldquo;{answerInsight.userPickedOptionText}&rdquo; ✓ Right</>
                ) : (
                  <>
                    You picked &ldquo;{answerInsight.userPickedOptionText}&rdquo; &middot; Incorrect
                  </>
                )}
              </div>
            )}
          </div>

          {/* Clear Right vs Wrong share bar */}
          <div className="bg-white border border-emerald-500/25 rounded-lg p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink">
                <span className="text-emerald-700 font-bold">{answerInsight.correctPct}%</span> got it right ({answerInsight.correctVotes} of {answerInsight.totalVoters} voters)
              </span>
              <span className="text-caption">
                {answerInsight.incorrectVotes ?? Math.max(0, answerInsight.totalVoters - answerInsight.correctVotes)} picked another option
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${Math.max(answerInsight.correctPct, 2)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg bg-white border border-border p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-caption">
                Change From Early Votes
              </p>
              <p className="font-display font-bold text-lg text-ink mt-1">
                {answerInsight.accuracyMomentumPct === 0
                  ? `Steady at ${answerInsight.correctPct}%`
                  : answerInsight.accuracyMomentumPct > 0
                    ? `Up ${answerInsight.accuracyMomentumPct}% (${answerInsight.firstPickCorrectPct}% → ${answerInsight.correctPct}%)`
                    : `Down ${Math.abs(answerInsight.accuracyMomentumPct)}% (${answerInsight.firstPickCorrectPct}% → ${answerInsight.correctPct}%)`}
              </p>
              <p className="text-[11px] text-caption mt-0.5">
                {answerInsight.accuracyMomentumPct > 0
                  ? 'More voters moved toward the right answer over time'
                  : answerInsight.accuracyMomentumPct < 0
                    ? 'Fewer voters stayed on the right answer compared to early picks'
                    : 'Share on the right answer stayed the same from first votes to now'}
              </p>
            </div>

            <div className="rounded-lg bg-white border border-border p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-caption">
                Vote Changes on Right Answer
              </p>
              {answerInsight.switchedToCorrect > 0 || answerInsight.switchedAwayFromCorrect > 0 ? (
                <>
                  <p className="font-display font-bold text-lg text-ink mt-1">
                    {answerInsight.netSwitchToCorrect > 0
                      ? `+${answerInsight.netSwitchToCorrect} net gain`
                      : answerInsight.netSwitchToCorrect < 0
                        ? `${answerInsight.netSwitchToCorrect} net change`
                        : 'Even split'}
                  </p>
                  <p className="text-[11px] text-caption mt-0.5">
                    {answerInsight.switchedToCorrect} changed to right answer &middot;{' '}
                    {answerInsight.switchedAwayFromCorrect} changed away
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display font-bold text-lg text-ink mt-1">No vote changes</p>
                  <p className="text-[11px] text-caption mt-0.5">
                    Everyone who voted kept their original choice
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      ) : answerPending ? (
        <div className="border border-border rounded-xl px-4 py-3 bg-surface/60 flex items-center gap-2.5 text-xs text-muted">
          <Clock className="w-4 h-4 text-brand shrink-0" />
          <span>
            <strong className="text-ink">Answer Accuracy Insights</strong> will unlock once the
            correct answer is revealed
            {answerPending.revealAt
              ? ` on ${new Date(answerPending.revealAt).toLocaleString()}.`
              : '.'}
          </span>
        </div>
      ) : null}

      {/* 2. New Voters vs Switchers & Switch Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* New Voters vs Switchers */}
        <div className="border border-border rounded-xl p-4 sm:p-5 bg-white space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display font-semibold text-base text-ink flex items-center gap-2">
                <Users className="w-4 h-4 text-brand" />
                New Voters vs. Switchers
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Separates new crowd arrivals from existing voters changing their mind.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-brand-wash border border-brand-border p-3.5">
              <p className="text-[11px] font-semibold text-brand-dark uppercase tracking-wider">
                New Voters
              </p>
              <p className="font-display font-bold text-2xl text-ink mt-1">
                {crowdSummary.newVotersTotal}
              </p>
              <p className="text-[11px] text-caption mt-0.5">
                First-time votes ({newSharePct}% of activity)
              </p>
            </div>

            <div className="rounded-lg bg-accent/15 border border-accent/30 p-3.5">
              <p className="text-[11px] font-semibold text-ink uppercase tracking-wider">
                Switchers
              </p>
              <p className="font-display font-bold text-2xl text-ink mt-1">
                {crowdSummary.switchersTotal}
              </p>
              <p className="text-[11px] text-caption mt-0.5">
                {crowdSummary.totalSwitchActions}{' '}
                {crowdSummary.totalSwitchActions === 1 ? 'option change' : 'option changes'}
              </p>
            </div>
          </div>

          {totalCrowdActions > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] text-caption">
                <span>Activity Split</span>
                <span>
                  <strong className="text-brand-dark">{newSharePct}%</strong> new ·{' '}
                  <strong className="text-ink">{100 - newSharePct}%</strong> switches
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface overflow-hidden flex gap-0.5">
                {crowdSummary.newVotersTotal > 0 && (
                  <div
                    className="h-full bg-brand rounded-l-full"
                    style={{ width: `${Math.max(newSharePct, 4)}%` }}
                  />
                )}
                {crowdSummary.totalSwitchActions > 0 && (
                  <div
                    className="h-full bg-accent rounded-r-full"
                    style={{ width: `${Math.max(100 - newSharePct, 4)}%` }}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Switch Flow (Option -> Option) */}
        <div className="border border-border rounded-xl p-4 sm:p-5 bg-white space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display font-semibold text-base text-ink flex items-center gap-2">
                <GitCompareArrows className="w-4 h-4 text-brand" />
                Switch Flow
              </h3>
              <p className="text-xs text-caption mt-0.5">
                How many times voters moved from one option to another.
              </p>
            </div>
            {switchFlow.totalSwitches > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold shrink-0">
                {switchFlow.totalSwitches}{' '}
                {switchFlow.totalSwitches === 1 ? 'switch' : 'switches'}
              </span>
            )}
          </div>

          {switchFlow.pairs.length === 0 ? (
            <div className="bg-surface border border-border rounded-lg p-8 text-center space-y-1.5">
              <BarChart3 className="w-6 h-6 text-brand-light mx-auto" />
              <p className="text-sm font-semibold text-ink">No option switches yet</p>
              <p className="text-xs text-caption">
                When voters change their answer, option-to-option flows appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {switchFlow.pairs.map((pair) => {
                  const pct = Math.round((pair.count / maxSwitchCount) * 100);
                  return (
                    <div
                      key={`${pair.fromOptionId}-${pair.toOptionId}`}
                      className="p-3 rounded-lg bg-surface border border-border space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span className="px-2 py-0.5 rounded-sm bg-white border border-border font-medium text-muted truncate max-w-[140px]">
                            {pair.fromText}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-brand shrink-0" />
                          <span className="px-2 py-0.5 rounded-sm bg-brand-wash border border-brand-border font-semibold text-brand-dark truncate max-w-[140px]">
                            {pair.toText}
                          </span>
                        </div>
                        <span className="font-display font-bold text-sm text-ink shrink-0">
                          {pair.count} {pair.count === 1 ? 'voter' : 'voters'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${Math.max(pct, 8)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Net switch impact per option */}
              <div className="pt-2 border-t border-border flex flex-wrap gap-2">
                {options.map((opt) => (
                  <span
                    key={`net-${opt._id}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-border text-[11px]"
                  >
                    <span className="font-medium text-ink truncate max-w-[110px]">
                      {opt.text}:
                    </span>
                    <span
                      className={`font-semibold ${
                        opt.netSwitch > 0
                          ? 'text-brand-dark'
                          : opt.netSwitch < 0
                            ? 'text-accent'
                            : 'text-caption'
                      }`}
                    >
                      {opt.netSwitch > 0 ? `+${opt.netSwitch}` : opt.netSwitch}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Audience Insights (Location, Age Group, Gender) */}
      {audienceInsights && (() => {
        const tabs = [
          {
            key: 'locations',
            label: 'Location',
            icon: Globe,
            count: audienceInsights.locations?.totalRegions || 0,
            known: audienceInsights.locations?.knownCount || 0,
            items: audienceInsights.locations?.items || [],
            emptyText: 'No regional location data has been shared for votes on this poll yet.',
          },
          {
            key: 'ageGroups',
            label: 'Age Group',
            icon: Users,
            count: audienceInsights.ageGroups?.items?.length || 0,
            known: audienceInsights.ageGroups?.knownCount || 0,
            items: audienceInsights.ageGroups?.items || [],
            emptyText: 'No age group data has been shared for votes on this poll yet.',
          },
          {
            key: 'genders',
            label: 'Gender',
            icon: UserCheck,
            count: audienceInsights.genders?.items?.length || 0,
            known: audienceInsights.genders?.knownCount || 0,
            items: audienceInsights.genders?.items || [],
            emptyText: 'No gender data has been shared for votes on this poll yet.',
          },
        ];

        const activeTabMeta = tabs.find((t) => t.key === audienceTab) || tabs[0];
        const activeChartMode = audienceChartMode || DEFAULT_CHART_BY_TAB[activeTabMeta.key] || 'rings';

        return (
          <div className="border border-border rounded-xl p-4 sm:p-5 bg-white space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-semibold text-base text-ink flex items-center gap-2">
                  <Globe className="w-4 h-4 text-brand" />
                  Audience Breakdown
                </h3>
                <p className="text-xs text-caption mt-0.5">
                  How voting preferences shift across location, age cohorts, and gender.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                <div className="inline-flex p-1 rounded-lg bg-surface border border-border">
                  {tabs.map((tab) => {
                    const TabIcon = tab.icon;
                    const isActive = audienceTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          setAudienceTab(tab.key);
                          setAudienceChartMode(null);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-[#001A4D] text-white shadow-sm'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        <TabIcon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                        {tab.count > 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-white border border-border text-caption'
                            }`}
                          >
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Chart style selector */}
                <div
                  className="inline-flex p-1 rounded-lg bg-surface border border-border"
                  role="group"
                  aria-label="Audience chart type"
                >
                  {AUDIENCE_CHART_MODES.map((mode) => {
                    const ModeIcon = mode.icon;
                    const isActive = activeChartMode === mode.key;
                    return (
                      <button
                        key={mode.key}
                        type="button"
                        onClick={() => setAudienceChartMode(mode.key)}
                        title={mode.label}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                          isActive
                            ? 'bg-brand text-white shadow-xs'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        <ModeIcon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{mode.label.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Option color legend */}
            {options.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface/80 border border-border/80">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  {options.map((opt) => (
                    <span
                      key={`aud-leg-${opt._id}`}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: optionColorMap.get(opt._id) }}
                      />
                      <span className="truncate max-w-[160px]">{opt.text}</span>
                    </span>
                  ))}
                </div>
                <span className="text-[11px] text-caption shrink-0">
                  {activeTabMeta.known} of {audienceInsights.totalVotes} votes tagged
                </span>
              </div>
            )}

            {activeTabMeta.items.length === 0 ? (
              <div className="bg-surface border border-border rounded-lg p-6 text-center space-y-1">
                <p className="text-sm font-semibold text-ink">No data for this dimension yet</p>
                <p className="text-xs text-caption">{activeTabMeta.emptyText}</p>
              </div>
            ) : (
              <AudienceBreakdownCharts
                items={activeTabMeta.items}
                options={options}
                knownTotal={activeTabMeta.known}
                dimensionLabel={activeTabMeta.label.toLowerCase()}
                chartMode={activeChartMode}
                optionColorMap={optionColorMap}
              />
            )}
          </div>
        );
      })()}
    </section>
  );
}
