import { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  Users,
  BarChart3,
  FileText,
  MessageSquare,
  Search,
  Eye,
  MapPin,
  X,
  Download,
  Clock,
  Layers,
  Award,
  ArrowUpDown,
  Quote,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ModalPortal from '../components/ModalPortal';

const PALETTE = ['#FF5A00', '#FD4040', '#FF2F75', '#001A4D', '#FF8540', '#D94C00'];

function downloadCsv(filename, headers, rows) {
  const esc = (v) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function TrendChart({ series = [], events = [], showUsers = true, height = 190 }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  if (!series || series.length === 0) {
    return <p className="text-xs text-caption py-8 text-center">No activity in selected range.</p>;
  }

  const width = 720;
  const padX = 28;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const maxVal = Math.max(
    1,
    ...series.map((d) =>
      Math.max(d.votes || 0, d.comments || 0, d.changes || 0, showUsers ? d.users || 0 : 0)
    )
  );

  const getX = (i) =>
    series.length === 1 ? padX + plotW / 2 : padX + (i / (series.length - 1)) * plotW;
  const getY = (val) => padY + plotH - (val / maxVal) * plotH;

  const votesPts = series.map((d, i) => `${getX(i)},${getY(d.votes || 0)}`).join(' ');
  const secondKey = series[0]?.changes !== undefined ? 'changes' : 'comments';
  const secondPts = series.map((d, i) => `${getX(i)},${getY(d[secondKey] || 0)}`).join(' ');
  const usersPts = showUsers
    ? series.map((d, i) => `${getX(i)},${getY(d.users || 0)}`).join(' ')
    : '';

  const dayIndexMap = new Map(series.map((d, i) => [d.date, i]));
  const eventMarkers = (events || [])
    .map((ev) => {
      const dateStr = ev.eventDate ? new Date(ev.eventDate).toISOString().slice(0, 10) : '';
      const idx = dayIndexMap.get(dateStr);
      if (idx === undefined) return null;
      return {
        ...ev,
        x: getX(idx),
        y: getY(series[idx].votes || 0),
        color: ev.markerId?.color || '#FD4040',
      };
    })
    .filter(Boolean);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-muted mb-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-brand inline-block" /> Votes
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-coral inline-block" />{' '}
          {secondKey === 'changes' ? 'Vote Changes' : 'Comments'}
        </span>
        {showUsers && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-pink inline-block" /> New Users
          </span>
        )}
        {eventMarkers.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-coral inline-block" /> Event Marker
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        {[0, 0.5, 1].map((frac) => {
          const y = padY + plotH * (1 - frac);
          return (
            <line
              key={frac}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="3 3"
            />
          );
        })}
        <polyline fill="none" stroke="#FF5A00" strokeWidth="2.5" points={votesPts} />
        <polyline fill="none" stroke="#FD4040" strokeWidth="2" points={secondPts} />
        {showUsers && (
          <polyline fill="none" stroke="#FF2F75" strokeWidth="2" strokeDasharray="4 3" points={usersPts} />
        )}
        {series.map((d, i) => (
          <circle
            key={d.date}
            cx={getX(i)}
            cy={getY(d.votes || 0)}
            r={hoveredIdx === i ? 5 : 2.5}
            fill="#FF5A00"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
          />
        ))}
        {eventMarkers.map((em) => (
          <circle
            key={em._id}
            cx={em.x}
            cy={em.y}
            r={6}
            fill={em.color}
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        ))}
      </svg>
      {hoveredIdx !== null && series[hoveredIdx] && (
        <div className="mt-2 px-3 py-1.5 rounded-md bg-surface border border-border text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-ink">{series[hoveredIdx].date}</span>
          <span className="text-brand font-semibold">{series[hoveredIdx].votes} votes</span>
          <span className="text-coral font-semibold">
            {series[hoveredIdx][secondKey] || 0}{' '}
            {secondKey === 'changes' ? 'changes' : 'comments'}
          </span>
          {showUsers && (
            <span className="text-pink font-semibold">{series[hoveredIdx].users || 0} new users</span>
          )}
        </div>
      )}
    </div>
  );
}

function DemographicCard({ title, data, color = 'bg-brand' }) {
  const breakdown = data?.breakdown || [];
  return (
    <div className="p-4 rounded-lg bg-surface border border-border space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-ink">{title}</p>
        <span className="text-[11px] text-caption">
          {data?.provided ?? 0}/{data?.total ?? 0} provided
        </span>
      </div>
      {breakdown.length === 0 ? (
        <p className="text-xs text-caption py-2">No user data recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {breakdown.slice(0, 6).map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className={row.isVerified ? 'text-ink font-medium' : 'text-caption italic'}>
                  {row.label}
                </span>
                <span className="font-semibold text-ink">
                  {row.percentage}% ({row.count})
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                <div
                  className={`h-full rounded-full ${row.isVerified ? color : 'bg-slate-300'}`}
                  style={{ width: `${Math.max(row.percentage, 3)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CrossTabSection({ crossTab, options }) {
  const [dim, setDim] = useState('byAgeGroup');
  const rows = crossTab?.[dim] || [];

  return (
    <div className="p-4 rounded-lg bg-surface border border-border space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-ink">Option Split by Audience Segment</p>
        <div className="flex items-center gap-1.5">
          {[
            { id: 'byAgeGroup', label: 'Age Group' },
            { id: 'byLocation', label: 'State' },
            { id: 'byGender', label: 'Gender' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setDim(t.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                dim === t.id
                  ? 'bg-navy text-white border-navy'
                  : 'bg-white text-muted border-border hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-[11px]">
        {(options || []).map((opt, idx) => (
          <span key={opt._id} className="inline-flex items-center gap-1.5 text-ink font-medium">
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
            />
            <span className="truncate max-w-[180px]">{opt.text}</span>
          </span>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-caption py-4 text-center">No voter segment data yet.</p>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row) => (
            <div key={row.group} className="bg-white border border-border rounded-md p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className={row.isVerified ? 'font-semibold text-ink' : 'italic text-caption'}>
                  {row.group}
                </span>
                <span className="text-[11px] font-semibold text-caption">{row.total} votes</span>
              </div>
              <div className="w-full h-3 rounded-full bg-surface overflow-hidden flex">
                {row.breakdown.map((b, idx) =>
                  b.percentage > 0 ? (
                    <div
                      key={b.optionId}
                      style={{
                        width: `${b.percentage}%`,
                        backgroundColor: PALETTE[idx % PALETTE.length],
                      }}
                      title={`${b.text}: ${b.percentage}% (${b.count})`}
                    />
                  ) : null
                )}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted">
                {row.breakdown.map((b, idx) => (
                  <span key={b.optionId} className="inline-flex items-center gap-1">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                    />
                    {b.percentage}% ({b.count})
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('overview'); // 'overview' | 'articles' | 'polls'
  const [rangeDays, setRangeDays] = useState('30');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [pollStatusFilter, setPollStatusFilter] = useState('all');
  const [articleSort, setArticleSort] = useState({ key: 'views', dir: 'desc' });
  const [pollSort, setPollSort] = useState({ key: 'totalVotes', dir: 'desc' });

  const [overview, setOverview] = useState(null);
  const [itemsData, setItemsData] = useState({ articles: [], polls: [] });
  const [loadingItems, setLoadingItems] = useState(true);

  const [detailModal, setDetailModal] = useState(null); // { type: 'article'|'poll', loading, data }

  useEffect(() => {
    const params = {};
    if (fromDate && toDate) {
      params.from = fromDate;
      params.to = toDate;
    } else {
      const end = new Date();
      const start = new Date(end.getTime() - (Number(rangeDays) - 1) * 24 * 60 * 60 * 1000);
      params.from = start.toISOString().slice(0, 10);
      params.to = end.toISOString().slice(0, 10);
    }
    api.analytics
      .overview(params)
      .then(setOverview)
      .catch((err) => addToast(err.message, 'warning'));
  }, [rangeDays, fromDate, toDate]);

  useEffect(() => {
    setLoadingItems(true);
    api.analytics
      .items()
      .then((res) => setItemsData({ articles: res.articles || [], polls: res.polls || [] }))
      .catch((err) => addToast(err.message, 'warning'))
      .finally(() => setLoadingItems(false));
  }, []);

  const inspectArticle = async (id) => {
    setDetailModal({ type: 'article', loading: true, data: null });
    try {
      const data = await api.analytics.article(id);
      setDetailModal({ type: 'article', loading: false, data });
    } catch (err) {
      addToast(err.message, 'warning');
      setDetailModal(null);
    }
  };

  const inspectPoll = async (id) => {
    setDetailModal({ type: 'poll', loading: true, data: null });
    try {
      const data = await api.analytics.poll(id);
      setDetailModal({ type: 'poll', loading: false, data });
    } catch (err) {
      addToast(err.message, 'warning');
      setDetailModal(null);
    }
  };

  const categories = useMemo(() => {
    const names = new Set();
    itemsData.articles.forEach((a) => {
      if (a.categoryId?.name) names.add(a.categoryId.name);
    });
    return Array.from(names).sort();
  }, [itemsData.articles]);

  const q = search.trim().toLowerCase();

  const filteredArticles = useMemo(() => {
    const list = itemsData.articles.filter((a) => {
      if (categoryFilter !== 'all' && a.categoryId?.name !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.title?.toLowerCase().includes(q) ||
        a.categoryId?.name?.toLowerCase().includes(q)
      );
    });
    const mult = articleSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const av = a[articleSort.key] ?? 0;
      const bv = b[articleSort.key] ?? 0;
      return (av - bv) * mult;
    });
  }, [itemsData.articles, categoryFilter, q, articleSort]);

  const filteredPolls = useMemo(() => {
    const list = itemsData.polls.filter((p) => {
      if (pollStatusFilter !== 'all' && p.status !== pollStatusFilter) return false;
      if (!q) return true;
      return p.question?.toLowerCase().includes(q);
    });
    const mult = pollSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const av = a[pollSort.key] ?? 0;
      const bv = b[pollSort.key] ?? 0;
      return (av - bv) * mult;
    });
  }, [itemsData.polls, pollStatusFilter, q, pollSort]);

  const toggleArticleSort = (key) =>
    setArticleSort((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc',
    }));

  const togglePollSort = (key) =>
    setPollSort((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc',
    }));

  const exportArticlesCsv = () => {
    downloadCsv(
      `articles-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Title', 'Category', 'Status', 'Views', 'Poll Votes', 'Vote/View %', 'Comments', 'Comment/View %'],
      filteredArticles.map((a) => [
        a.title,
        a.categoryId?.name || '',
        a.status,
        a.views || 0,
        a.pollVotes || 0,
        a.voteRatePct || 0,
        a.commentCount || 0,
        a.commentRatePct || 0,
      ])
    );
  };

  const exportPollsCsv = () => {
    downloadCsv(
      `polls-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Question', 'Marker', 'Status', 'Options', 'Total Votes', 'Vote Changes', 'Written Reasons', 'Linked Articles'],
      filteredPolls.map((p) => [
        p.question,
        p.effectiveMarker?.name || '',
        p.status,
        p.optionCount,
        p.totalVotes,
        p.voteChanges || 0,
        p.reasonsCount || 0,
        p.linkedArticlesCount || 0,
      ])
    );
  };

  const summary = overview?.summary || {};
  const maxDow = Math.max(1, ...(overview?.activityHeatmap?.byDayOfWeek || []).map((d) => d.total));
  const maxHour = Math.max(1, ...(overview?.activityHeatmap?.byHour || []).map((h) => h.total));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight flex items-center gap-2">
            <TrendingUp className="w-7 h-7 text-brand" />
            Platform &amp; Audience Analytics
          </h1>
          <p className="text-sm text-muted mt-1">
            Deep engagement funnels, category &amp; marker performance, timing heatmaps, and demographic cross-tabs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['7', '30', '90'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setRangeDays(d);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                !fromDate && rangeDays === d
                  ? 'bg-brand text-white border-brand'
                  : 'bg-white text-muted border-border hover:text-ink'
              }`}
            >
              {d}D
            </button>
          ))}
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-border bg-white text-xs text-ink"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-border bg-white text-xs text-ink"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-1">
        <div className="flex items-center gap-2">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'articles', label: `All Articles (${itemsData.articles.length})`, icon: FileText },
            { id: 'polls', label: `All Polls (${itemsData.polls.length})`, icon: BarChart3 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
                  tab === t.id
                    ? 'border-brand text-brand'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab !== 'overview' && (
          <div className="flex flex-wrap items-center gap-2 mb-1">
            {tab === 'articles' && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-md border border-border bg-white text-xs text-ink"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
            {tab === 'polls' && (
              <select
                value={pollStatusFilter}
                onChange={(e) => setPollStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-md border border-border bg-white text-xs text-ink"
              >
                <option value="all">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Closed">Closed</option>
                <option value="Draft">Draft</option>
              </select>
            )}
            <div className="relative w-56">
              <Search className="w-4 h-4 text-caption absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${tab}…`}
                className="w-full pl-9 pr-3 py-1.5 rounded-md border border-border bg-white text-xs text-ink focus:outline-none focus:border-brand"
              />
            </div>
            <button
              type="button"
              onClick={tab === 'articles' ? exportArticlesCsv : exportPollsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-navy text-white hover:opacity-90 text-xs font-semibold transition-opacity"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
        )}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {/* Primary KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-border rounded-lg p-4">
              <p className="text-xs text-caption font-semibold flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-brand" /> Registered Readers
              </p>
              <p className="font-display font-bold text-2xl text-ink mt-1">
                {summary.totalUsers ?? '—'}
              </p>
              <p className="text-[11px] text-caption mt-0.5">
                +{summary.rangeUsers ?? 0} in range &middot;{' '}
                <span className="text-brand font-semibold">{summary.voterParticipationPct ?? 0}%</span> voted
              </p>
            </div>
            <div className="bg-white border border-border rounded-lg p-4">
              <p className="text-xs text-caption font-semibold flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-coral" /> Poll Votes
              </p>
              <p className="font-display font-bold text-2xl text-ink mt-1">
                {summary.totalVotes ?? '—'}
              </p>
              <p className="text-[11px] text-caption mt-0.5">
                {summary.rangeVotes ?? 0} in range &middot;{' '}
                <span className="text-coral font-semibold">{summary.reasonRatePct ?? 0}%</span> with reason
              </p>
            </div>
            <div className="bg-white border border-border rounded-lg p-4">
              <p className="text-xs text-caption font-semibold flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-pink" /> Article Views
              </p>
              <p className="font-display font-bold text-2xl text-ink mt-1">
                {summary.totalViews ?? '—'}
              </p>
              <p className="text-[11px] text-caption mt-0.5">
                Avg {summary.avgViewsPerArticle ?? 0}/article &middot;{' '}
                <span className="text-pink font-semibold">{summary.voteConversionPct ?? 0}%</span> vote conv.
              </p>
            </div>
            <div className="bg-white border border-border rounded-lg p-4">
              <p className="text-xs text-caption font-semibold flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-navy" /> Comments &amp; Content
              </p>
              <p className="font-display font-bold text-2xl text-ink mt-1">
                {summary.totalComments ?? '—'}
              </p>
              <p className="text-[11px] text-caption mt-0.5">
                {summary.publishedArticles ?? 0} articles &middot; {summary.totalPolls ?? 0} polls
              </p>
            </div>
          </div>

          {/* Secondary Engagement Signals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-brand-wash/60 border border-brand-border rounded-lg px-4 py-3">
              <p className="text-[11px] font-semibold text-brand-dark">Active Voters</p>
              <p className="font-display font-bold text-lg text-ink">{summary.activeVotersCount ?? 0}</p>
            </div>
            <div className="bg-surface border border-border rounded-lg px-4 py-3">
              <p className="text-[11px] font-semibold text-caption">Vote Changes</p>
              <p className="font-display font-bold text-lg text-ink">
                {summary.voteChangeCount ?? 0}{' '}
                <span className="text-xs font-normal text-muted">({summary.voteChangeRatePct ?? 0}%)</span>
              </p>
            </div>
            <div className="bg-surface border border-border rounded-lg px-4 py-3">
              <p className="text-[11px] font-semibold text-caption">Written Vote Reasons</p>
              <p className="font-display font-bold text-lg text-ink">{summary.reasonVotesCount ?? 0}</p>
            </div>
            <div className="bg-surface border border-border rounded-lg px-4 py-3">
              <p className="text-[11px] font-semibold text-caption">Profile Completion</p>
              <p className="font-display font-bold text-lg text-ink">{summary.profileCompletionPct ?? 0}%</p>
            </div>
          </div>

          {/* Activity Trend */}
          <div className="bg-white border border-border rounded-lg p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-ink">
              Activity Trend &amp; Event Markers
            </h2>
            <TrendChart
              series={overview?.dailySeries || []}
              events={overview?.timelineEvents || []}
            />
          </div>

          {/* Timing Heatmap: Day of Week & Hour of Day */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-border rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
                  <Clock className="w-4 h-4 text-brand" /> Activity by Day of Week (UTC)
                </h2>
                {overview?.activityHeatmap?.peakDay && (
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold">
                    Peak: {overview.activityHeatmap.peakDay}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                {(overview?.activityHeatmap?.byDayOfWeek || []).map((d) => {
                  const pct = Math.round((d.total / maxDow) * 100);
                  return (
                    <div key={d.day} className="flex flex-col items-center gap-1 h-full justify-end">
                      <span className="text-[10px] font-semibold text-caption">{d.total}</span>
                      <div className="w-full bg-surface rounded-t-md flex-1 flex items-end overflow-hidden">
                        <div
                          className="w-full bg-brand rounded-t-md transition-all"
                          style={{ height: `${Math.max(pct, d.total > 0 ? 12 : 4)}%` }}
                          title={`${d.day}: ${d.votes} votes, ${d.comments} comments`}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-ink">{d.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-border rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
                  <Clock className="w-4 h-4 text-coral" /> Hourly Activity Distribution (UTC)
                </h2>
                {overview?.activityHeatmap?.peakHour && (
                  <span className="px-2.5 py-0.5 rounded-full bg-pink/10 text-pink text-[11px] font-semibold">
                    Peak: {overview.activityHeatmap.peakHour}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-12 gap-1 items-end h-28 pt-2">
                {(overview?.activityHeatmap?.byHour || [])
                  .filter((_, idx) => idx % 2 === 0)
                  .map((h, i) => {
                    const next = overview?.activityHeatmap?.byHour?.[i * 2 + 1];
                    const combined = h.total + (next?.total || 0);
                    const pct = Math.round((combined / Math.max(1, maxHour * 1.5)) * 100);
                    return (
                      <div key={h.hour} className="flex flex-col items-center gap-1 h-full justify-end">
                        <div className="w-full bg-surface rounded-t-sm flex-1 flex items-end overflow-hidden">
                          <div
                            className="w-full bg-coral rounded-t-sm"
                            style={{ height: `${Math.min(100, Math.max(pct, combined > 0 ? 10 : 4))}%` }}
                            title={`${h.label}–${String(h.hour + 2).padStart(2, '0')}:00 — ${combined} actions`}
                          />
                        </div>
                        <span className="text-[9px] text-caption">{String(h.hour).padStart(2, '0')}h</span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Category Performance & Marker Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-border rounded-lg p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand" /> Category Performance
              </h2>
              {(overview?.categoryBreakdown || []).length === 0 ? (
                <p className="text-xs text-caption py-4">No category data yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border text-[10px] uppercase tracking-wider text-caption">
                        <th className="py-2 pr-3">Category</th>
                        <th className="py-2 px-2">Articles</th>
                        <th className="py-2 px-2">Views</th>
                        <th className="py-2 px-2">Avg/Art</th>
                        <th className="py-2 pl-2 text-right">Votes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {overview.categoryBreakdown.map((cat) => (
                        <tr key={cat._id}>
                          <td className="py-2 pr-3 font-semibold text-ink">{cat.name}</td>
                          <td className="py-2 px-2 text-muted">{cat.articles}</td>
                          <td className="py-2 px-2 font-semibold text-ink">{cat.views}</td>
                          <td className="py-2 px-2 text-muted">{cat.avgViews}</td>
                          <td className="py-2 pl-2 text-right font-bold text-brand">{cat.pollVotes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white border border-border rounded-lg p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
                <Award className="w-4 h-4 text-pink" /> Event Marker Breakdown
              </h2>
              {(overview?.markerBreakdown || []).length === 0 ? (
                <p className="text-xs text-caption py-4">No event markers linked yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {overview.markerBreakdown.map((m) => (
                    <div
                      key={m._id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-md bg-surface border border-border text-xs"
                    >
                      <span className="inline-flex items-center gap-2 font-semibold text-ink">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: m.color || '#FF5A00' }}
                        />
                        {m.name}
                      </span>
                      <div className="flex items-center gap-3 text-[11px] text-muted">
                        <span>{m.polls} polls</span>
                        <span>{m.articles} articles</span>
                        <span className="font-bold text-brand">{m.votes} votes</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Top Performing Articles & Top Polls */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-border rounded-lg p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-ink">Top Articles</h2>
              <div className="space-y-2">
                {(overview?.topArticles || []).map((art) => (
                  <button
                    key={art._id}
                    type="button"
                    onClick={() => inspectArticle(art._id)}
                    className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-md bg-surface hover:bg-brand-wash/40 border border-border transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{art.title}</p>
                      <p className="text-[11px] text-caption">
                        {art.categoryId?.name || 'Uncategorized'} &middot; {art.commentCount || 0} comments
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-ink">{art.views || 0} views</p>
                      <p className="text-[11px] font-semibold text-brand">{art.pollVotes || 0} votes</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white border border-border rounded-lg p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-ink">Top Polls</h2>
              <div className="space-y-2">
                {(overview?.topPolls || []).map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => inspectPoll(p._id)}
                    className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-md bg-surface hover:bg-brand-wash/40 border border-border transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{p.question}</p>
                      <p className="text-[11px] text-caption">
                        {p.effectiveMarker?.name || 'General'} &middot; {p.status}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-brand shrink-0">{p.votes} votes</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Demographics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <DemographicCard title="Geography (State)" data={overview?.demographics?.location} color="bg-brand" />
            <DemographicCard title="Age Groups" data={overview?.demographics?.ageGroup} color="bg-coral" />
            <DemographicCard title="Gender Distribution" data={overview?.demographics?.gender} color="bg-pink" />
            <DemographicCard title="Sign-In Providers" data={overview?.demographics?.authProvider} color="bg-navy" />
          </div>
        </div>
      )}

      {tab === 'articles' && (
        <div className="bg-white border border-border rounded-lg overflow-hidden">
          {loadingItems ? (
            <p className="p-10 text-center text-sm text-caption">Loading articles…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-caption">
                    <th className="py-3 px-5">Article</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">
                      <button type="button" onClick={() => toggleArticleSort('views')} className="inline-flex items-center gap-1 hover:text-ink">
                        Views <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button type="button" onClick={() => toggleArticleSort('pollVotes')} className="inline-flex items-center gap-1 hover:text-ink">
                        Poll Votes <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button type="button" onClick={() => toggleArticleSort('voteRatePct')} className="inline-flex items-center gap-1 hover:text-ink">
                        Vote/View % <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button type="button" onClick={() => toggleArticleSort('commentCount')} className="inline-flex items-center gap-1 hover:text-ink">
                        Comments <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-5 text-right">Audience</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {filteredArticles.map((art) => (
                    <tr key={art._id} className="hover:bg-surface/60">
                      <td className="py-3.5 px-5 max-w-md">
                        <p className="font-semibold text-ink line-clamp-1">{art.title}</p>
                        {art.pollId?.question && (
                          <p className="text-xs text-brand truncate mt-0.5">
                            Poll: {art.pollId.question}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted whitespace-nowrap">
                        {art.categoryId?.name || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-ink whitespace-nowrap">
                        {art.views || 0}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-ink whitespace-nowrap">
                        {art.pollVotes || 0}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-coral whitespace-nowrap">
                        {art.pollId ? `${art.voteRatePct || 0}%` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-ink whitespace-nowrap">
                        {art.commentCount || 0}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => inspectArticle(art._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" /> Insights
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'polls' && (
        <div className="bg-white border border-border rounded-lg overflow-hidden">
          {loadingItems ? (
            <p className="p-10 text-center text-sm text-caption">Loading polls…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-caption">
                    <th className="py-3 px-5">Poll Question</th>
                    <th className="py-3 px-4">Marker</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">
                      <button type="button" onClick={() => togglePollSort('totalVotes')} className="inline-flex items-center gap-1 hover:text-ink">
                        Votes <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button type="button" onClick={() => togglePollSort('voteChanges')} className="inline-flex items-center gap-1 hover:text-ink">
                        Changes <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button type="button" onClick={() => togglePollSort('reasonsCount')} className="inline-flex items-center gap-1 hover:text-ink">
                        Reasons <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-5 text-right">Analytics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {filteredPolls.map((p) => (
                    <tr key={p._id} className="hover:bg-surface/60">
                      <td className="py-3.5 px-5 max-w-md">
                        <p className="font-semibold text-ink line-clamp-1">{p.question}</p>
                        <p className="text-[11px] text-caption mt-0.5">
                          {p.optionCount} options &middot; {p.linkedArticlesCount || 0} linked articles
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {p.effectiveMarker ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface border border-border text-xs font-medium text-ink">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: p.effectiveMarker.color || '#FD4040' }}
                            />
                            {p.effectiveMarker.name}
                          </span>
                        ) : (
                          <span className="text-caption">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-ink whitespace-nowrap">
                        {p.status}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-bold text-brand whitespace-nowrap">
                        {p.totalVotes}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted whitespace-nowrap">
                        {p.voteChanges || 0}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted whitespace-nowrap">
                        {p.reasonsCount || 0}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => inspectPoll(p._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors"
                        >
                          <BarChart3 className="w-3.5 h-3.5" /> Deep Dive
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal for Article or Poll */}
      {detailModal && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-lg max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-xl text-ink flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-brand" />
                    {detailModal.type === 'article'
                      ? 'Article Deep-Dive Analytics'
                      : 'Poll Deep-Dive & Cross-Tabulation'}
                  </h2>
                  {!detailModal.loading && detailModal.data && (
                    <p className="text-xs text-muted mt-1">
                      {detailModal.type === 'article'
                        ? detailModal.data.article?.title
                        : detailModal.data.poll?.question}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDetailModal(null)}
                  className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {detailModal.loading ? (
                <p className="py-10 text-center text-sm text-caption">Loading analytics…</p>
              ) : detailModal.data ? (
                <div className="space-y-5">
                  {detailModal.type === 'article' ? (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Views</p>
                          <p className="font-display font-bold text-xl text-ink">
                            {detailModal.data.engagement?.views ?? 0}
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Poll Votes</p>
                          <p className="font-display font-bold text-xl text-brand">
                            {detailModal.data.engagement?.pollVotes ?? 0}
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Vote/View %</p>
                          <p className="font-display font-bold text-xl text-coral">
                            {detailModal.data.engagement?.voteConversionPct ?? 0}%
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Comments</p>
                          <p className="font-display font-bold text-xl text-ink">
                            {detailModal.data.engagement?.comments ?? 0}
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Comment/View %</p>
                          <p className="font-display font-bold text-xl text-pink">
                            {detailModal.data.engagement?.commentRatePct ?? 0}%
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Engaged Users</p>
                          <p className="font-display font-bold text-xl text-ink">
                            {detailModal.data.engagement?.uniqueEngagedUsers ?? 0}
                          </p>
                        </div>
                      </div>

                      <div className="p-4 rounded-lg bg-white border border-border space-y-2">
                        <p className="text-xs font-bold text-ink">30-Day Activity Trend</p>
                        <TrendChart
                          series={detailModal.data.dailyActivity || []}
                          showUsers={false}
                          height={150}
                        />
                      </div>

                      {detailModal.data.pollBreakdown && (
                        <div className="p-4 rounded-lg bg-surface border border-border space-y-2.5">
                          <p className="text-xs font-bold text-ink">
                            Linked Poll: {detailModal.data.pollBreakdown.question}
                          </p>
                          {detailModal.data.pollBreakdown.options.map((opt, idx) => (
                            <div key={opt._id} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="font-medium text-ink">{opt.text}</span>
                                <span className="font-semibold text-ink">
                                  {opt.percentage}% ({opt.votes})
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.max(opt.percentage, 2)}%`,
                                    backgroundColor: PALETTE[idx % PALETTE.length],
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {(detailModal.data.recentComments || []).length > 0 && (
                        <div className="p-4 rounded-lg bg-surface border border-border space-y-2.5">
                          <p className="text-xs font-bold text-ink">Recent Reader Comments</p>
                          <div className="space-y-2">
                            {detailModal.data.recentComments.map((c) => (
                              <div key={c._id} className="bg-white border border-border rounded-md p-2.5 text-xs">
                                <div className="flex justify-between text-[11px] text-caption mb-1">
                                  <span className="font-semibold text-ink">{c.authorName}</span>
                                  <span>
                                    {[c.location, c.ageGroup].filter(Boolean).join(' · ') || 'Reader'}
                                  </span>
                                </div>
                                <p className="text-muted">{c.content}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Total Votes</p>
                          <p className="font-display font-bold text-xl text-brand">
                            {detailModal.data.engagement?.totalVotes ?? 0}
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Vote Changes</p>
                          <p className="font-display font-bold text-xl text-coral">
                            {detailModal.data.engagement?.voteChanges ?? 0}
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Written Reasons</p>
                          <p className="font-display font-bold text-xl text-pink">
                            {detailModal.data.engagement?.reasonsCount ?? 0}
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Linked Articles</p>
                          <p className="font-display font-bold text-xl text-ink">
                            {detailModal.data.engagement?.linkedArticlesCount ?? 0}
                          </p>
                        </div>
                        <div className="p-3 rounded-md bg-surface border border-border">
                          <p className="text-[11px] text-caption">Article Views</p>
                          <p className="font-display font-bold text-xl text-ink">
                            {detailModal.data.engagement?.totalArticleViews ?? 0}
                          </p>
                        </div>
                        {detailModal.data.correctAnswerInsight ? (
                          <div className="p-3 rounded-md bg-brand-wash border border-brand-border">
                            <p className="text-[11px] text-brand-dark font-semibold">Right Answer %</p>
                            <p className="font-display font-bold text-xl text-ink">
                              {detailModal.data.correctAnswerInsight.accuracyPct}%
                            </p>
                          </div>
                        ) : (
                          <div className="p-3 rounded-md bg-surface border border-border">
                            <p className="text-[11px] text-caption">Reason Rate</p>
                            <p className="font-display font-bold text-xl text-ink">
                              {detailModal.data.engagement?.reasonRatePct ?? 0}%
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="p-4 rounded-lg bg-white border border-border space-y-2">
                        <p className="text-xs font-bold text-ink">30-Day Vote &amp; Change Trend</p>
                        <TrendChart
                          series={detailModal.data.dailyTrend || []}
                          showUsers={false}
                          height={150}
                        />
                      </div>

                      <div className="p-4 rounded-lg bg-surface border border-border space-y-2.5">
                        <p className="text-xs font-bold text-ink">Option Results</p>
                        {(detailModal.data.options || []).map((opt, idx) => (
                          <div key={opt._id} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-ink">{opt.text}</span>
                              <span className="font-semibold text-ink">
                                {opt.percentage}% ({opt.votes})
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(opt.percentage, 2)}%`,
                                  backgroundColor: PALETTE[idx % PALETTE.length],
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <CrossTabSection
                        crossTab={detailModal.data.crossTab}
                        options={detailModal.data.options}
                      />

                      {(detailModal.data.recentReasons || []).length > 0 && (
                        <div className="p-4 rounded-lg bg-surface border border-border space-y-2.5">
                          <p className="text-xs font-bold text-ink flex items-center gap-1.5">
                            <Quote className="w-3.5 h-3.5 text-brand" /> Recent Voter Reasons
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {detailModal.data.recentReasons.map((r) => (
                              <div key={r._id} className="bg-white border border-border rounded-md p-3 text-xs space-y-1">
                                <span className="inline-block px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-semibold">
                                  {r.optionText}
                                </span>
                                <p className="text-ink">&ldquo;{r.reason}&rdquo;</p>
                                <p className="text-[10px] text-caption">
                                  {[r.location, r.ageGroup].filter(Boolean).join(' · ') || 'Signed-in voter'}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <DemographicCard title="Geography (State)" data={detailModal.data.audience?.location} color="bg-brand" />
                    <DemographicCard title="Age Groups" data={detailModal.data.audience?.ageGroup} color="bg-coral" />
                    <DemographicCard title="Gender" data={detailModal.data.audience?.gender} color="bg-pink" />
                    <DemographicCard title="Auth Provider" data={detailModal.data.audience?.authProvider} color="bg-navy" />
                  </div>

                  <p className="text-[11px] text-caption bg-brand-wash/60 border border-brand-border rounded-md p-3">
                    {detailModal.data.dataNote}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
