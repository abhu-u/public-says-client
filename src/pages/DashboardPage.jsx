import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, FileText, BarChart3, ArrowRight, Plus } from 'lucide-react';
import { api } from '../api/client';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.dashboard().then(setStats).catch(() => {});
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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

