import { useCallback, useEffect, useState } from 'react';
import {
  Mail,
  Phone,
  Search,
  RotateCcw,
  Trash2,
  User,
  Clock,
  CheckCircle2,
  Inbox,
  Copy,
  Check,
  ExternalLink,
  MessageSquareText,
  Save,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import CustomSelect from '../components/CustomSelect';
import BusyLabel from '../components/BusyLabel';

const PAGE_LIMIT = 12;

const STATUS_OPTIONS = ['New', 'In Review', 'Resolved', 'Archived'];

const CATEGORY_FILTER_OPTIONS = [
  { value: '', label: 'All Topics' },
  { value: 'General Inquiry', label: 'General Inquiry' },
  { value: 'Editorial & News Tip', label: 'Editorial & News Tip' },
  { value: 'Partnerships & Media', label: 'Partnerships & Media' },
  { value: 'Feedback & Polls', label: 'Feedback & Polls' },
  { value: 'Technical Support', label: 'Technical Support' },
];

const STATUS_BADGE = {
  New: 'bg-[#FFF0F5] text-[#D91B5C] border-[#FF2F75]/30',
  'In Review': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Archived: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })} · ${d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export default function ContactsPage() {
  const { addToast } = useToast();

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [counts, setCounts] = useState({
    total: 0,
    new: 0,
    inReview: 0,
    resolved: 0,
    archived: 0,
  });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, categoryFilter]);

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.contact.list({
        page,
        limit: PAGE_LIMIT,
        search: search.trim(),
        status: statusFilter,
        category: categoryFilter,
      });
      const loadedItems = res.items || [];
      setItems(loadedItems);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
      if (res.counts) setCounts(res.counts);

      setSelectedId((prev) => {
        if (prev && loadedItems.some((item) => item._id === prev)) return prev;
        return loadedItems[0]?._id || null;
      });
    } catch (err) {
      addToast(err.message || 'Failed to load contact messages', 'warning');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, categoryFilter]);

  useEffect(() => {
    const t = setTimeout(fetchContacts, 180);
    return () => clearTimeout(t);
  }, [fetchContacts]);

  const selected = items.find((item) => item._id === selectedId) || null;

  useEffect(() => {
    setNotesDraft(selected?.adminNotes || '');
  }, [selected?._id, selected?.adminNotes]);

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      addToast(`Copied ${key}`);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch {
      addToast('Copy failed', 'warning');
    }
  };

  const handleStatusChange = async (nextStatus) => {
    if (!selected || selected.status === nextStatus) return;
    setUpdatingStatus(true);
    try {
      const updated = await api.contact.update(selected._id, { status: nextStatus });
      setItems((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      addToast(`Marked as ${nextStatus}`);
      fetchContacts();
    } catch (err) {
      addToast(err.message || 'Failed to update status', 'warning');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selected) return;
    setSavingNotes(true);
    try {
      const updated = await api.contact.update(selected._id, {
        adminNotes: notesDraft,
      });
      setItems((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      addToast('Admin notes saved');
    } catch (err) {
      addToast(err.message || 'Failed to save notes', 'warning');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.contact.remove(deleteTarget._id);
      addToast('Contact submission deleted');
      if (selectedId === deleteTarget._id) setSelectedId(null);
      setDeleteTarget(null);
      fetchContacts();
    } catch (err) {
      addToast(err.message || 'Delete failed', 'warning');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF2F75] to-[#FD4040] text-white flex items-center justify-center shadow-sm">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
              Contact Inbox
            </h1>
            <p className="text-xs text-caption mt-0.5">
              People who contacted Public Says, their shared contact details, and messages.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchContacts}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-ink hover:border-brand/50 hover:text-brand transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setStatusFilter('')}
          className={`text-left p-4 rounded-2xl border transition-all ${
            statusFilter === ''
              ? 'bg-[#001A4D] text-white border-[#001A4D] shadow-sm'
              : 'bg-white text-ink border-border hover:border-brand/40'
          }`}
        >
          <p
            className={`text-[11px] font-bold uppercase tracking-wider ${
              statusFilter === '' ? 'text-white/70' : 'text-caption'
            }`}
          >
            All Contacts
          </p>
          <p className="font-display text-2xl font-extrabold mt-1">{counts.total}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('New')}
          className={`text-left p-4 rounded-2xl border transition-all ${
            statusFilter === 'New'
              ? 'bg-[#FF2F75] text-white border-[#FF2F75] shadow-sm'
              : 'bg-white text-ink border-border hover:border-brand/40'
          }`}
        >
          <p
            className={`text-[11px] font-bold uppercase tracking-wider ${
              statusFilter === 'New' ? 'text-white/80' : 'text-brand'
            }`}
          >
            New Inquiries
          </p>
          <p className="font-display text-2xl font-extrabold mt-1">{counts.new}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('In Review')}
          className={`text-left p-4 rounded-2xl border transition-all ${
            statusFilter === 'In Review'
              ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
              : 'bg-white text-ink border-border hover:border-amber-300'
          }`}
        >
          <p
            className={`text-[11px] font-bold uppercase tracking-wider ${
              statusFilter === 'In Review' ? 'text-white/85' : 'text-amber-700'
            }`}
          >
            In Review
          </p>
          <p className="font-display text-2xl font-extrabold mt-1">{counts.inReview}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('Resolved')}
          className={`text-left p-4 rounded-2xl border transition-all ${
            statusFilter === 'Resolved'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-white text-ink border-border hover:border-emerald-300'
          }`}
        >
          <p
            className={`text-[11px] font-bold uppercase tracking-wider ${
              statusFilter === 'Resolved' ? 'text-white/85' : 'text-emerald-700'
            }`}
          >
            Resolved
          </p>
          <p className="font-display text-2xl font-extrabold mt-1">{counts.resolved}</p>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-border p-3.5 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, subject, or message..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-border bg-surface text-xs text-ink placeholder:text-caption/70 focus:outline-none focus:border-brand focus:bg-white transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-border">
            {['', ...STATUS_OPTIONS].map((st) => (
              <button
                key={st || 'all'}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-[#001A4D] text-white'
                    : 'text-caption hover:text-ink'
                }`}
              >
                {st || 'All'}
              </button>
            ))}
          </div>

          <div className="w-48">
            <CustomSelect
              size="xs"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={CATEGORY_FILTER_OPTIONS}
              ariaLabel="Filter by topic"
            />
          </div>
        </div>
      </div>

      {/* Master-Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-surface/60 flex items-center justify-between text-xs">
            <span className="font-bold text-ink">
              Submissions ({total})
            </span>
            <span className="text-caption text-[11px]">
              Newest first
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-caption">
              Loading contact submissions…
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Inbox className="w-8 h-8 text-caption/50 mx-auto" />
              <p className="text-sm font-semibold text-ink">No contact messages found</p>
              <p className="text-xs text-caption">
                {search || statusFilter || categoryFilter
                  ? 'Try clearing or adjusting your active filters.'
                  : 'Incoming Contact Us submissions will appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/80">
              {items.map((item) => {
                const isSelected = selected?._id === item._id;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => setSelectedId(item._id)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected
                        ? 'bg-[#FFF0F5]/70 border-l-4 border-l-brand'
                        : 'hover:bg-surface/70 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink truncate">
                          {item.name}
                        </p>
                        <p className="text-[11.5px] text-caption truncate">
                          {item.email}
                          {item.phone ? ` · ${item.phone}` : ''}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                          STATUS_BADGE[item.status] || STATUS_BADGE.New
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-ink mt-2 truncate">
                      {item.subject || item.category}
                    </p>
                    <p className="text-xs text-muted line-clamp-2 mt-0.5 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="flex items-center justify-between gap-2 mt-2.5 text-[10.5px] text-caption">
                      <span className="px-2 py-0.5 rounded-md bg-surface border border-border/80 font-medium text-ink/80">
                        {item.category}
                      </span>
                      <span>{formatDateTime(item.createdAt)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="p-3 border-t border-border bg-surface/40">
              <Pagination
                page={page}
                totalPages={totalPages}
                total={total}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-border overflow-hidden lg:sticky lg:top-6">
          {!selected ? (
            <div className="p-12 text-center space-y-2.5">
              <MessageSquareText className="w-9 h-9 text-caption/45 mx-auto" />
              <p className="text-sm font-bold text-ink">Select a submission</p>
              <p className="text-xs text-caption max-w-sm mx-auto">
                Click any contact record on the left to view full sender details, read their message, update status, or save internal notes.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/80">
              {/* Sender Header */}
              <div className="p-5 sm:p-6 bg-surface/40 flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#001A4D] text-white font-display font-bold text-base flex items-center justify-center shrink-0">
                    {(selected.name || '?').trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-bold text-ink">
                        {selected.name}
                      </h2>
                      {selected.userId && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#001A4D]/10 text-[#001A4D] text-[10.5px] font-bold">
                          <User className="w-3 h-3" />
                          Member
                          {selected.userId.username ? ` (@${selected.userId.username})` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-caption inline-flex items-center gap-1.5 mt-1">
                      <Clock className="w-3.5 h-3.5" />
                      Submitted {formatDateTime(selected.createdAt)}
                    </p>
                  </div>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    STATUS_BADGE[selected.status] || STATUS_BADGE.New
                  }`}
                >
                  {selected.status}
                </span>
              </div>

              {/* Shared Contact Info Grid */}
              <div className="p-5 sm:p-6 space-y-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-caption">
                  Shared Contact Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-caption">
                        Email Address
                      </p>
                      <a
                        href={`mailto:${selected.email}`}
                        className="text-xs font-bold text-ink hover:text-brand transition-colors truncate block mt-0.5"
                      >
                        {selected.email}
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(selected.email, 'email')}
                      className="p-1.5 rounded-lg text-caption hover:text-brand hover:bg-white transition-colors shrink-0"
                      title="Copy email"
                    >
                      {copiedKey === 'email' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-caption">
                        Phone Number
                      </p>
                      {selected.phone ? (
                        <a
                          href={`tel:${selected.phone}`}
                          className="text-xs font-bold text-ink hover:text-brand transition-colors truncate block mt-0.5"
                        >
                          {selected.phone}
                        </a>
                      ) : (
                        <span className="text-xs text-caption block mt-0.5">
                          Not provided
                        </span>
                      )}
                    </div>
                    {selected.phone && (
                      <button
                        type="button"
                        onClick={() => handleCopy(selected.phone, 'phone')}
                        className="p-1.5 rounded-lg text-caption hover:text-brand hover:bg-white transition-colors shrink-0"
                        title="Copy phone"
                      >
                        {copiedKey === 'phone' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Topic & Subject */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-surface/60 border border-border/80">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-caption">
                      Topic / Category
                    </p>
                    <p className="text-xs font-bold text-ink mt-0.5">{selected.category}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-surface/60 border border-border/80">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-caption">
                      Subject
                    </p>
                    <p className="text-xs font-bold text-ink mt-0.5">
                      {selected.subject || '—'}
                    </p>
                  </div>
                </div>

                {/* Message Content */}
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-caption">
                    Message
                  </p>
                  <div className="p-4 rounded-xl bg-surface border border-border text-sm text-ink whitespace-pre-wrap leading-relaxed">
                    {selected.message}
                  </div>
                </div>
              </div>

              {/* Status & Internal Notes */}
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-caption">
                    Workflow Status
                  </p>
                  {selected.resolvedAt && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Resolved {selected.resolvedBy ? `by ${selected.resolvedBy}` : ''} on{' '}
                      {formatDateTime(selected.resolvedAt)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleStatusChange(st)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                        selected.status === st
                          ? 'bg-[#001A4D] text-white border-[#001A4D]'
                          : 'bg-white text-ink border-border hover:border-brand/50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 pt-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-caption">
                    Internal Admin Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Add follow-up notes, who replied, or resolution summary (visible only to admins)..."
                    maxLength={2000}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand focus:bg-white transition resize-y"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${selected.email}?subject=${encodeURIComponent(
                          `Re: ${selected.subject || selected.category || 'Your Public Says inquiry'}`
                        )}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-ink hover:border-brand/50 hover:text-brand transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Reply via Email
                      </a>
                      {selected.phone && (
                        <a
                          href={`tel:${selected.phone}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-ink hover:border-brand/50 hover:text-brand transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Call Sender
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(selected)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={savingNotes}
                      onClick={handleSaveNotes}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60"
                    >
                      {savingNotes ? (
                        <BusyLabel>Saving…</BusyLabel>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Notes</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Contact Message?"
        message={`This will permanently remove the message from ${deleteTarget?.name || 'this sender'}.`}
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        danger
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
