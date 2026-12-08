import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  BarChart3,
  Image as ImageIcon,
  RotateCcw,
  ExternalLink,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import CustomSelect from '../components/CustomSelect';
import ModalPortal from '../components/ModalPortal';

const LIMIT = 10;

const STATUS_BADGES = {
  Published: 'bg-brand-wash text-brand-dark',
  Draft: 'bg-surface text-muted border border-border',
  Scheduled: 'bg-accent/15 text-ink',
};

export default function ArticlesPage() {
  const { addToast } = useToast();
  const [articles, setArticles] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tag, setTag] = useState('');
  const [status, setStatus] = useState('');
  const [hasPoll, setHasPoll] = useState('');

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Audience Insights modal
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsData, setInsightsData] = useState(null);

  const openAudienceInsights = async (article) => {
    setInsightsOpen(true);
    setInsightsLoading(true);
    setInsightsData(null);
    try {
      const data = await api.analytics.article(article._id);
      setInsightsData(data);
    } catch (err) {
      addToast(err.message, 'warning');
      setInsightsOpen(false);
    } finally {
      setInsightsLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([api.categories.list(), api.articles.tags()])
      .then(([cats, tgs]) => {
        setCategories(cats);
        setTags(tgs);
      })
      .catch(() => {});
  }, []);

  const effectiveLimit = search.trim() ? 100 : LIMIT;

  useEffect(() => {
    setPage(1);
  }, [search, categoryId, tag, status, hasPoll]);

  const fetchArticles = async () => {
    try {
      setLoading(true);
      const res = await api.articles.list({
        page,
        limit: effectiveLimit,
        search: search.trim(),
        categoryId,
        tag,
        status,
        hasPoll,
      });
      setArticles(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchArticles, 200);
    return () => clearTimeout(timer);
  }, [page, search, categoryId, tag, status, hasPoll]);

  const resetFilters = () => {
    setSearch('');
    setCategoryId('');
    setTag('');
    setStatus('');
    setHasPoll('');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await api.articles.remove(deleteTarget._id);
      setArticles((prev) => prev.filter((a) => a._id !== deleteTarget._id));
      addToast('Article deleted');
      setDeleteTarget(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = search || categoryId || tag || status || hasPoll;

  return (
    <div className="space-y-6">
      {/* Header with prominent Create Article button on the right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            Manage Articles
          </h1>
          <p className="text-sm text-muted mt-1">
            Create, format, and link interactive polls to your editorial stories.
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

      {/* Search & Metadata Filters */}
      <div className="bg-surface border border-border rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search articles by title, poll question, excerpt, or tag..."
              className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
            />
          </div>

          <CustomSelect
            value={categoryId}
            onChange={setCategoryId}
            ariaLabel="Filter by category"
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map((c) => ({ value: c._id, label: c.name })),
            ]}
          />

          <CustomSelect
            value={tag}
            onChange={setTag}
            ariaLabel="Filter by tag"
            options={[
              { value: '', label: 'All Tags' },
              ...tags.map((t) => ({ value: t, label: `#${t}` })),
            ]}
          />

          <div className="flex gap-2">
            <CustomSelect
              value={status}
              onChange={setStatus}
              className="flex-1"
              ariaLabel="Filter by status"
              options={[
                { value: '', label: 'All Status' },
                { value: 'Published', label: 'Published' },
                { value: 'Draft', label: 'Draft' },
                { value: 'Scheduled', label: 'Scheduled' },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-caption">Poll link:</span>
            {[
              { value: '', label: 'All' },
              { value: 'true', label: 'With Poll' },
              { value: 'false', label: 'No Poll' },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setHasPoll(opt.value)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  hasPoll === opt.value
                    ? 'bg-brand text-white'
                    : 'bg-white border border-border text-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Article Table */}
      <div className="bg-white border border-border rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-caption">Loading articles...</div>
        ) : articles.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display font-semibold text-lg text-ink">No articles found</p>
            <p className="text-sm text-caption mt-1">
              {hasActiveFilters
                ? 'Try adjusting your search or filters.'
                : 'Create your first article to get started.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface border-b border-border text-xs font-semibold uppercase tracking-wider text-caption">
                  <th className="py-3.5 px-5">Title</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Tags</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Created</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {articles.map((article) => (
                  <tr
                    key={article._id}
                    className="hover:bg-surface/60 transition-colors"
                  >
                    <td className="py-4 px-5 max-w-md">
                      <div className="flex items-start gap-3">
                        {article.featuredImage ? (
                          <img
                            src={article.featuredImage}
                            alt=""
                            className="w-12 h-10 rounded-sm object-cover border border-border shrink-0 bg-surface"
                          />
                        ) : (
                          <div className="w-12 h-10 rounded-sm bg-surface border border-border flex items-center justify-center text-caption shrink-0">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <Link
                            to={`/admin/articles/${article._id}/edit`}
                            className="font-display font-semibold text-ink hover:text-brand transition-colors line-clamp-1"
                          >
                            {article.title}
                          </Link>
                          {article.pollId ? (
                            <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[11px] font-medium max-w-xs truncate">
                              <BarChart3 className="w-3 h-3 shrink-0" />
                              <span className="truncate">{article.pollId.question}</span>
                            </div>
                          ) : (
                            <p className="text-xs text-caption mt-0.5 line-clamp-1">
                              {article.excerpt || 'No poll linked'}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-full bg-surface border border-border text-xs font-medium text-ink">
                        {article.categoryId?.name || 'Uncategorized'}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {article.tags?.length ? (
                          article.tags.slice(0, 3).map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded-full bg-surface text-[11px] text-muted"
                            >
                              #{t}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-caption">—</span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          STATUS_BADGES[article.status] || STATUS_BADGES.Draft
                        }`}
                      >
                        {article.status}
                      </span>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-xs text-caption">
                      {new Date(article.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="py-4 px-5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        {article.slug && (
                          <Link
                            to={`/article/${article.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                            title="Open public article page"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openAudienceInsights(article)}
                          className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                          title="Audience Insights"
                        >
                          <Users className="w-4 h-4" />
                        </button>
                        <Link
                          to={`/admin/articles/${article._id}/edit`}
                          className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                          title="Edit article"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(article)}
                          className="p-2 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                          title="Delete article"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        limit={effectiveLimit}
        onPageChange={setPage}
        itemLabel="articles"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Article"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? Any linked poll will remain available in Manage Polls.`}
        confirmLabel="Delete Article"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      {insightsOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-xl text-ink flex items-center gap-2">
                    <Users className="w-5 h-5 text-brand" />
                    Article Audience Insights
                  </h2>
                  {insightsData?.article && (
                    <p className="text-xs text-muted mt-0.5 line-clamp-1">
                      {insightsData.article.title}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInsightsOpen(false)}
                  className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {insightsLoading ? (
                <p className="py-8 text-center text-sm text-caption">Loading audience insights…</p>
              ) : insightsData ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-md bg-surface border border-border">
                      <p className="text-[11px] text-caption">Views</p>
                      <p className="font-display font-bold text-xl text-ink">
                        {insightsData.engagement?.views ?? 0}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-border">
                      <p className="text-[11px] text-caption">Poll Votes</p>
                      <p className="font-display font-bold text-xl text-ink">
                        {insightsData.engagement?.pollVotes ?? 0}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-border">
                      <p className="text-[11px] text-caption">Comments</p>
                      <p className="font-display font-bold text-xl text-ink">
                        {insightsData.engagement?.comments ?? 0}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-border">
                      <p className="text-[11px] text-caption">Engaged Users</p>
                      <p className="font-display font-bold text-xl text-ink">
                        {insightsData.engagement?.uniqueEngagedUsers ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { label: 'Geographic Location', data: insightsData.audience?.location },
                      { label: 'Age Groups', data: insightsData.audience?.ageGroup },
                      { label: 'Gender Distribution', data: insightsData.audience?.gender },
                    ].map((group) => (
                      <div key={group.label} className="p-3.5 rounded-md bg-surface border border-border space-y-2">
                        <p className="text-xs font-bold text-ink">{group.label}</p>
                        {(group.data?.breakdown || []).length === 0 ? (
                          <p className="text-xs text-caption">No engaged users yet.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {group.data.breakdown.map((row) => (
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
                        )}
                      </div>
                    ))}
                  </div>

                  <p className="text-[11px] text-caption bg-brand-wash/60 border border-brand-border rounded-md p-3">
                    {insightsData.dataNote}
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

