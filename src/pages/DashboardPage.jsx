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
} from 'lucide-react';
import { api } from '../api/client';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentArticles, setRecentArticles] = useState([]);
  const [recentEvents, setRecentEvents] = useState([]);
  const [totalEventsCount, setTotalEventsCount] = useState(null);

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

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/admin/analytics"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-white border border-border text-ink hover:border-brand hover:text-brand text-sm font-semibold transition-colors shrink-0"
          >
            <TrendingUp className="w-4 h-4 text-brand" />
            Analytics
          </Link>
          <Link
            to="/admin/articles/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#FF5A00] bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75] text-white shadow-[0_8px_20px_-6px_rgba(255,90,0,0.45)] hover:opacity-95 text-sm font-semibold transition-opacity shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create Article
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          const iconTone =
            idx === 0
              ? 'bg-[#001A4D] text-white'
              : idx === 1
                ? 'bg-brand-wash text-brand-dark border border-brand-border'
                : idx === 2
                  ? 'bg-[#FF5A00] bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75] text-white shadow-[0_6px_16px_-6px_rgba(255,90,0,0.45)]'
                  : 'bg-[#FFF0F5] text-accent border border-[#FF2F75]/20';
          return (
            <div
              key={card.title}
              className="bg-white border border-border rounded-lg p-6 flex flex-col justify-between hover:border-brand/40 hover:shadow-[0_12px_30px_-16px_rgba(0,26,77,0.18)] transition-all"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={`w-11 h-11 rounded-md flex items-center justify-center ${iconTone}`}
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

