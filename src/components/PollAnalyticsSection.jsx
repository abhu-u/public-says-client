import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitCompareArrows,
  LineChart,
  Table2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api } from '../api/client';

const OPTION_COLORS = [
  '#6C63F5',
  '#F28C28',
  '#10B981',
  '#0EA5E9',
  '#EC4899',
  '#8B85FC',
  '#14B8A6',
  '#EAB308',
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

export default function PollAnalyticsSection({ pollId, isAdmin = false, refreshKey = 0 }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('chart'); // 'chart' | 'table'
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [focusedOptionId, setFocusedOptionId] = useState(null);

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

  const optionColorMap = useMemo(() => {
    const map = new Map();
    options.forEach((opt, idx) => {
      map.set(opt._id, OPTION_COLORS[idx % OPTION_COLORS.length]);
    });
    return map;
  }, [options]);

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

  return (
    <section
      id="poll-insights"
      className="bg-white border border-border rounded-2xl p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-ink flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-brand" />
            Poll Insights &amp; Timeline
          </h2>
          <p className="text-xs text-caption mt-0.5">
            Track option share shifts over time, separate new voters from option switchers, and inspect linked events.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-md bg-surface border border-border self-start sm:self-auto">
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
          <div className="relative bg-white border border-border rounded-lg p-3 sm:p-4">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-60 overflow-visible"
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
                      stroke="#E8E7F0"
                      strokeDasharray={pct === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#6B6890"
                      fontSize="10"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {pct}%
                    </text>
                  </g>
                );
              })}

              {/* Event vertical markers on timeline */}
              {timeline.map((day, idx) => {
                if (!day.events || day.events.length === 0) return null;
                const x = getX(idx);
                return (
                  <g key={`ev-line-${day.date}`}>
                    <line
                      x1={x}
                      y1={padT - 6}
                      x2={x}
                      y2={padT + innerH}
                      stroke="#F28C28"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={x}
                      cy={padT - 8}
                      r="5"
                      fill="#F28C28"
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
                  stroke="#6C63F5"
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
                    fill="#6B6890"
                    fontSize="10"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {formatShortDate(timeline[idx].date)}
                  </text>
                ))}
            </svg>

            {/* Hover Inspector Strip */}
            {hoveredDay && (
              <div className="mt-2 pt-2.5 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs">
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
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Events</th>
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
                        <div className="flex flex-wrap gap-1">
                          {day.events.map((ev) => (
                            <Link
                              key={ev._id}
                              to={ev.url}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/15 text-ink font-semibold hover:bg-accent/25"
                            >
                              {ev.customTitle || ev.name}
                              <ExternalLink className="w-2.5 h-2.5 text-accent" />
                            </Link>
                          ))}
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

        {/* Event Markers Source Strip */}
        {eventMarkers.length > 0 && (
          <div className="pt-1 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-caption flex items-center gap-1 mr-1">
              <Calendar className="w-3.5 h-3.5 text-accent" />
              Event Markers:
            </span>
            {eventMarkers.map((ev) => (
              <Link
                key={ev._id}
                to={ev.url}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-accent/40 text-xs font-semibold text-ink hover:border-accent hover:bg-accent/10 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                <span>{ev.customTitle || ev.name}</span>
                <span className="text-[11px] font-normal text-caption">
                  ({formatShortDate(ev.dateKey)})
                </span>
                <ExternalLink className="w-3 h-3 text-accent shrink-0" />
              </Link>
            ))}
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
    </section>
  );
}
