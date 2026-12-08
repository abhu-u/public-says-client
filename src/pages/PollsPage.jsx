import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  FileText,
  RotateCcw,
  Calendar,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import CustomSelect from '../components/CustomSelect';

const LIMIT = 10;

const POLL_STATUS_BADGES = {
  Active: 'bg-brand-wash text-brand-dark',
  Draft: 'bg-surface text-muted border border-border',
  Closed: 'bg-accent/15 text-ink',
};

export default function PollsPage() {
  const { addToast } = useToast();
  const [polls, setPolls] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [revealMode, setRevealMode] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const effectiveLimit = search.trim() ? 100 : LIMIT;

  useEffect(() => {
    setPage(1);
  }, [search, status, revealMode]);

  const fetchPolls = async () => {
    try {
      setLoading(true);
      const res = await api.polls.list({
        page,
        limit: effectiveLimit,
        search: search.trim(),
        status,
        revealMode,
      });
      setPolls(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchPolls, 200);
    return () => clearTimeout(timer);
  }, [page, search, status, revealMode]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await api.polls.remove(deleteTarget._id);
      setPolls((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      addToast('Poll deleted and unlinked from articles');
      setDeleteTarget(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = search || status || revealMode;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            Manage Polls
          </h1>
          <p className="text-sm text-muted mt-1">
            Create standalone polls, configure voting &amp; answer reveals, and link them across articles.
          </p>
        </div>

        <Link
          to="/admin/polls/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#FF5A00] bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75] text-white shadow-[0_8px_20px_-6px_rgba(255,90,0,0.45)] hover:opacity-95 text-sm font-semibold transition-opacity shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create Poll
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="bg-surface border border-border rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search polls by question, option, article, or event..."
              className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
            />
          </div>

          <CustomSelect
            value={status}
            onChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
            ariaLabel="Filter polls by status"
            options={[
              { value: '', label: 'All Status' },
              { value: 'Active', label: 'Active' },
              { value: 'Draft', label: 'Draft' },
              { value: 'Closed', label: 'Closed' },
            ]}
          />

          <CustomSelect
            value={revealMode}
            onChange={(val) => {
              setRevealMode(val);
              setPage(1);
            }}
            ariaLabel="Filter polls by answer mode"
            options={[
              { value: '', label: 'All Answer Modes' },
              { value: 'none', label: 'No Correct Answer' },
              { value: 'immediate', label: 'Immediate Reveal' },
              { value: 'scheduled', label: 'Scheduled Reveal' },
            ]}
          />
        </div>

        {hasFilters && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatus('');
                setRevealMode('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Polls Table / List */}
      <div className="bg-white border border-border rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-caption">Loading polls...</div>
        ) : polls.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display font-semibold text-lg text-ink">No polls found</p>
            <p className="text-sm text-caption mt-1">
              Create your first poll to link with editorial articles.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile / Tablet responsive cards (< lg) */}
            <div className="lg:hidden divide-y divide-border">
              {polls.map((poll) => {
                const evList =
                  poll.linkedEvents?.length > 0
                    ? poll.linkedEvents
                    : poll.linkedEvent
                      ? [poll.linkedEvent]
                      : [];
                return (
                  <div key={poll._id} className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        to={`/admin/polls/${poll._id}/edit`}
                        className="font-display font-semibold text-base text-ink hover:text-brand transition-colors leading-snug"
                      >
                        {poll.question}
                      </Link>
                      <div className="flex items-center gap-1 shrink-0">
                        <Link
                          to={`/admin/polls/${poll._id}/edit`}
                          className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                          title="Edit poll"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(poll)}
                          className="p-2 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                          title="Delete poll"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {poll.options?.map((opt) => {
                        const isCorrect =
                          poll.correctAnswerConfig?.revealMode !== 'none' &&
                          String(poll.correctAnswerConfig?.correctOptionId) === String(opt._id);
                        return (
                          <span
                            key={opt._id}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs ${
                              isCorrect
                                ? 'bg-brand-wash text-brand-dark font-semibold border border-brand-border'
                                : 'bg-surface text-muted border border-border'
                            }`}
                          >
                            {isCorrect && <CheckCircle2 className="w-3 h-3 text-brand" />}
                            {opt.text}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted pt-1">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          POLL_STATUS_BADGES[poll.status] || POLL_STATUS_BADGES.Active
                        }`}
                      >
                        {poll.status}
                      </span>
                      <span>
                        <strong className="text-ink">{poll.totalVotes ?? 0}</strong>{' '}
                        vote{poll.totalVotes === 1 ? '' : 's'}
                      </span>
                      <span>
                        Results:{' '}
                        <strong className="text-ink">
                          {poll.votingSettings?.resultsVisibility === 'never'
                            ? 'Never'
                            : poll.votingSettings?.resultsVisibility === 'scheduled'
                              ? 'Scheduled'
                              : poll.votingSettings?.resultsVisibility === 'after_close' ||
                                  poll.votingSettings?.showResultsImmediately === false
                                ? 'After Close'
                                : 'Immediate'}
                        </strong>
                      </span>
                    </div>

                    {(poll.linkedArticles?.length > 0 || evList.length > 0) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                        {poll.linkedArticles?.length > 0 && (
                          <div className="space-y-1 min-w-0">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-caption">
                              Articles
                            </span>
                            {poll.linkedArticles.map((art) => (
                              <Link
                                key={art._id}
                                to={`/admin/articles/${art._id}/edit`}
                                className="flex items-center gap-1.5 font-medium text-brand-dark hover:underline min-w-0"
                              >
                                <FileText className="w-3.5 h-3.5 shrink-0 text-brand" />
                                <span className="truncate">{art.title}</span>
                              </Link>
                            ))}
                          </div>
                        )}
                        {evList.length > 0 && (
                          <div className="space-y-1 min-w-0">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-caption">
                              Linked Events
                            </span>
                            {evList.map((ev) => (
                              <Link
                                key={ev._id}
                                to={ev.slug ? `/event/${ev.slug}` : '/admin/events'}
                                target={ev.slug ? '_blank' : undefined}
                                rel={ev.slug ? 'noopener noreferrer' : undefined}
                                className="flex items-center gap-1.5 font-medium text-ink hover:text-brand min-w-0"
                              >
                                <Calendar className="w-3.5 h-3.5 shrink-0 text-brand" />
                                <span className="truncate">{ev.name}</span>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop table (lg+, no horizontal scroll) */}
            <div className="hidden lg:block overflow-hidden">
              <table className="w-full table-fixed text-left border-collapse">
                <thead>
                  <tr className="bg-surface border-b border-border text-xs font-semibold uppercase tracking-wider text-caption">
                    <th className="py-3.5 px-4 w-[32%]">Poll Question &amp; Options</th>
                    <th className="py-3.5 px-3 w-[18%]">Associated Articles</th>
                    <th className="py-3.5 px-3 w-[17%]">Linked Events</th>
                    <th className="py-3.5 px-3 w-[14%]">Configuration</th>
                    <th className="py-3.5 px-3 w-[11%]">Status</th>
                    <th className="py-3.5 px-4 w-[8%] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {polls.map((poll) => {
                    const evList =
                      poll.linkedEvents?.length > 0
                        ? poll.linkedEvents
                        : poll.linkedEvent
                          ? [poll.linkedEvent]
                          : [];
                    return (
                      <tr key={poll._id} className="hover:bg-surface/60 transition-colors align-top">
                        <td className="py-4 px-4 min-w-0">
                          <Link
                            to={`/admin/polls/${poll._id}/edit`}
                            className="font-display font-semibold text-ink hover:text-brand transition-colors block break-words"
                          >
                            {poll.question}
                          </Link>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {poll.options?.map((opt) => {
                              const isCorrect =
                                poll.correctAnswerConfig?.revealMode !== 'none' &&
                                String(poll.correctAnswerConfig?.correctOptionId) ===
                                  String(opt._id);
                              return (
                                <span
                                  key={opt._id}
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs max-w-full ${
                                    isCorrect
                                      ? 'bg-brand-wash text-brand-dark font-semibold border border-brand-border'
                                      : 'bg-surface text-muted border border-border'
                                  }`}
                                >
                                  {isCorrect && <CheckCircle2 className="w-3 h-3 text-brand shrink-0" />}
                                  <span className="break-words">{opt.text}</span>
                                </span>
                              );
                            })}
                          </div>
                        </td>

                        <td className="py-4 px-3 min-w-0">
                          {poll.linkedArticles?.length > 0 ? (
                            <div className="flex flex-col gap-1.5 min-w-0">
                              {poll.linkedArticles.map((art) => (
                                <Link
                                  key={art._id}
                                  to={`/admin/articles/${art._id}/edit`}
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-dark hover:underline min-w-0"
                                >
                                  <FileText className="w-3.5 h-3.5 shrink-0 text-brand" />
                                  <span className="truncate">{art.title}</span>
                                </Link>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-caption">Not linked yet</span>
                          )}
                        </td>

                        {/* Linked Events column */}
                        <td className="py-4 px-3 min-w-0">
                          {evList.length > 0 ? (
                            <div className="flex flex-col gap-2 min-w-0">
                              {evList.map((ev) => (
                                <Link
                                  key={ev._id}
                                  to={ev.slug ? `/event/${ev.slug}` : '/admin/events'}
                                  target={ev.slug ? '_blank' : undefined}
                                  rel={ev.slug ? 'noopener noreferrer' : undefined}
                                  className="flex items-start gap-2 group min-w-0"
                                  title="Open event page"
                                >
                                  <div className="w-6 h-6 rounded-sm bg-brand-wash flex items-center justify-center shrink-0 mt-0.5">
                                    <Calendar className="w-3.5 h-3.5 text-brand" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-ink group-hover:text-brand transition-colors truncate">
                                      {ev.name}
                                    </p>
                                    {ev.eventDate && (
                                      <p className="text-[11px] text-caption mt-0.5">
                                        {new Date(ev.eventDate).toLocaleDateString(
                                          undefined,
                                          { day: 'numeric', month: 'short', year: 'numeric' }
                                        )}
                                      </p>
                                    )}
                                  </div>
                                </Link>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-caption">—</span>
                          )}
                        </td>

                    <td className="py-4 px-3 text-xs text-muted space-y-1 min-w-0 break-words">
                      <div>
                        Results:{' '}
                        <span className="font-semibold text-ink">
                          {poll.votingSettings?.resultsVisibility === 'never'
                            ? 'Never'
                            : poll.votingSettings?.resultsVisibility === 'scheduled'
                              ? 'Scheduled'
                              : poll.votingSettings?.resultsVisibility === 'after_close' ||
                                  poll.votingSettings?.showResultsImmediately === false
                                ? 'After Close'
                                : 'Immediate'}
                        </span>
                      </div>
                      <div>
                        Answer:{' '}
                        <span className="font-semibold text-ink capitalize">
                          {poll.correctAnswerConfig?.revealMode || 'none'}
                        </span>
                      </div>
                      {poll.votingSettings?.chartsDisabled ? (
                        <div>
                          Charts: <span className="font-semibold text-ink">Disabled</span>
                        </div>
                      ) : poll.votingSettings?.minVotesToShowCharts > 0 ? (
                        <div>
                          Min votes:{' '}
                          <span className="font-semibold text-ink">
                            {poll.votingSettings.minVotesToShowCharts}
                          </span>
                        </div>
                      ) : null}
                      {poll.votingSettings?.closesAt && (
                        <div className="inline-flex items-center gap-1 text-caption">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>
                            Closes {new Date(poll.votingSettings.closesAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-3 min-w-0">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          POLL_STATUS_BADGES[poll.status] || POLL_STATUS_BADGES.Active
                        }`}
                      >
                        {poll.status}
                      </span>
                      <div className="text-[11px] text-caption mt-1">
                        {poll.totalVotes ?? 0} vote{poll.totalVotes === 1 ? '' : 's'}
                      </div>
                      <div className="text-[11px] text-caption mt-0.5">
                        {new Date(poll.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/admin/polls/${poll._id}/edit`}
                          className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                          title="Edit poll"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(poll)}
                          className="p-2 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                          title="Delete poll"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        limit={effectiveLimit}
        onPageChange={setPage}
        itemLabel="polls"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Poll"
        description={`Are you sure you want to delete "${deleteTarget?.question}"? ${
          deleteTarget?.linkedArticles?.length
            ? `It will be unlinked from ${deleteTarget.linkedArticles.length} article(s).`
            : ''
        }`}
        confirmLabel="Delete Poll"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}

