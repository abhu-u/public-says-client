import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  MessageSquare,
  Pencil,
  Search,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../ToastContext';
import CustomSelect from '../CustomSelect';
import Pagination from '../Pagination';
import AnalyticsTimeCalendar from './AnalyticsTimeCalendar';

const PAGE_SIZE = 10;

function buildAndDownloadArticleCsv(detailData) {
  if (!detailData?.article) return;
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const row = (cols) => cols.map(esc).join(',');
  const a = detailData.article;
  const m = detailData.metrics || {};
  const today = new Date().toISOString().slice(0, 10);

  const lines = [
    row(['Article Analytics Export']),
    row(['Title', a.title || '']),
    row(['Slug', a.slug || '']),
    row(['Category', a.category?.name || '']),
    row(['Status', a.status || '']),
    row(['Tags', (a.tags || []).join(', ')]),
    row(['Published Date', a.createdAt ? new Date(a.createdAt).toISOString().slice(0, 10) : '']),
    row(['Linked Poll', a.pollId?.question || 'None']),
    '',
    row(['Metric', 'Value']),
    row(['Filtered Views', m.views ?? 0]),
    row(['Cumulative All-Time Views', a.cumulativeViews ?? 0]),
    row(['Linked Poll Votes', m.pollVotes ?? 0]),
    row(['New Votes', m.newVotes ?? 0]),
    row(['Option Switches', m.switches ?? 0]),
    row(['Vote / View Conversion %', `${m.conversionRatePct ?? 0}%`]),
    row(['Total Comments', m.commentsTotal ?? 0]),
    row(['Active Comments', m.activeComments ?? 0]),
    row(['Filtered / Moderated Comments', m.filteredComments ?? 0]),
    row(['Anonymous Comments', m.anonymousComments ?? 0]),
    row(['Unique Engaged Signed-In Users', m.uniqueEngagedUsers ?? 0]),
    '',
    row(['Daily Trend Timeline']),
    row([
      'Date',
      'Article Views',
      'Total Views',
      'New Votes',
      'Option Switches',
      'Total Votes',
      'Comments',
    ]),
    ...(detailData.timeline || []).map((t) =>
      row([
        t.date,
        t.articleViews ?? 0,
        t.totalViews ?? 0,
        t.newVotes ?? 0,
        t.switches ?? 0,
        t.totalVotes ?? 0,
        t.comments ?? 0,
      ])
    ),
    '',
    row(['Reader Locations (State)', 'Count', '%']),
    ...(detailData.viewerDemographics?.locations?.items || []).map((it) =>
      row([it.label, it.count, `${it.pct}%`])
    ),
    '',
    row(['Reader Cities', 'Count', '%']),
    ...(detailData.viewerDemographics?.cities?.items || []).map((it) =>
      row([it.label, it.count, `${it.pct}%`])
    ),
    '',
    row(['Reader Age Groups', 'Count', '%']),
    ...(detailData.viewerDemographics?.ageGroups?.items || []).map((it) =>
      row([it.label, it.count, `${it.pct}%`])
    ),
    '',
    row(['Reader Gender', 'Count', '%']),
    ...(detailData.viewerDemographics?.genders?.items || []).map((it) =>
      row([it.label, it.count, `${it.pct}%`])
    ),
  ];

  if (detailData.commentStances?.length > 0) {
    lines.push('', row(['Commenter Stance on Linked Poll', 'Count']));
    for (const st of detailData.commentStances) {
      lines.push(row([st.label, st.count]));
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = (a.slug || a._id || 'article').replace(/[^a-z0-9-_]/gi, '-');
  link.href = url;
  link.download = `publicsays-article-${safeSlug}-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function MiniBreakdownList({ title, icon: Icon, items = [] }) {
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
                  className="h-full rounded-full bg-brand"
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

export default function ArticleDeepDivePanel({
  totals = {},
  engagement = {},
  articlesList = [],
  filters = {},
  selectedArticleId = '',
  onSelectArticle,
}) {
  const { addToast } = useToast();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [exportingId, setExportingId] = useState('');

  const handleRowCsvDownload = async (e, articleId) => {
    e.stopPropagation();
    if (detail?.article?._id === articleId) {
      buildAndDownloadArticleCsv(detail);
      return;
    }
    setExportingId(articleId);
    try {
      const res = await api.analytics.article(articleId, {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
      buildAndDownloadArticleCsv(res);
    } catch (err) {
      addToast(err.message || 'Failed to export article CSV', 'warning');
    } finally {
      setExportingId('');
    }
  };

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return articlesList;
    return articlesList.filter(
      (a) =>
        (a.title || '').toLowerCase().includes(q) ||
        (a.categoryName || '').toLowerCase().includes(q) ||
        (a.status || '').toLowerCase().includes(q) ||
        (a.pollQuestion || '').toLowerCase().includes(q)
    );
  }, [articlesList, search]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedArticles = useMemo(
    () => filteredArticles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredArticles, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [search, articlesList.length]);

  useEffect(() => {
    if (!selectedArticleId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    api.analytics
      .article(selectedArticleId, {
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
  }, [selectedArticleId, filters.startDate, filters.endDate]);

  if (selectedArticleId) {
    return (
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectArticle?.('')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Articles
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                Article Analytics Deep-Dive
              </p>
              <h3 className="font-display font-bold text-lg sm:text-xl text-ink truncate">
                {detail?.article?.title ||
                  articlesList.find((a) => a._id === selectedArticleId)?.title ||
                  'Loading article…'}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="w-64 sm:w-72">
              <CustomSelect
                size="xs"
                value={selectedArticleId}
                onChange={(val) => onSelectArticle?.(val)}
                ariaLabel="Select article to inspect"
                options={articlesList.map((a) => ({ value: a._id, label: a.title }))}
              />
            </div>
            {detail?.article && (
              <>
                <button
                  type="button"
                  onClick={() => buildAndDownloadArticleCsv(detail)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Export Article CSV
                </button>
                <Link
                  to={`/article/${detail.article.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-border bg-surface text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Public Page
                </Link>
                <Link
                  to={`/admin/articles/${detail.article._id}/edit`}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-border bg-surface text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Link>
              </>
            )}
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-caption">Loading article analytics…</div>
        ) : !detail ? (
          <div className="p-8 text-center text-xs text-caption bg-surface rounded-xl border border-border">
            Unable to load analytics for this article.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Article Detail KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-brand" /> Views
                </p>
                <p className="font-display font-bold text-2xl text-ink mt-1 tabular-nums">
                  {detail.metrics.views}
                </p>
                <p className="text-[11px] text-caption">
                  {detail.article.cumulativeViews} cumulative
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <BarChart3 className="w-3.5 h-3.5 text-brand" /> Linked Poll Votes
                </p>
                <p className="font-display font-bold text-2xl text-brand-dark mt-1 tabular-nums">
                  {detail.metrics.pollVotes}
                </p>
                <p className="text-[11px] text-caption">
                  {detail.metrics.newVotes} new · {detail.metrics.switches} switch
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> Vote / View Rate
                </p>
                <p className="font-display font-bold text-2xl text-ink mt-1 tabular-nums">
                  {detail.metrics.conversionRatePct}%
                </p>
                <p className="text-[11px] text-caption">Reader-to-voter ratio</p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5 text-[#FF2F75]" /> Comments
                </p>
                <p className="font-display font-bold text-2xl text-ink mt-1 tabular-nums">
                  {detail.metrics.commentsTotal}
                </p>
                <p className="text-[11px] text-caption">
                  {detail.metrics.activeComments} active · {detail.metrics.anonymousComments} anon
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border">
                <p className="text-[11px] font-semibold uppercase text-caption flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#001A4D]" /> Engaged Users
                </p>
                <p className="font-display font-bold text-2xl text-ink mt-1 tabular-nums">
                  {detail.metrics.uniqueEngagedUsers}
                </p>
                <p className="text-[11px] text-caption">Unique signed-in readers</p>
              </div>
            </div>

            {/* Article Timeline */}
            <AnalyticsTimeCalendar
              timeline={detail.timeline}
              trendSummary={detail.trendSummary}
              calendar={null}
            />

            {/* Comment Stance Distribution + Viewer Demographics */}
            {detail.commentStances?.length > 0 && (
              <div className="border border-border rounded-xl p-4 bg-surface/50 space-y-2.5">
                <h4 className="font-display font-bold text-sm text-ink">
                  Commenter Stances on Linked Poll
                </h4>
                <div className="flex flex-wrap gap-2">
                  {detail.commentStances.map((st) => (
                    <span
                      key={st.label}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-border text-xs font-medium text-ink"
                    >
                      <span>{st.label}</span>
                      <strong className="text-brand-dark">{st.count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <MiniBreakdownList
                title="Reader Locations"
                icon={Globe}
                items={detail.viewerDemographics?.locations?.items || []}
              />
              <MiniBreakdownList
                title="Reader Age Groups"
                icon={Users}
                items={detail.viewerDemographics?.ageGroups?.items || []}
              />
              <MiniBreakdownList
                title="Reader Gender"
                icon={UserCheck}
                items={detail.viewerDemographics?.genders?.items || []}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Article KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-caption">
            Total Articles
          </p>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {totals.articles ?? 0}
          </p>
          <p className="text-xs text-muted">
            {totals.publishedArticles ?? 0} published · {totals.draftArticles ?? 0} draft ·{' '}
            {totals.scheduledArticles ?? 0} scheduled
          </p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-caption">
            Article Views (Filtered)
          </p>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {engagement.articleViews ?? 0}
          </p>
          <p className="text-xs text-muted">
            {engagement.cumulativeArticleViews ?? 0} all-time cumulative views
          </p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-caption">
            Comments Activity
          </p>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {engagement.commentsTotal ?? 0}
          </p>
          <p className="text-xs text-muted">
            {engagement.activeComments ?? 0} active · {engagement.moderatedComments ?? 0} moderated
          </p>
        </div>

        <div className="bg-white border border-brand-border rounded-xl p-4 space-y-1 bg-gradient-to-br from-white to-[#FFF0F5]">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-dark">
            Active Readers
          </p>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {engagement.activeViewers ?? 0}
          </p>
          <p className="text-xs text-muted">
            Signed-in viewers in current filter
          </p>
        </div>
      </div>

      {/* All Articles Paginated Table (Sorted by Recency) */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              <FileText className="w-5 h-5 text-brand" />
              All Articles ({filteredArticles.length})
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Sorted by most recent first. Click any article row to view its full analytics deep-dive.
            </p>
          </div>
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-caption absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        {pagedArticles.length === 0 ? (
          <div className="p-8 text-center text-xs text-caption bg-surface rounded-xl border border-border">
            No articles match the selected filters.
          </div>
        ) : (
          <div className="border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-border text-caption uppercase">
                <tr>
                  <th className="py-2.5 px-3.5">#</th>
                  <th className="py-2.5 px-3.5">Article</th>
                  <th className="py-2.5 px-3.5">Category</th>
                  <th className="py-2.5 px-3.5">Status</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Created</th>
                  <th className="py-2.5 px-3.5 text-right">Filtered Views</th>
                  <th className="py-2.5 px-3.5 text-right">All-Time Views</th>
                  <th className="py-2.5 px-3.5 text-right">Linked Poll Votes</th>
                  <th className="py-2.5 px-3.5 text-right">Comments</th>
                  <th className="py-2.5 px-3.5 text-right">CSV</th>
                  <th className="py-2.5 px-3.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedArticles.map((art, idx) => (
                  <tr
                    key={art._id}
                    onClick={() => onSelectArticle?.(art._id)}
                    className="cursor-pointer transition-colors hover:bg-brand-wash/35"
                  >
                    <td className="py-2.5 px-3.5 font-bold text-caption">
                      {(safePage - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="py-2.5 px-3.5 max-w-[260px]">
                      <p className="font-semibold text-ink truncate">{art.title}</p>
                      {art.pollQuestion && (
                        <p className="text-[11px] text-caption truncate">
                          Poll: {art.pollQuestion}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[11px] font-medium text-ink">
                        {art.categoryName}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-muted">{art.status}</td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap text-caption">
                      {art.createdAt
                        ? new Date(art.createdAt).toLocaleDateString(undefined, {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-bold text-ink tabular-nums">
                      {art.views}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {art.cumulativeViews}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-semibold text-brand-dark tabular-nums">
                      {art.pollVotes}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {art.commentsCount}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => handleRowCsvDownload(e, art._id)}
                        disabled={exportingId === art._id}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border bg-white text-[11px] font-semibold text-ink hover:border-brand hover:text-brand disabled:opacity-50"
                        title="Download article-level CSV"
                      >
                        <Download className="w-3 h-3" />
                        {exportingId === art._id ? '…' : 'CSV'}
                      </button>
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
          total={filteredArticles.length}
          limit={PAGE_SIZE}
          itemLabel="articles"
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
