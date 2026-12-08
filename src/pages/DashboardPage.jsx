import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  FileText,
  BarChart3,
  Calendar,
  ArrowRight,
  Plus,
  ExternalLink,
  Pencil,
  TrendingUp,
  Users,
  MessageSquare,
} from 'lucide-react';
import { api } from '../api/client';

function AdminTrendChart({ series = [], events = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  if (!series || series.length === 0) {
    return <p className="text-xs text-caption py-6 text-center">No activity in selected range.</p>;
  }

  const width = 680;
  const height = 180;
  const padX = 28;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const maxVal = Math.max(
    1,
    ...series.map((d) => Math.max(d.votes || 0, d.comments || 0, d.users || 0))
  );

  const getX = (i) =>
    series.length === 1 ? padX + plotW / 2 : padX + (i / (series.length - 1)) * plotW;
  const getY = (val) => padY + plotH - (val / maxVal) * plotH;

  const votesPts = series.map((d, i) => `${getX(i)},${getY(d.votes || 0)}`).join(' ');
  const commentsPts = series.map((d, i) => `${getX(i)},${getY(d.comments || 0)}`).join(' ');

  const dayIndexMap = new Map(series.map((d, i) => [d.date, i]));
  const eventMarkers = (events || [])
    .map((ev) => {
      const dateStr = ev.eventDate ? new Date(ev.eventDate).toISOString().slice(0, 10) : '';
      const idx = dayIndexMap.get(dateStr);
      if (idx === undefined) return null;
      return {
        ...ev,
        idx,
        x: getX(idx),
        y: getY(series[idx].votes || 0),
        color: ev.markerId?.color || '#FD4040',
      };
    })
    .filter(Boolean);

  return (
    <div className="relative">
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
        <polyline fill="none" stroke="#FD4040" strokeWidth="2" points={commentsPts} />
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
          <g key={em._id}>
            <circle
              cx={em.x}
              cy={em.y}
              r={6}
              fill={em.color}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </g>
        ))}
      </svg>
      {hoveredIdx !== null && series[hoveredIdx] && (
        <div className="mt-2 px-3 py-1.5 rounded-md bg-surface border border-border text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-ink">{series[hoveredIdx].date}</span>
          <span className="text-brand font-semibold">{series[hoveredIdx].votes} votes</span>
          <span className="text-accent-dark font-semibold">{series[hoveredIdx].comments} comments</span>
          <span className="text-muted">{series[hoveredIdx].users} new users</span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-caption mt-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-brand" /> Daily Votes
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-accent" /> Daily Comments
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-accent border border-white ring-1 ring-accent" /> Event Marker Date
        </span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentArticles, setRecentArticles] = useState([]);
  const [recentEvents, setRecentEvents] = useState([]);
  const [totalEventsCount, setTotalEventsCount] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [rangeDays, setRangeDays] = useState('30');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    api.dashboard().then(setStats).catch(() => {});
    api.articles
      .list({ status: 'Published', page: 1, limit: 6 })
      .then((res) => setRecentArticles(res?.items || []))
      .catch(() => {});
    api.events
      .list({ page: 1, limit: 6, sort: 'latest' })
      .then((res) => {
        const items = Array.isArray(res) ? res : res?.items || [];
        setRecentEvents(items);
        if (typeof res?.total === 'number') setTotalEventsCount(res.total);
        else setTotalEventsCount(items.length);
      })
      .catch(() => {});
  }, []);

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
    api.analytics.overview(params).then(setAnalytics).catch(() => {});
  }, [rangeDays, fromDate, toDate]);

  const cards = [
    {
      title: 'Categories',
      value: stats?.categories ?? '—',
      desc: 'Drag-and-drop priority order for the public site.',
      to: '/admin/categories',
      action: 'Manage Categories',
      icon: FolderKanban,
      accent: false,
    },
    {
      title: 'Manage Articles',
      value: stats?.articles ?? '—',
      desc: `${stats?.publishedArticles ?? 0} published stories with rich formatting.`,
      to: '/admin/articles',
      action: 'Manage Articles',
      icon: FileText,
      accent: false,
    },
    {
      title: 'Manage Polls',
      value: stats?.polls ?? '—',
      desc: `${stats?.votes ?? 0} total votes recorded across polls.`,
      to: '/admin/polls',
      action: 'Manage Polls',
      icon: BarChart3,
      accent: true,
    },
    {
      title: 'Events',
      value: totalEventsCount ?? stats?.events ?? '—',
      desc: 'Scheduled timeline events with public event pages.',
      to: '/admin/events',
      action: 'Manage Events',
      icon: Calendar,
      accent: false,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand mb-1">
            Admin Dashboard
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-ink">
            Editorial &amp; Poll Control
          </h1>
          <p className="text-muted text-sm sm:text-base mt-1.5 max-w-xl">
            Organize category priority, publish articles, and link interactive polls across your stories.
          </p>
        </div>

        <Link
          to="/admin/articles/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create Article
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white border border-border rounded-lg p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={`w-11 h-11 rounded-md flex items-center justify-center ${
                      card.accent
                        ? 'bg-accent/15 text-accent'
                        : 'bg-brand-wash text-brand'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-display font-bold text-3xl text-ink">
                    {card.value}
                  </span>
                </div>

                <h2 className="font-display font-semibold text-xl text-ink mt-5">
                  {card.title}
                </h2>
                <p className="text-sm text-muted mt-1 leading-relaxed">{card.desc}</p>
              </div>

              <Link
                to={card.to}
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-dark transition-colors"
              >
                {card.action}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Recent Articles & Public Event Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-border rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-base text-ink">
                Recent Published Articles
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Click any title to open its live article page.
              </p>
            </div>
            <Link
              to="/admin/articles"
              className="text-xs font-semibold text-brand hover:underline shrink-0"
            >
              View all &rarr;
            </Link>
          </div>
          {recentArticles.length === 0 ? (
            <div className="p-6 text-center text-xs text-caption">
              No published articles yet.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentArticles.map((art) => (
                <div
                  key={art._id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface/60 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/article/${art.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-ink hover:text-brand transition-colors truncate block"
                    >
                      {art.title}
                    </Link>
                    <p className="text-[11px] text-caption mt-0.5 truncate">
                      {art.categoryId?.name || 'Uncategorized'} &bull;{' '}
                      {new Date(art.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      to={`/article/${art.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                      title="Open public article page"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to={`/admin/articles/${art._id}/edit`}
                      className="p-1.5 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                      title="Edit article"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-border rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-base text-ink">
                Events &amp; Public Links
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Created events with direct links to their public event pages.
              </p>
            </div>
            <Link
              to="/admin/events"
              className="text-xs font-semibold text-brand hover:underline shrink-0"
            >
              Manage Events &rarr;
            </Link>
          </div>
          {recentEvents.length === 0 ? (
            <div className="p-6 text-center text-xs text-caption">
              No events created yet.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentEvents.map((ev) => (
                <div
                  key={ev._id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface/60 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/event/${ev.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-ink hover:text-brand transition-colors truncate block"
                    >
                      {ev.name}
                    </Link>
                    <p className="text-[11px] text-caption mt-0.5 truncate">
                      {new Date(ev.eventDate).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      &bull; <span className="font-mono">/event/{ev.slug}</span>
                    </p>
                  </div>
                  <Link
                    to={`/event/${ev.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors shrink-0"
                    title="Open public event page"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Admin Platform Analytics Section */}
      <div className="bg-white border border-border rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl text-ink flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand" />
              Platform Analytics
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Activity trends, engagement metrics, and verified audience demographics.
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
                    : 'bg-surface text-muted border-border hover:text-ink'
                }`}
              >
                {d}D
              </button>
            ))}
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-border text-xs text-ink"
              aria-label="Analytics start date"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-border text-xs text-ink"
              aria-label="Analytics end date"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-md bg-surface border border-border">
            <p className="text-xs text-caption font-medium flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-brand" /> Registered Readers
            </p>
            <p className="font-display font-bold text-2xl text-ink mt-1">
              {analytics?.summary?.totalUsers ?? '—'}
            </p>
            <p className="text-[11px] text-caption">+{analytics?.summary?.rangeUsers ?? 0} in range</p>
          </div>
          <div className="p-3.5 rounded-md bg-surface border border-border">
            <p className="text-xs text-caption font-medium flex items-center gap-1">
              <BarChart3 className="w-3.5 h-3.5 text-brand" /> Votes in Range
            </p>
            <p className="font-display font-bold text-2xl text-ink mt-1">
              {analytics?.summary?.rangeVotes ?? '—'}
            </p>
            <p className="text-[11px] text-caption">{analytics?.summary?.totalVotes ?? 0} all-time</p>
          </div>
          <div className="p-3.5 rounded-md bg-surface border border-border">
            <p className="text-xs text-caption font-medium flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-brand" /> Comments in Range
            </p>
            <p className="font-display font-bold text-2xl text-ink mt-1">
              {analytics?.summary?.rangeComments ?? '—'}
            </p>
            <p className="text-[11px] text-caption">{analytics?.summary?.totalComments ?? 0} all-time</p>
          </div>
          <div className="p-3.5 rounded-md bg-surface border border-border">
            <p className="text-xs text-caption font-medium">Top Performing Polls</p>
            <p className="font-display font-bold text-2xl text-ink mt-1">
              {analytics?.topPolls?.[0]?.votes ?? 0}
            </p>
            <p className="text-[11px] text-caption truncate">
              {analytics?.topPolls?.[0]?.question || 'Top poll votes'}
            </p>
          </div>
        </div>

        <AdminTrendChart
          series={analytics?.dailySeries || []}
          events={analytics?.timelineEvents || []}
        />

        {analytics?.demographics && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-border">
            {[
              { title: 'Top Locations', data: analytics.demographics.location },
              { title: 'Age Groups', data: analytics.demographics.ageGroup },
              { title: 'Gender Distribution', data: analytics.demographics.gender },
            ].map((block) => (
              <div key={block.title} className="p-3.5 rounded-md bg-surface border border-border space-y-2">
                <p className="text-xs font-bold text-ink">{block.title}</p>
                <div className="space-y-1.5">
                  {(block.data?.breakdown || []).slice(0, 4).map((row) => (
                    <div key={row.label} className="flex items-center justify-between text-xs">
                      <span className={row.isVerified ? 'text-ink font-medium' : 'text-caption italic'}>
                        {row.label}
                      </span>
                      <span className="font-semibold text-ink">
                        {row.percentage}% ({row.count})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick workflow guide */}
      <div className="bg-surface border border-border rounded-lg p-6">
        <h3 className="font-display font-semibold text-lg text-ink">
          How Articles &amp; Polls Connect
        </h3>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted">
          <div className="bg-white border border-border rounded-md p-4">
            <span className="inline-block px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold mb-2">
              Flow A
            </span>
            <p className="font-semibold text-ink">Create an article with a new poll</p>
            <p className="mt-1 text-xs text-caption leading-relaxed">
              Start in Manage Articles → Create Article, then click Add / Create Poll right inside the article editor to build and link a poll in one flow.
            </p>
          </div>
          <div className="bg-white border border-border rounded-md p-4">
            <span className="inline-block px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold mb-2">
              Flow B
            </span>
            <p className="font-semibold text-ink">Create a poll first, link it to many articles</p>
            <p className="mt-1 text-xs text-caption leading-relaxed">
              Build a poll in Manage Polls, then search and link that same poll across multiple related articles (one poll per article).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

