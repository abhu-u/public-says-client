import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Calendar,
  Clock,
  FolderKanban,
  BarChart3,
  X,
  Check,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Upload,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import CustomSelect from '../components/CustomSelect';
import DateTimePicker from '../components/DateTimePicker';
import ModalPortal from '../components/ModalPortal';
import { MARKER_COLOR_OPTIONS, getMarkerColorHex } from '../utils/markerColors';
import BusyLabel from '../components/BusyLabel';

const PER_CATEGORY_LIMIT = 10;

function toDateInputValue(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toTimeInputValue(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toLocalDateTimeInputValue(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function formatMarkerDateTime(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return { date: '—', time: '' };
  return {
    date: d.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    time: d.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

function formatEventDate(ev) {
  const d = new Date(ev.eventDate);
  const end = ev.endDate ? new Date(ev.endDate) : null;
  return {
    date: d.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    endDate: end
      ? end.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
      : null,
    time: ev.hasTime !== false
      ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      : null,
    isPast: (end || d) < new Date(),
    isToday: d.toDateString() === new Date().toDateString(),
  };
}

/* ─── Event Form Modal (with Custom Title, Hero Image, Optional End Date, Optional Time & Searchable Multi-Select Polls) ─── */
function EventFormModal({ open, editing, categories, onSave, onClose, saving, preCategory }) {
  const { addToast } = useToast();
  const [name, setName] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [heroImage, setHeroImage] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categoryIds, setCategoryIds] = useState([]);
  const [selectedPolls, setSelectedPolls] = useState([]); // [{ _id, question }]
  const [error, setError] = useState('');

  // Searchable paginated poll picker state
  const [pollSearch, setPollSearch] = useState('');
  const [pollPage, setPollPage] = useState(1);
  const [pollResults, setPollResults] = useState([]);
  const [pollTotal, setPollTotal] = useState(0);
  const [pollTotalPages, setPollTotalPages] = useState(1);
  const [loadingPolls, setLoadingPolls] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name || '');
      setCustomTitle(editing.customTitle || '');
      setHeroImage(editing.heroImage || '');
      setDescription(editing.description || '');
      setStartDate(toDateInputValue(editing.eventDate));
      setStartTime(editing.hasTime === false ? '' : toTimeInputValue(editing.eventDate));
      setEndDate(toDateInputValue(editing.endDate));
      const existingCats = Array.isArray(editing.categoryIds)
        ? editing.categoryIds.map((c) => c._id || c)
        : [];
      setCategoryIds(existingCats);
      const existingPolls = editing.polls || editing.pollIds || (editing.pollId ? [editing.pollId] : []);
      setSelectedPolls(
        existingPolls
          .filter((p) => p && (p._id || typeof p === 'string'))
          .map((p) => (typeof p === 'object' ? p : { _id: p, question: 'Linked Poll' }))
      );
    } else {
      setName('');
      setCustomTitle('');
      setHeroImage('');
      setDescription('');
      setStartDate('');
      setStartTime('');
      setEndDate('');
      setCategoryIds(preCategory ? [preCategory] : []);
      setSelectedPolls([]);
    }
    setPollSearch('');
    setPollPage(1);
    setError('');
  }, [open, editing, preCategory]);

  const effectivePollLimit = pollSearch.trim() ? 100 : 6;

  useEffect(() => {
    setPollPage(1);
  }, [pollSearch]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const t = setTimeout(async () => {
      setLoadingPolls(true);
      try {
        const res = await api.polls.list({
          page: pollPage,
          limit: effectivePollLimit,
          search: pollSearch.trim(),
        });
        if (!active) return;
        setPollResults(res.items || []);
        setPollTotal(res.total || 0);
        setPollTotalPages(res.totalPages || 1);
      } catch {
        if (active) setPollResults([]);
      } finally {
        if (active) setLoadingPolls(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [open, pollPage, pollSearch]);

  const toggleCategory = (id) => {
    setCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const togglePoll = (poll) => {
    setSelectedPolls((prev) => {
      const exists = prev.some((p) => String(p._id) === String(poll._id));
      if (exists) return prev.filter((p) => String(p._id) !== String(poll._id));
      return [...prev, { _id: poll._id, question: poll.question }];
    });
  };

  const handleHeroImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const res = await api.uploadImage(file);
      setHeroImage(res.url);
      addToast('Hero image uploaded');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Event name is required.');
      return;
    }
    if (!startDate) {
      setError('Event start date is required.');
      return;
    }

    const hasTime = Boolean(startTime);
    const isoStart = hasTime
      ? new Date(`${startDate}T${startTime}`).toISOString()
      : new Date(`${startDate}T00:00:00`).toISOString();
    const isoEnd = endDate ? new Date(`${endDate}T23:59:59`).toISOString() : null;

    if (isoEnd && new Date(isoEnd) < new Date(isoStart)) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    onSave({
      name: name.trim(),
      customTitle: customTitle.trim(),
      heroImage: heroImage.trim(),
      description: description.trim(),
      eventDate: isoStart,
      endDate: isoEnd,
      hasTime,
      categoryIds,
      pollIds: selectedPolls.map((p) => p._id),
    });
  };

  if (!open) return null;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
        <div className="bg-white border border-border rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display font-bold text-xl text-ink">
                {editing ? 'Edit Event' : 'Create Event'}
              </h2>
              <p className="text-xs text-caption mt-0.5">
                Set event dates (time &amp; end date optional), assign categories, and link multiple polls.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-md bg-brand-wash border border-brand-border text-sm text-ink">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Event Name & Custom Event Title */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Event Name <span className="text-accent">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., World Cup Live Townhall"
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Custom Event Title <span className="text-xs font-normal text-caption">(optional)</span>
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Optional display headline…"
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {/* Hero Image (Upload or URL) */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-ink">
                Hero Image <span className="text-xs font-normal text-caption">(optional)</span>
              </label>
              {heroImage ? (
                <div className="relative rounded-md overflow-hidden border border-border bg-surface">
                  <img src={heroImage} alt="Event hero preview" className="w-full h-36 object-cover" />
                  <button
                    type="button"
                    onClick={() => setHeroImage('')}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-ink hover:bg-white border border-border"
                    title="Remove hero image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-dashed border-border hover:border-brand bg-surface cursor-pointer text-xs font-semibold text-ink shrink-0">
                    {uploadingImage ? (
                      <BusyLabel>Uploading…</BusyLabel>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-brand" />
                        Upload Image
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleHeroImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="url"
                    value={heroImage}
                    onChange={(e) => setHeroImage(e.target.value)}
                    placeholder="Or paste Hero Image URL (https://...)"
                    className="flex-1 px-3.5 py-2.5 rounded-md border border-border text-xs text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                  />
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of the event..."
                className="w-full px-4 py-2 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand resize-none"
              />
            </div>

            {/* Start Date, Optional Time, Optional End Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Start Date <span className="text-accent">*</span>
                </label>
                <DateTimePicker
                  mode="date"
                  value={startDate}
                  onChange={setStartDate}
                  clearable={false}
                  size="sm"
                  className="w-full"
                  placeholder="Select start date…"
                  ariaLabel="Start Date"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Time <span className="font-normal text-caption">(optional)</span>
                </label>
                <DateTimePicker
                  mode="time"
                  value={startTime}
                  onChange={setStartTime}
                  size="sm"
                  className="w-full"
                  placeholder="Optional time…"
                  ariaLabel="Event Time"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  End Date <span className="font-normal text-caption">(optional)</span>
                </label>
                <DateTimePicker
                  mode="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={setEndDate}
                  size="sm"
                  className="w-full"
                  placeholder="Optional end date…"
                  ariaLabel="End Date"
                />
              </div>
            </div>

            {/* Categories (Multi-select, optional) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-ink">
                  Categories <span className="text-xs font-normal text-caption">(optional)</span>
                </label>
                {categoryIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCategoryIds([])}
                    className="text-xs font-medium text-muted hover:text-ink"
                  >
                    Clear ({categoryIds.length})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const selected = categoryIds.includes(cat._id);
                  return (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => toggleCategory(cat._id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${selected
                        ? 'bg-brand-wash border-brand text-brand-dark'
                        : 'bg-surface border-border text-muted hover:text-ink'
                        }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-brand" />}
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Searchable Multi-Select Polls */}
            <div className="space-y-2.5 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-ink flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-brand" />
                  Link Polls{' '}
                  <span className="text-xs font-normal text-caption">
                    (optional, multiple allowed · {selectedPolls.length} selected)
                  </span>
                </label>
                {selectedPolls.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPolls([])}
                    className="text-xs font-medium text-muted hover:text-ink"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {selectedPolls.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedPolls.map((p) => (
                    <span
                      key={p._id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-wash border border-brand-border text-xs font-semibold text-brand-dark max-w-xs"
                    >
                      <span className="truncate">{p.question}</span>
                      <button
                        type="button"
                        onClick={() => togglePoll(p)}
                        className="text-brand-dark hover:text-ink"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-caption absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pollSearch}
                  onChange={(e) => {
                    setPollSearch(e.target.value);
                    setPollPage(1);
                  }}
                  placeholder="Search polls by question to add or remove…"
                  className="w-full pl-9 pr-4 py-2 rounded-md border border-border bg-surface text-xs text-ink placeholder:text-caption focus:outline-none focus:border-brand focus:bg-white"
                />
              </div>

              <div className="border border-border rounded-md divide-y divide-border max-h-48 overflow-y-auto">
                {loadingPolls ? (
                  <p className="p-3 text-xs text-caption text-center">Searching polls…</p>
                ) : pollResults.length === 0 ? (
                  <p className="p-3 text-xs text-caption text-center">No matching polls.</p>
                ) : (
                  pollResults.map((p) => {
                    const checked = selectedPolls.some((sp) => String(sp._id) === String(p._id));
                    return (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => togglePoll(p)}
                        className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${checked ? 'bg-brand-wash/50' : 'hover:bg-surface'
                          }`}
                      >
                        <span className="text-xs font-medium text-ink truncate">{p.question}</span>
                        <span
                          className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 ${checked
                            ? 'bg-brand border-brand text-white'
                            : 'bg-white border-border'
                            }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {pollTotalPages > 1 && (
                <Pagination
                  page={pollPage}
                  totalPages={pollTotalPages}
                  total={pollTotal}
                  limit={effectivePollLimit}
                  onPageChange={setPollPage}
                  compact
                  itemLabel="polls"
                />
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2.5 rounded-md bg-surface text-muted hover:text-ink text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <BusyLabel>Saving…</BusyLabel>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {editing ? 'Save Changes' : 'Create Event'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

/* ─── Category Group (Paginated every 10 events) ─── */
function CategoryGroup({ categoryName, events, onEdit, onDelete }) {
  const [collapsed, setCollapsed] = useState(false);
  const [catPage, setCatPage] = useState(1);

  useEffect(() => {
    setCatPage(1);
  }, [events.length]);

  const totalPages = Math.max(1, Math.ceil(events.length / PER_CATEGORY_LIMIT));
  const safePage = Math.min(catPage, totalPages);
  const slice = events.slice(
    (safePage - 1) * PER_CATEGORY_LIMIT,
    safePage * PER_CATEGORY_LIMIT
  );

  return (
    <div className="bg-white border border-border rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 bg-surface border-b border-border hover:bg-brand-wash/40 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-sm bg-brand-wash flex items-center justify-center">
            <FolderKanban className="w-4 h-4 text-brand" />
          </div>
          <span className="font-display font-semibold text-base text-ink">{categoryName}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-brand text-white text-[11px] font-semibold">
            {events.length} event{events.length !== 1 ? 's' : ''}
          </span>
        </div>
        {collapsed ? (
          <ChevronDown className="w-4 h-4 text-caption" />
        ) : (
          <ChevronUp className="w-4 h-4 text-caption" />
        )}
      </button>

      {!collapsed && (
        <>
          <div className="divide-y divide-border">
            {slice.map((ev) => {
              const { date, endDate, time, isPast, isToday } = formatEventDate(ev);
              const linkedPolls = ev.polls || (ev.pollId ? [ev.pollId] : []);
              return (
                <div
                  key={ev._id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 ${isPast ? 'opacity-60' : ''
                    }`}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="shrink-0 w-14 text-center">
                      <div
                        className={`rounded-md px-2 py-1.5 ${isToday
                          ? 'bg-accent text-white'
                          : isPast
                            ? 'bg-surface border border-border'
                            : 'bg-brand-wash border border-brand-border'
                          }`}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wider leading-none text-current opacity-70">
                          {new Date(ev.eventDate).toLocaleDateString(undefined, { month: 'short' })}
                        </p>
                        <p className="text-xl font-display font-bold leading-none mt-0.5">
                          {new Date(ev.eventDate).getDate()}
                        </p>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <p className="font-display font-semibold text-base text-ink leading-tight">
                        {ev.customTitle || ev.name}
                      </p>
                      {ev.customTitle && (
                        <p className="text-[11px] text-caption mt-0.5">{ev.name}</p>
                      )}
                      {ev.description && (
                        <p className="text-sm text-muted mt-1 line-clamp-2 leading-relaxed">
                          {ev.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2.5 mt-2 text-xs text-caption">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> {date}
                          {endDate ? ` → ${endDate}` : ''}
                        </span>
                        {time && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {time}
                          </span>
                        )}
                        {linkedPolls.map((p) => (
                          <Link
                            key={p._id}
                            to={`/admin/polls/${p._id}/edit`}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-wash border border-brand-border text-brand-dark text-[11px] font-semibold hover:underline max-w-xs truncate"
                          >
                            <BarChart3 className="w-3 h-3 shrink-0" />
                            <span className="truncate">{p.question}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {ev.slug && (
                      <Link
                        to={`/event/${ev.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors mr-1"
                        title={`Open public event page (/event/${ev.slug})`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Public Page</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => onEdit(ev)}
                      className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                      title="Edit event"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(ev)}
                      className="p-2 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                      title="Delete event"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="px-5 pb-4 bg-white">
              <Pagination
                page={safePage}
                totalPages={totalPages}
                total={events.length}
                limit={PER_CATEGORY_LIMIT}
                onPageChange={setCatPage}
                compact
                itemLabel="events"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ─── Event Marker Form Modal ─── */
function EventMarkerFormModal({ open, editing, categories, onSave, onClose, saving }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [markerDateTime, setMarkerDateTime] = useState('');
  const [color, setColor] = useState('red');
  const [assignTab, setAssignTab] = useState('poll'); // 'poll' | 'category' | 'event'
  const [selectedPolls, setSelectedPolls] = useState([]); // [{ _id, question }]
  const [selectedCategoryIds, setSelectedCategoryIds] = useState([]); // [id]
  const [selectedEvents, setSelectedEvents] = useState([]); // [{ _id, name, customTitle, eventDate }]
  const [error, setError] = useState('');

  // Poll search state
  const [pollSearch, setPollSearch] = useState('');
  const [pollPage, setPollPage] = useState(1);
  const [pollResults, setPollResults] = useState([]);
  const [pollTotal, setPollTotal] = useState(0);
  const [pollTotalPages, setPollTotalPages] = useState(1);
  const [loadingPolls, setLoadingPolls] = useState(false);

  // Event search state
  const [eventSearch, setEventSearch] = useState('');
  const [eventResults, setEventResults] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.title || '');
      setDescription(editing.description || '');
      setMarkerDateTime(toLocalDateTimeInputValue(editing.markerDate));
      setColor(editing.color || 'red');

      const rawPolls =
        editing.polls || editing.pollIds || (editing.pollId ? [editing.pollId] : []);
      const normalizedPolls = rawPolls
        .filter((p) => p && (p._id || typeof p === 'string'))
        .map((p) => (typeof p === 'object' ? p : { _id: p, question: 'Linked Poll' }));
      setSelectedPolls(normalizedPolls);

      const rawCats =
        editing.categories ||
        editing.categoryIds ||
        (editing.categoryId ? [editing.categoryId] : []);
      const normalizedCatIds = [
        ...new Set(
          rawCats
            .map((c) => (c && typeof c === 'object' ? c._id : c))
            .filter(Boolean)
            .map(String)
        ),
      ];
      setSelectedCategoryIds(normalizedCatIds);

      const rawEvents =
        editing.events || editing.eventIds || (editing.eventId ? [editing.eventId] : []);
      const normalizedEvents = rawEvents
        .filter((ev) => ev && (ev._id || typeof ev === 'string'))
        .map((ev) => (typeof ev === 'object' ? ev : { _id: ev, name: 'Linked Event' }));
      setSelectedEvents(normalizedEvents);

      if (normalizedPolls.length > 0) setAssignTab('poll');
      else if (normalizedEvents.length > 0) setAssignTab('event');
      else if (normalizedCatIds.length > 0) setAssignTab('category');
      else setAssignTab('poll');
    } else {
      setTitle('');
      setDescription('');
      setMarkerDateTime('');
      setColor('red');
      setAssignTab('poll');
      setSelectedPolls([]);
      setSelectedCategoryIds([]);
      setSelectedEvents([]);
    }
    setPollSearch('');
    setPollPage(1);
    setEventSearch('');
    setError('');
  }, [open, editing]);

  const effectivePollLimit = pollSearch.trim() ? 100 : 6;

  useEffect(() => {
    setPollPage(1);
  }, [pollSearch]);

  useEffect(() => {
    if (!open || assignTab !== 'poll') return;
    let active = true;
    const t = setTimeout(async () => {
      setLoadingPolls(true);
      try {
        const res = await api.polls.list({
          page: pollPage,
          limit: effectivePollLimit,
          search: pollSearch.trim(),
        });
        if (!active) return;
        setPollResults(res.items || []);
        setPollTotal(res.total || 0);
        setPollTotalPages(res.totalPages || 1);
      } catch {
        if (active) setPollResults([]);
      } finally {
        if (active) setLoadingPolls(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [open, assignTab, pollPage, pollSearch, effectivePollLimit]);

  useEffect(() => {
    if (!open || assignTab !== 'event') return;
    let active = true;
    const t = setTimeout(async () => {
      setLoadingEvents(true);
      try {
        const res = await api.events.list({
          search: eventSearch.trim(),
          sort: 'latest',
        });
        if (!active) return;
        setEventResults(Array.isArray(res) ? res : res.items || []);
      } catch {
        if (active) setEventResults([]);
      } finally {
        if (active) setLoadingEvents(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [open, assignTab, eventSearch]);

  const togglePoll = (poll) => {
    setSelectedPolls((prev) => {
      const exists = prev.some((p) => String(p._id) === String(poll._id));
      if (exists) return prev.filter((p) => String(p._id) !== String(poll._id));
      return [...prev, { _id: poll._id, question: poll.question }];
    });
  };

  const toggleCategory = (catId) => {
    const idStr = String(catId);
    setSelectedCategoryIds((prev) =>
      prev.includes(idStr) ? prev.filter((c) => c !== idStr) : [...prev, idStr]
    );
  };

  const toggleEvent = (ev) => {
    setSelectedEvents((prev) => {
      const exists = prev.some((item) => String(item._id) === String(ev._id));
      if (exists) return prev.filter((item) => String(item._id) !== String(ev._id));
      return [...prev, ev];
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Marker title is required.');
      return;
    }
    if (!markerDateTime) {
      setError('Marker date & time is required.');
      return;
    }
    const parsedDate = new Date(markerDateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please select a valid date & time.');
      return;
    }

    if (
      selectedPolls.length === 0 &&
      selectedCategoryIds.length === 0 &&
      selectedEvents.length === 0
    ) {
      setError('Please assign this marker to at least one poll, category, or event.');
      return;
    }

    onSave({
      title: title.trim(),
      description: description.trim(),
      markerDate: parsedDate.toISOString(),
      color,
      pollIds: selectedPolls.map((p) => p._id),
      categoryIds: selectedCategoryIds,
      eventIds: selectedEvents.map((ev) => ev._id),
    });
  };

  if (!open) return null;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
        <div className="bg-white border border-border rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display font-bold text-xl text-ink">
                {editing ? 'Edit Event Marker' : 'Add Event Marker'}
              </h2>
              <p className="text-xs text-caption mt-0.5">
                Create a timeline marker with date &amp; time and assign it to a poll, category, or event.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-md bg-brand-wash border border-brand-border text-sm text-ink">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">
                Title <span className="text-accent">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Official Squad Announced"
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">
                Description <span className="text-xs font-normal text-caption">(optional)</span>
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Context about what happened at this point on the poll timeline…"
                className="w-full px-4 py-2 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand resize-none"
              />
            </div>

            {/* Date & Time + Marker Color */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Date &amp; Time <span className="text-accent">*</span>
                </label>
                <DateTimePicker
                  mode="datetime"
                  value={markerDateTime}
                  onChange={setMarkerDateTime}
                  clearable={false}
                  className="w-full"
                  placeholder="Select marker date & time…"
                  ariaLabel="Marker Date and Time"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Marker Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {MARKER_COLOR_OPTIONS.map((opt) => {
                    const selected = color === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setColor(opt.key)}
                        style={{
                          borderColor: selected ? opt.hex : undefined,
                          backgroundColor: selected ? `${opt.hex}14` : undefined,
                        }}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-xs font-semibold transition-colors ${selected
                          ? 'text-ink ring-1 ring-inset'
                          : 'bg-surface border-border text-muted hover:text-ink'
                          }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: opt.hex }}
                        />
                        <span>{opt.label}</span>
                        {selected && <Check className="w-3.5 h-3.5" style={{ color: opt.hex }} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Assign To selector (Multi-select Polls, Categories & Events) */}
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-sm font-semibold text-ink">
                    Assign To <span className="text-accent">*</span>
                  </label>
                  <p className="text-[11px] text-caption">
                    Select one or multiple polls, categories, and/or events.
                  </p>
                </div>
                <div className="inline-flex p-1 rounded-md bg-surface border border-border self-start sm:self-auto">
                  {[
                    { key: 'poll', label: 'Polls', icon: BarChart3, count: selectedPolls.length },
                    {
                      key: 'category',
                      label: 'Categories',
                      icon: FolderKanban,
                      count: selectedCategoryIds.length,
                    },
                    { key: 'event', label: 'Events', icon: Calendar, count: selectedEvents.length },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = assignTab === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setAssignTab(opt.key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors ${active ? 'bg-brand text-white' : 'text-muted hover:text-ink'
                          }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {opt.label}
                        {opt.count > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none ${active ? 'bg-white/20 text-white' : 'bg-brand-wash text-brand-dark'
                              }`}
                          >
                            {opt.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Combined Selected Summary Chips */}
              {(selectedPolls.length > 0 ||
                selectedCategoryIds.length > 0 ||
                selectedEvents.length > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-md bg-surface/70 border border-border">
                    {selectedPolls.map((p) => (
                      <span
                        key={`sel-poll-${p._id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-wash border border-brand-border text-[11px] font-semibold text-brand-dark max-w-xs"
                      >
                        <BarChart3 className="w-3 h-3 shrink-0" />
                        <span className="truncate">{p.question}</span>
                        <button
                          type="button"
                          onClick={() => togglePoll(p)}
                          className="text-brand-dark hover:text-ink"
                          title="Remove poll"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {selectedCategoryIds.map((cid) => {
                      const cat = categories.find((c) => String(c._id) === cid);
                      return (
                        <span
                          key={`sel-cat-${cid}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-border text-[11px] font-semibold text-ink max-w-xs"
                        >
                          <FolderKanban className="w-3 h-3 text-brand shrink-0" />
                          <span className="truncate">{cat?.name || 'Category'}</span>
                          <button
                            type="button"
                            onClick={() => toggleCategory(cid)}
                            className="text-muted hover:text-ink"
                            title="Remove category"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                    {selectedEvents.map((ev) => (
                      <span
                        key={`sel-ev-${ev._id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/15 border border-accent/35 text-[11px] font-semibold text-ink max-w-xs"
                      >
                        <Calendar className="w-3 h-3 text-accent shrink-0" />
                        <span className="truncate">{ev.customTitle || ev.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleEvent(ev)}
                          className="text-muted hover:text-ink"
                          title="Remove event"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

              {/* Poll multi-select picker */}
              {assignTab === 'poll' && (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-caption absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pollSearch}
                      onChange={(e) => {
                        setPollSearch(e.target.value);
                        setPollPage(1);
                      }}
                      placeholder="Search polls by question to add or remove…"
                      className="w-full pl-9 pr-4 py-2 rounded-md border border-border bg-surface text-xs text-ink placeholder:text-caption focus:outline-none focus:border-brand focus:bg-white"
                    />
                  </div>

                  <div className="border border-border rounded-md divide-y divide-border max-h-48 overflow-y-auto">
                    {loadingPolls ? (
                      <p className="p-3 text-xs text-caption text-center">Searching polls…</p>
                    ) : pollResults.length === 0 ? (
                      <p className="p-3 text-xs text-caption text-center">No matching polls.</p>
                    ) : (
                      pollResults.map((p) => {
                        const checked = selectedPolls.some((sp) => String(sp._id) === String(p._id));
                        return (
                          <button
                            key={p._id}
                            type="button"
                            onClick={() => togglePoll(p)}
                            className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${checked ? 'bg-brand-wash/60' : 'hover:bg-surface'
                              }`}
                          >
                            <span className="text-xs font-medium text-ink truncate">{p.question}</span>
                            <span
                              className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 ${checked
                                ? 'bg-brand border-brand text-white'
                                : 'bg-white border-border'
                                }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {pollTotalPages > 1 && (
                    <Pagination
                      page={pollPage}
                      totalPages={pollTotalPages}
                      total={pollTotal}
                      limit={effectivePollLimit}
                      onPageChange={setPollPage}
                      compact
                      itemLabel="polls"
                    />
                  )}
                </div>
              )}

              {/* Category multi-select picker */}
              {assignTab === 'category' && (
                <div className="flex flex-wrap gap-2">
                  {categories.length === 0 ? (
                    <p className="text-xs text-caption">No categories available.</p>
                  ) : (
                    categories.map((cat) => {
                      const selected = selectedCategoryIds.includes(String(cat._id));
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => toggleCategory(cat._id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${selected
                            ? 'bg-brand-wash border-brand text-brand-dark'
                            : 'bg-surface border-border text-muted hover:text-ink'
                            }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5 text-brand" />}
                          {cat.name}
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {/* Event multi-select picker */}
              {assignTab === 'event' && (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-caption absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={eventSearch}
                      onChange={(e) => setEventSearch(e.target.value)}
                      placeholder="Search events by name to add or remove…"
                      className="w-full pl-9 pr-4 py-2 rounded-md border border-border bg-surface text-xs text-ink placeholder:text-caption focus:outline-none focus:border-brand focus:bg-white"
                    />
                  </div>

                  <div className="border border-border rounded-md divide-y divide-border max-h-48 overflow-y-auto">
                    {loadingEvents ? (
                      <p className="p-3 text-xs text-caption text-center">Loading events…</p>
                    ) : eventResults.length === 0 ? (
                      <p className="p-3 text-xs text-caption text-center">No matching events.</p>
                    ) : (
                      eventResults.map((ev) => {
                        const checked = selectedEvents.some((se) => String(se._id) === String(ev._id));
                        return (
                          <button
                            key={ev._id}
                            type="button"
                            onClick={() => toggleEvent(ev)}
                            className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${checked ? 'bg-brand-wash/60' : 'hover:bg-surface'
                              }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-ink truncate">
                                {ev.customTitle || ev.name}
                              </p>
                              <p className="text-[11px] text-caption">
                                {new Date(ev.eventDate).toLocaleDateString(undefined, {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 ${checked
                                ? 'bg-brand border-brand text-white'
                                : 'bg-white border-border'
                                }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2.5 rounded-md bg-surface text-muted hover:text-ink text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <BusyLabel>Saving…</BusyLabel>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {editing ? 'Save Changes' : 'Add Marker'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

/* ─── Main Page ─── */
export default function EventsPage() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('events'); // 'events' | 'markers'

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [preCategory, setPreCategory] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  /* ─── Event Markers State ─── */
  const [markers, setMarkers] = useState([]);
  const [loadingMarkers, setLoadingMarkers] = useState(true);
  const [markerSearch, setMarkerSearch] = useState('');
  const [markerTargetFilter, setMarkerTargetFilter] = useState('');
  const [markerModalOpen, setMarkerModalOpen] = useState(false);
  const [editingMarker, setEditingMarker] = useState(null);
  const [savingMarker, setSavingMarker] = useState(false);
  const [deleteMarkerTarget, setDeleteMarkerTarget] = useState(null);
  const [deletingMarker, setDeletingMarker] = useState(false);

  useEffect(() => {
    api.categories
      .list({ excludeSystem: 'true' })
      .then((res) =>
        setCategories(
          (Array.isArray(res) ? res : res.items || []).filter(
            (c) => !c.isSystem && c.slug !== 'home'
          )
        )
      )
      .catch(() => { });
  }, []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.events.list({
        search: search.trim(),
        categoryId: filterCategoryId,
      });
      setEvents(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoading(false);
    }
  }, [search, filterCategoryId]);

  useEffect(() => {
    const t = setTimeout(fetchEvents, 200);
    return () => clearTimeout(t);
  }, [fetchEvents]);

  const fetchMarkers = useCallback(async () => {
    setLoadingMarkers(true);
    try {
      const data = await api.eventMarkers.list({
        search: markerSearch.trim(),
        targetType: markerTargetFilter,
      });
      setMarkers(Array.isArray(data) ? data : []);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoadingMarkers(false);
    }
  }, [markerSearch, markerTargetFilter]);

  useEffect(() => {
    const t = setTimeout(fetchMarkers, 200);
    return () => clearTimeout(t);
  }, [fetchMarkers]);

  const grouped = events.reduce((acc, ev) => {
    const cats = ev.categoryIds?.length > 0 ? ev.categoryIds : [];
    if (cats.length === 0) {
      const key = 'Poll & General Events';
      if (!acc[key]) acc[key] = [];
      acc[key].push(ev);
    } else {
      for (const cat of cats) {
        const key = cat?.name || 'Poll & General Events';
        if (!acc[key]) acc[key] = [];
        acc[key].push(ev);
      }
    }
    return acc;
  }, {});

  const openCreate = () => {
    setEditing(null);
    setPreCategory('');
    setModalOpen(true);
  };
  const openEdit = (ev) => {
    setEditing(ev);
    setPreCategory('');
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        const updated = await api.events.update(editing._id, payload);
        setEvents((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
        addToast('Event updated');
      } else {
        const created = await api.events.create(payload);
        setEvents((prev) =>
          [created, ...prev].sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))
        );
        addToast('Event created');
      }
      setModalOpen(false);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.events.remove(deleteTarget._id);
      setEvents((prev) => prev.filter((e) => e._id !== deleteTarget._id));
      addToast(`"${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const openCreateMarker = () => {
    setEditingMarker(null);
    setMarkerModalOpen(true);
  };
  const openEditMarker = (marker) => {
    setEditingMarker(marker);
    setMarkerModalOpen(true);
  };

  const handleSaveMarker = async (payload) => {
    setSavingMarker(true);
    try {
      if (editingMarker) {
        const updated = await api.eventMarkers.update(editingMarker._id, payload);
        setMarkers((prev) =>
          prev
            .map((m) => (m._id === updated._id ? updated : m))
            .sort((a, b) => new Date(b.markerDate) - new Date(a.markerDate))
        );
        addToast('Event marker updated');
      } else {
        const created = await api.eventMarkers.create(payload);
        setMarkers((prev) =>
          [created, ...prev].sort((a, b) => new Date(b.markerDate) - new Date(a.markerDate))
        );
        addToast('Event marker created');
      }
      setMarkerModalOpen(false);
      setEditingMarker(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSavingMarker(false);
    }
  };

  const handleDeleteMarker = async () => {
    if (!deleteMarkerTarget) return;
    setDeletingMarker(true);
    try {
      await api.eventMarkers.remove(deleteMarkerTarget._id);
      setMarkers((prev) => prev.filter((m) => m._id !== deleteMarkerTarget._id));
      addToast(`"${deleteMarkerTarget.title}" deleted`);
      setDeleteMarkerTarget(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setDeletingMarker(false);
    }
  };

  const hasFilters = search || filterCategoryId;
  const hasMarkerFilters = markerSearch || markerTargetFilter;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            Events &amp; Markers
          </h1>
          <p className="text-sm text-muted mt-1">
            {activeTab === 'events'
              ? 'Schedule events with optional end dates & times, assign categories, and link multiple polls.'
              : 'Create timeline event markers and assign them to a specific poll, category, or event.'}
          </p>
        </div>

        <button
          type="button"
          onClick={activeTab === 'events' ? openCreate : openCreateMarker}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white shadow-[0_8px_20px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 text-sm font-semibold transition-opacity shrink-0"
        >
          <Plus className="w-4 h-4" />
          {activeTab === 'events' ? 'Add Event' : 'Add Event Marker'}
        </button>
      </div>

      {/* Sub Tabs */}
      <div className="inline-flex p-1 rounded-md bg-surface border border-border">
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-sm text-xs font-semibold transition-colors ${activeTab === 'events'
            ? 'bg-brand text-white'
            : 'text-muted hover:text-ink'
            }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Events
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'events'
              ? 'bg-white/20 text-white'
              : 'bg-brand-wash text-brand-dark'
              }`}
          >
            {events.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('markers')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-sm text-xs font-semibold transition-colors ${activeTab === 'markers'
            ? 'bg-brand text-white'
            : 'text-muted hover:text-ink'
            }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          Event Markers
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'markers'
              ? 'bg-white/20 text-white'
              : 'bg-brand-wash text-brand-dark'
              }`}
          >
            {markers.length}
          </span>
        </button>
      </div>

      {activeTab === 'events' ? (
        <>
          {/* Search + Category filter */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search events by name or description…"
                  className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                />
              </div>

              <CustomSelect
                value={filterCategoryId}
                onChange={setFilterCategoryId}
                ariaLabel="Filter events by category"
                options={[
                  { value: '', label: 'All Categories' },
                  { value: 'none', label: 'No Category (Poll / General)' },
                  ...categories.map((c) => ({ value: c._id, label: c.name })),
                ]}
              />
            </div>

            {hasFilters && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setFilterCategoryId('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset filters
                </button>
              </div>
            )}
          </div>

          {/* Events grouped by category */}
          {loading ? (
            <div className="bg-surface border border-border rounded-lg p-10 text-center text-sm text-caption">
              Loading events…
            </div>
          ) : Object.keys(grouped).length === 0 ? (
            <div className="bg-surface border border-border rounded-lg p-14 text-center">
              <div className="w-12 h-12 rounded-md bg-brand-wash text-brand flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-6 h-6" />
              </div>
              <p className="font-display font-semibold text-lg text-ink">No events yet</p>
              <p className="text-sm text-caption mt-1 max-w-xs mx-auto">
                {hasFilters
                  ? 'No events match your filters. Try adjusting your search.'
                  : 'Click "Add Event" to schedule your first event.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(grouped).map(([catName, catEvents]) => (
                <CategoryGroup
                  key={catName}
                  categoryName={catName}
                  events={catEvents}
                  onEdit={openEdit}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Search + Assignment Type filter for Event Markers */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={markerSearch}
                  onChange={(e) => setMarkerSearch(e.target.value)}
                  placeholder="Search markers by title or description…"
                  className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                />
              </div>

              <CustomSelect
                value={markerTargetFilter}
                onChange={setMarkerTargetFilter}
                ariaLabel="Filter markers by assignment type"
                options={[
                  { value: '', label: 'All Assignments' },
                  { value: 'poll', label: 'Assigned to Poll' },
                  { value: 'category', label: 'Assigned to Category' },
                  { value: 'event', label: 'Assigned to Event' },
                ]}
              />
            </div>

            {hasMarkerFilters && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMarkerSearch('');
                    setMarkerTargetFilter('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset filters
                </button>
              </div>
            )}
          </div>

          {/* Event Markers List */}
          {loadingMarkers ? (
            <div className="bg-surface border border-border rounded-lg p-10 text-center text-sm text-caption">
              Loading event markers…
            </div>
          ) : markers.length === 0 ? (
            <div className="bg-surface border border-border rounded-lg p-14 text-center">
              <div className="w-12 h-12 rounded-md bg-brand-wash text-brand flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-6 h-6" />
              </div>
              <p className="font-display font-semibold text-lg text-ink">No event markers yet</p>
              <p className="text-sm text-caption mt-1 max-w-sm mx-auto">
                {hasMarkerFilters
                  ? 'No event markers match your filters. Try adjusting your search.'
                  : 'Click "Add Event Marker" to highlight key moments on poll insight timelines.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-border rounded-lg divide-y divide-border overflow-hidden">
              {markers.map((marker) => {
                const { date, time } = formatMarkerDateTime(marker.markerDate);
                const d = new Date(marker.markerDate);
                const markerHex = getMarkerColorHex(marker.color);

                const assignedPolls =
                  marker.polls || marker.pollIds || (marker.pollId ? [marker.pollId] : []);
                const assignedCategories =
                  marker.categories ||
                  marker.categoryIds ||
                  (marker.categoryId ? [marker.categoryId] : []);
                const assignedEvents =
                  marker.events || marker.eventIds || (marker.eventId ? [marker.eventId] : []);

                return (
                  <div
                    key={marker._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-surface/40 transition-colors"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="shrink-0 w-14 text-center">
                        <div
                          style={{
                            borderColor: `${markerHex}45`,
                            backgroundColor: `${markerHex}14`,
                          }}
                          className="rounded-md px-2 py-1.5 border text-ink"
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-wider leading-none opacity-75">
                            {Number.isNaN(d.getTime())
                              ? '—'
                              : d.toLocaleDateString(undefined, { month: 'short' })}
                          </p>
                          <p className="text-xl font-display font-bold leading-none mt-0.5">
                            {Number.isNaN(d.getTime()) ? '—' : d.getDate()}
                          </p>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: markerHex }}
                          />
                          <p className="font-display font-semibold text-base text-ink leading-tight">
                            {marker.title}
                          </p>
                        </div>
                        {marker.description && (
                          <p className="text-sm text-muted mt-1 line-clamp-2 leading-relaxed">
                            {marker.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-caption">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" /> {date}
                          </span>
                          {time && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {time}
                            </span>
                          )}
                          {assignedPolls.map((p) =>
                            p?._id ? (
                              <Link
                                key={`mp-${p._id}`}
                                to={`/admin/polls/${p._id}/edit`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-wash border border-brand-border text-brand-dark text-[11px] font-semibold hover:underline max-w-xs"
                              >
                                <BarChart3 className="w-3 h-3 shrink-0" />
                                <span className="text-caption font-medium">Poll:</span>
                                <span className="truncate">{p.question || 'Linked Poll'}</span>
                              </Link>
                            ) : null
                          )}
                          {assignedCategories.map((cat) =>
                            cat?._id ? (
                              <span
                                key={`mc-${cat._id}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface border border-border text-ink text-[11px] font-semibold max-w-xs"
                              >
                                <FolderKanban className="w-3 h-3 text-brand shrink-0" />
                                <span className="text-caption font-medium">Category:</span>
                                <span className="truncate">{cat.name || 'Category'}</span>
                              </span>
                            ) : null
                          )}
                          {assignedEvents.map((ev) =>
                            ev?._id ? (
                              ev.slug ? (
                                <Link
                                  key={`me-${ev._id}`}
                                  to={`/event/${ev.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent/15 border border-accent/35 text-ink text-[11px] font-semibold hover:underline max-w-xs"
                                >
                                  <Calendar className="w-3 h-3 text-accent shrink-0" />
                                  <span className="text-caption font-medium">Event:</span>
                                  <span className="truncate">
                                    {ev.customTitle || ev.name || 'Event'}
                                  </span>
                                </Link>
                              ) : (
                                <span
                                  key={`me-${ev._id}`}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent/15 border border-accent/35 text-ink text-[11px] font-semibold max-w-xs"
                                >
                                  <Calendar className="w-3 h-3 text-accent shrink-0" />
                                  <span className="text-caption font-medium">Event:</span>
                                  <span className="truncate">
                                    {ev.customTitle || ev.name || 'Event'}
                                  </span>
                                </span>
                              )
                            ) : null
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditMarker(marker)}
                        className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                        title="Edit marker"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteMarkerTarget(marker)}
                        className="p-2 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                        title="Delete marker"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <EventFormModal
        open={modalOpen}
        editing={editing}
        categories={categories}
        onSave={handleSave}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
          setPreCategory('');
        }}
        saving={saving}
        preCategory={preCategory}
      />

      <EventMarkerFormModal
        open={markerModalOpen}
        editing={editingMarker}
        categories={categories}
        onSave={handleSaveMarker}
        onClose={() => {
          setMarkerModalOpen(false);
          setEditingMarker(null);
        }}
        saving={savingMarker}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete Event"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      <ConfirmDialog
        open={Boolean(deleteMarkerTarget)}
        title="Delete Event Marker"
        description={`Are you sure you want to delete "${deleteMarkerTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete Marker"
        onConfirm={handleDeleteMarker}
        onCancel={() => setDeleteMarkerTarget(null)}
        loading={deletingMarker}
      />
    </div>
  );
}
