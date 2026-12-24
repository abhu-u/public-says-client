import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Search,
  Trash2,
  Plus,
  ExternalLink,
  Ban,
  MessageSquareOff,
  Sparkles,
  RotateCcw,
  User,
  Clock,
  Flag,
  Check,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import CustomSelect from '../components/CustomSelect';

const COMMENT_LIMIT = 10;
const WORD_LIMIT = 30;

const LANG_LABELS = {
  en: 'English',
  hi: 'Hindi',
  other: 'Other',
};

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return `${d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })} · ${d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export default function ModerationPage() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('comments'); // 'comments' | 'blacklist'

  /* ─── Moderated Comments state ─── */
  const [comments, setComments] = useState([]);
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [commentsTotalPages, setCommentsTotalPages] = useState(1);
  const [commentsPage, setCommentsPage] = useState(1);
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentSearch, setCommentSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteRecordTarget, setDeleteRecordTarget] = useState(null);
  const [deletingRecord, setDeletingRecord] = useState(false);

  /* ─── Blacklist state ─── */
  const [words, setWords] = useState([]);
  const [wordsTotal, setWordsTotal] = useState(0);
  const [wordsTotalPages, setWordsTotalPages] = useState(1);
  const [wordsPage, setWordsPage] = useState(1);
  const [loadingWords, setLoadingWords] = useState(true);
  const [newWord, setNewWord] = useState('');
  const [newLang, setNewLang] = useState('en');
  const [addingWord, setAddingWord] = useState(false);
  const [loadingPresets, setLoadingPresets] = useState(false);
  const [wordSearch, setWordSearch] = useState('');
  const [langFilter, setLangFilter] = useState('');

  /* ─── Abuse Reports state ─── */
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);

  const fetchReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const data = await api.moderation.listReports();
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleReportAction = async (rep, action) => {
    try {
      const updated = await api.moderation.updateReportStatus(rep._id, { action });
      setReports((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      if (action === 'remove') {
        addToast(
          rep.targetType === 'comment'
            ? 'Reported comment removed from public view'
            : 'Reported article moved to Draft'
        );
        if (rep.targetType === 'comment') fetchComments();
      } else {
        addToast('Content kept live — report closed');
      }
    } catch (err) {
      addToast(err.message, 'warning');
    }
  };

  const effectiveCommentsLimit = commentSearch.trim() ? 100 : COMMENT_LIMIT;
  const effectiveWordsLimit = wordSearch.trim() ? 100 : WORD_LIMIT;

  useEffect(() => { setCommentsPage(1); }, [commentSearch, typeFilter, statusFilter]);
  useEffect(() => { setWordsPage(1); }, [wordSearch, langFilter]);

  /* ─── Fetch Moderated Comments ─── */
  const fetchComments = useCallback(async () => {
    setLoadingComments(true);
    try {
      const res = await api.moderation.listModeratedComments({
        page: commentsPage,
        limit: effectiveCommentsLimit,
        search: commentSearch.trim(),
        type: typeFilter,
        status: statusFilter,
      });
      setComments(res.items || []);
      setCommentsTotal(res.total || 0);
      setCommentsTotalPages(res.totalPages || 1);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoadingComments(false);
    }
  }, [commentsPage, commentSearch, typeFilter, statusFilter, effectiveCommentsLimit]);

  useEffect(() => {
    const t = setTimeout(fetchComments, 200);
    return () => clearTimeout(t);
  }, [fetchComments]);

  /* ─── Fetch Blacklisted Words ─── */
  const fetchWords = useCallback(async () => {
    setLoadingWords(true);
    try {
      const res = await api.moderation.listBlacklist({
        page: wordsPage,
        limit: effectiveWordsLimit,
        search: wordSearch.trim(),
        language: langFilter,
      });
      setWords(res.items || []);
      setWordsTotal(res.total || 0);
      setWordsTotalPages(res.totalPages || 1);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoadingWords(false);
    }
  }, [wordsPage, wordSearch, langFilter, effectiveWordsLimit]);

  useEffect(() => {
    const t = setTimeout(fetchWords, 200);
    return () => clearTimeout(t);
  }, [fetchWords]);

  /* ─── Handlers ─── */
  const handleAddWord = async (e) => {
    e.preventDefault();
    if (!newWord.trim()) return;
    setAddingWord(true);
    try {
      const created = await api.moderation.addBlacklistWord({
        word: newWord.trim(),
        language: newLang,
      });
      setWords((prev) => [created, ...prev]);
      setNewWord('');
      addToast(`Added "${created.word}" to blacklist`);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setAddingWord(false);
    }
  };

  const handleLoadPresets = async () => {
    setLoadingPresets(true);
    try {
      const res = await api.moderation.loadPresetWords();
      setWords(res.words || []);
      addToast(
        res.added > 0
          ? `Loaded ${res.added} preset word${res.added === 1 ? '' : 's'}`
          : 'All preset words are already in your list'
      );
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoadingPresets(false);
    }
  };

  const handleDeleteWord = async (wordDoc) => {
    try {
      await api.moderation.removeBlacklistWord(wordDoc._id);
      setWords((prev) => prev.filter((w) => w._id !== wordDoc._id));
      addToast(`Removed "${wordDoc.word}" from blacklist`);
    } catch (err) {
      addToast(err.message, 'warning');
    }
  };

  const handleConfirmDeleteRecord = async () => {
    if (!deleteRecordTarget) return;
    setDeletingRecord(true);
    try {
      await api.moderation.deleteModerationRecord(deleteRecordTarget._id);
      setComments((prev) => prev.filter((c) => c._id !== deleteRecordTarget._id));
      addToast('Moderation record permanently deleted');
      setDeleteRecordTarget(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setDeletingRecord(false);
    }
  };

  const hasCommentFilters = commentSearch || typeFilter || statusFilter;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            Moderation
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage blacklisted words in multiple languages and review automatically filtered or manually removed comments.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="inline-flex p-1 rounded-md bg-surface border border-border shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('comments')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-sm text-xs font-semibold transition-colors ${activeTab === 'comments'
              ? 'bg-brand text-white'
              : 'text-muted hover:text-ink'
              }`}
          >
            <MessageSquareOff className="w-3.5 h-3.5" />
            Moderated Comments
            {comments.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'comments'
                  ? 'bg-white/20 text-white'
                  : 'bg-brand-wash text-brand-dark'
                  }`}
              >
                {comments.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('blacklist')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-sm text-xs font-semibold transition-colors ${activeTab === 'blacklist'
              ? 'bg-brand text-white'
              : 'text-muted hover:text-ink'
              }`}
          >
            <Ban className="w-3.5 h-3.5" />
            Blacklisted Words
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'blacklist'
                ? 'bg-white/20 text-white'
                : 'bg-brand-wash text-brand-dark'
                }`}
            >
              {words.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-sm text-xs font-semibold transition-colors ${activeTab === 'reports'
              ? 'bg-brand text-white'
              : 'text-muted hover:text-ink'
              }`}
          >
            <Flag className="w-3.5 h-3.5" />
            Abuse Reports
            {reports.filter((r) => r.status === 'pending').length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'reports'
                  ? 'bg-white/20 text-white'
                  : 'bg-accent/20 text-ink'
                  }`}
              >
                {reports.filter((r) => r.status === 'pending').length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ─── TAB 1: MODERATED COMMENTS ─── */}
      {activeTab === 'comments' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={commentSearch}
                  onChange={(e) => setCommentSearch(e.target.value)}
                  placeholder="Search comments, users, or matched words…"
                  className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                />
              </div>

              <CustomSelect
                value={typeFilter}
                onChange={setTypeFilter}
                ariaLabel="Filter by moderation type"
                options={[
                  { value: '', label: 'All Moderation Types' },
                  { value: 'automatic', label: 'Automatic' },
                  { value: 'manual', label: 'Manual' },
                ]}
              />

              <CustomSelect
                value={statusFilter}
                onChange={setStatusFilter}
                ariaLabel="Filter by status"
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'auto_filtered', label: 'Filtered' },
                  { value: 'admin_removed', label: 'Removed' },
                ]}
              />
            </div>

            {hasCommentFilters && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setCommentSearch('');
                    setTypeFilter('');
                    setStatusFilter('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset filters
                </button>
              </div>
            )}
          </div>

          {/* Table */}
          {loadingComments ? (
            <div className="bg-surface border border-border rounded-lg p-10 text-center text-sm text-caption">
              Loading moderation records…
            </div>
          ) : comments.length === 0 ? (
            <div className="bg-surface border border-border rounded-lg p-12 text-center">
              <div className="w-12 h-12 rounded-md bg-brand-wash text-brand flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="font-display font-semibold text-lg text-ink">
                No Moderated Comments
              </h2>
              <p className="text-sm text-caption mt-1 max-w-md mx-auto">
                {hasCommentFilters
                  ? 'No moderated comments match your current filters.'
                  : 'Comments automatically filtered by your blacklist or manually removed by an administrator will appear here.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-caption">
                      <th className="py-3.5 px-5">Article</th>
                      <th className="py-3.5 px-4">Article Link</th>
                      <th className="py-3.5 px-4">Comment</th>
                      <th className="py-3.5 px-4">User</th>
                      <th className="py-3.5 px-4">Date &amp; Time</th>
                      <th className="py-3.5 px-4">Moderation Type</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {comments.map((item) => {
                      const isAutomatic = item.moderationType === 'automatic';
                      return (
                        <tr key={item._id} className="hover:bg-surface/60 transition-colors align-top">
                          <td className="py-4 px-5 max-w-[200px]">
                            <p className="font-display font-semibold text-ink line-clamp-2">
                              {item.articleId?.title || 'Deleted Article'}
                            </p>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            {item.articleId?._id ? (
                              <Link
                                to={`/admin/articles/${item.articleId._id}/edit`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-brand-wash text-brand-dark text-xs font-semibold hover:underline"
                              >
                                View Article
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            ) : (
                              <span className="text-xs text-caption">Unavailable</span>
                            )}
                          </td>

                          <td className="py-4 px-4 max-w-sm">
                            <p className="text-ink text-sm leading-relaxed whitespace-pre-wrap break-words">
                              {item.content}
                            </p>
                            {item.matchedWords?.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                <span className="text-[11px] text-caption">Matched:</span>
                                {item.matchedWords.map((w, i) => (
                                  <span
                                    key={i}
                                    className="px-2 py-0.5 rounded-full bg-accent/15 text-ink text-[11px] font-semibold"
                                  >
                                    {w}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                              <User className="w-3.5 h-3.5 text-caption" />
                              {item.authorName}
                            </span>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap text-xs text-muted space-y-1">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-caption" />
                              <span>Posted: {formatDateTime(item.createdAt)}</span>
                            </div>
                            {item.moderatedAt && (
                              <div className="text-[11px] text-caption">
                                Moderated: {formatDateTime(item.moderatedAt)}
                              </div>
                            )}
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${isAutomatic
                                ? 'bg-brand-wash text-brand-dark border border-brand-border'
                                : 'bg-surface text-ink border border-border'
                                }`}
                            >
                              {isAutomatic ? 'Automatic' : 'Manual'}
                            </span>
                            {!isAutomatic && item.moderatedBy && (
                              <p className="text-[11px] text-caption mt-1">
                                By {item.moderatedBy}
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${item.moderationStatus === 'auto_filtered'
                                ? 'bg-accent/15 text-ink'
                                : 'bg-surface text-muted border border-border'
                                }`}
                            >
                              {item.moderationStatus === 'auto_filtered' ? 'Filtered' : 'Removed'}
                            </span>
                          </td>

                          <td className="py-4 px-5 whitespace-nowrap text-right">
                            <button
                              type="button"
                              onClick={() => setDeleteRecordTarget(item)}
                              title="Permanently delete moderation record"
                              className="p-2 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Pagination
            page={commentsPage}
            totalPages={commentsTotalPages}
            total={commentsTotal}
            limit={effectiveCommentsLimit}
            onPageChange={setCommentsPage}
            itemLabel="moderated comments"
          />
        </div>
      )}

      {/* ─── TAB 2: BLACKLISTED WORDS ─── */}
      {activeTab === 'blacklist' && (
        <div className="space-y-5">
          {/* Add Word Card */}
          <div className="bg-white border border-border rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-semibold text-lg text-ink">
                  Add Blacklisted Word
                </h2>
                <p className="text-xs text-caption mt-0.5">
                  Complete-word matching is applied automatically to incoming article comments across English, Hindi, and other languages.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadPresets}
                disabled={loadingPresets}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-wash border border-brand-border text-brand-dark hover:bg-brand-wash/80 text-xs font-semibold transition-colors shrink-0 disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {loadingPresets ? 'Loading…' : 'Load Preset Words (EN & HI)'}
              </button>
            </div>

            <form onSubmit={handleAddWord} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Enter word in English or Hindi (e.g., spam, फर्जी)…"
                className="flex-1 px-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
              />
              <CustomSelect
                value={newLang}
                onChange={setNewLang}
                className="sm:w-40"
                ariaLabel="Word language"
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'hi', label: 'Hindi (हिन्दी)' },
                  { value: 'other', label: 'Other' },
                ]}
              />
              <button
                type="submit"
                disabled={addingWord || !newWord.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {addingWord ? 'Adding…' : 'Add Word'}
              </button>
            </form>
          </div>

          {/* Search & Language Filter */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={wordSearch}
                  onChange={(e) => {
                    setWordSearch(e.target.value);
                    setWordsPage(1);
                  }}
                  placeholder="Search blacklisted words…"
                  className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                />
              </div>

              <CustomSelect
                value={langFilter}
                onChange={setLangFilter}
                ariaLabel="Filter words by language"
                options={[
                  { value: '', label: 'All Languages' },
                  { value: 'en', label: 'English' },
                  { value: 'hi', label: 'Hindi' },
                  { value: 'other', label: 'Other' },
                ]}
              />
            </div>
          </div>

          {/* Words List */}
          {loadingWords ? (
            <div className="bg-surface border border-border rounded-lg p-10 text-center text-sm text-caption">
              Loading blacklisted words…
            </div>
          ) : words.length === 0 ? (
            <div className="bg-surface border border-border rounded-lg p-12 text-center">
              <div className="w-12 h-12 rounded-md bg-brand-wash text-brand flex items-center justify-center mx-auto mb-4">
                <Ban className="w-6 h-6" />
              </div>
              <p className="font-display font-semibold text-lg text-ink">
                No blacklisted words yet
              </p>
              <p className="text-sm text-caption mt-1 max-w-md mx-auto">
                Add words individually above or click &ldquo;Load Preset Words&rdquo; to start with common English and Hindi terms.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-border rounded-lg p-5">
              <div className="flex flex-wrap gap-2.5">
                {words.map((item) => (
                  <div
                    key={item._id}
                    className="inline-flex items-center gap-2 pl-3.5 pr-2 py-2 rounded-full bg-surface border border-border text-sm text-ink"
                  >
                    <span className="font-medium">{item.word}</span>
                    <span className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-semibold uppercase">
                      {LANG_LABELS[item.language] || item.language}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteWord(item)}
                      title={`Delete "${item.word}"`}
                      className="p-1 rounded-full text-caption hover:text-ink hover:bg-white transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Pagination
            page={wordsPage}
            totalPages={wordsTotalPages}
            total={wordsTotal}
            limit={effectiveWordsLimit}
            onPageChange={setWordsPage}
            itemLabel="blacklisted words"
          />
        </div>
      )}

      {/* ─── TAB 3: ABUSE REPORTS ─── */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          {loadingReports ? (
            <div className="bg-surface border border-border rounded-lg p-10 text-center text-sm text-caption">
              Loading abuse reports…
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-surface border border-border rounded-lg p-12 text-center">
              <div className="w-12 h-12 rounded-md bg-brand-wash text-brand flex items-center justify-center mx-auto mb-4">
                <Flag className="w-6 h-6" />
              </div>
              <h2 className="font-display font-semibold text-lg text-ink">
                No Abuse Reports
              </h2>
              <p className="text-sm text-caption mt-1 max-w-md mx-auto">
                User-submitted reports on articles and comments will appear here for review.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-caption">
                      <th className="py-3.5 px-5">Type</th>
                      <th className="py-3.5 px-4">Article / Target</th>
                      <th className="py-3.5 px-4">Reason</th>
                      <th className="py-3.5 px-4">Reported By</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Outcome</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {reports.map((rep) => {
                      const isRemoved = rep.status === 'reviewed';
                      const isPending = rep.status === 'pending';
                      const alreadyRemoved =
                        rep.targetType === 'comment'
                          ? ['admin_removed', 'permanently_deleted'].includes(
                            rep.targetComment?.moderationStatus
                          )
                          : rep.articleId?.status === 'Draft';
                      return (
                        <tr key={rep._id} className="hover:bg-surface/60 align-top">
                          <td className="py-4 px-5 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold capitalize">
                              {rep.targetType}
                            </span>
                          </td>
                          <td className="py-4 px-4 max-w-sm space-y-1">
                            {rep.articleId ? (
                              <Link
                                to={`/admin/articles/${rep.articleId._id}/edit`}
                                className="text-xs font-semibold text-brand-dark hover:underline block"
                              >
                                {rep.articleId.title}
                              </Link>
                            ) : (
                              <span className="text-xs text-caption">Article unavailable</span>
                            )}
                            {rep.targetComment && (
                              <p className="text-xs text-muted bg-surface p-2 rounded-sm border border-border">
                                &ldquo;{rep.targetComment.content}&rdquo; — {rep.targetComment.authorName}
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-4 max-w-xs text-xs text-ink">{rep.reason}</td>
                          <td className="py-4 px-4 text-xs text-muted whitespace-nowrap">
                            {rep.reportedBy?.name || 'Visitor'}
                          </td>
                          <td className="py-4 px-4 text-xs text-caption whitespace-nowrap">
                            {formatDateTime(rep.createdAt)}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${isPending
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : isRemoved
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}
                            >
                              {isPending ? 'Pending' : isRemoved ? 'Removed' : 'Kept'}
                            </span>
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {!isRemoved && !alreadyRemoved && (
                                <button
                                  type="button"
                                  onClick={() => handleReportAction(rep, 'remove')}
                                  title={
                                    rep.targetType === 'comment'
                                      ? 'Remove reported comment from public view'
                                      : 'Unpublish reported article (move to Draft)'
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" /> Remove
                                </button>
                              )}
                              {isPending && (
                                <button
                                  type="button"
                                  onClick={() => handleReportAction(rep, 'keep')}
                                  title="Keep reported content live and close report"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors"
                                >
                                  <Check className="w-3 h-3" /> Keep
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Permanent Delete Moderation Record Dialog */}
      <ConfirmDialog
        open={Boolean(deleteRecordTarget)}
        title="Delete Moderation Record"
        description="This permanently removes this moderation history entry from the Moderation tab. It does not restore the comment to public visibility."
        confirmLabel="Delete Record"
        onConfirm={handleConfirmDeleteRecord}
        onCancel={() => setDeleteRecordTarget(null)}
        loading={deletingRecord}
      />
    </div>
  );
}
