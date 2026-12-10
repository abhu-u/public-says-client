import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  MessageSquare,
  Pencil,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import CustomSelect from '../CustomSelect';
import AnalyticsTimeCalendar from './AnalyticsTimeCalendar';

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
  popularArticles = [],
  allArticles = [],
  filters = {},
  selectedArticleId = '',
  onSelectArticle,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  const effectiveArticleId =
    selectedArticleId || popularArticles[0]?._id || allArticles[0]?._id || '';

  useEffect(() => {
    if (!effectiveArticleId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    api.analytics
      .article(effectiveArticleId, {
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
  }, [effectiveArticleId, filters.startDate, filters.endDate]);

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

        <div className="bg-white border border-brand-border rounded-xl p-4 space-y-1 bg-gradient-to-br from-white to-[#FFF7F2]">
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

      {/* Popular Articles Ranked List */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              <FileText className="w-5 h-5 text-brand" />
              Popular Articles (Filter-Based)
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Click any article row to inspect its daily view curve, reader demographics, comments, and linked poll conversion.
            </p>
          </div>
        </div>

        {popularArticles.length === 0 ? (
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
                  <th className="py-2.5 px-3.5 text-right">Filtered Views</th>
                  <th className="py-2.5 px-3.5 text-right">All-Time Views</th>
                  <th className="py-2.5 px-3.5 text-right">Linked Poll Votes</th>
                  <th className="py-2.5 px-3.5 text-right">Comments</th>
                  <th className="py-2.5 px-3.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {popularArticles.map((art, idx) => {
                  const isSelected = effectiveArticleId === art._id;
                  return (
                    <tr
                      key={art._id}
                      onClick={() => onSelectArticle?.(art._id)}
                      className={`cursor-pointer transition-colors hover:bg-surface/75 ${
                        isSelected ? 'bg-brand-wash/50' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3.5 font-bold text-caption">{idx + 1}</td>
                      <td className="py-2.5 px-3.5 max-w-[280px]">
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

      {/* Article Deep-Dive Inspector */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
              Article Analytics Deep-Dive
            </p>
            <h3 className="font-display font-bold text-lg sm:text-xl text-ink">
              {detail?.article?.title || 'Select an Article'}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-72 sm:w-80">
              <CustomSelect
                size="xs"
                value={effectiveArticleId}
                onChange={(val) => onSelectArticle?.(val)}
                ariaLabel="Select article to inspect"
                options={allArticles.map((a) => ({ value: a._id, label: a.title }))}
              />
            </div>
            {detail?.article && (
              <>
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
            Choose an article above to inspect its full performance.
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
    </div>
  );
}
