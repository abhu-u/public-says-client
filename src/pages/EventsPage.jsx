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
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import CustomSelect from '../components/CustomSelect';
import DateTimePicker from '../components/DateTimePicker';
import ModalPortal from '../components/ModalPortal';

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
function EventFormModal({ open, editing, categories, markers, onSave, onClose, saving, preCategory }) {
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
  const [markerId, setMarkerId] = useState('');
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
      setMarkerId(editing.markerId?._id || editing.markerId || '');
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
      setMarkerId('');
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
      markerId: markerId || null,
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
                  <Upload className="w-4 h-4 text-brand" />
                  {uploadingImage ? 'Uploading…' : 'Upload Image'}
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

          {/* Event Marker */}
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Event Marker <span className="text-xs font-normal text-caption">(auto-applies to linked polls &amp; articles)</span>
            </label>
            <select
              value={markerId}
              onChange={(e) => setMarkerId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
            >
              <option value="">No Marker</option>
              {(markers || []).map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      selected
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
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                        checked ? 'bg-brand-wash/50' : 'hover:bg-surface'
                      }`}
                    >
                      <span className="text-xs font-medium text-ink truncate">{p.question}</span>
                      <span
                        className={`w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 ${
                          checked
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
              <Check className="w-4 h-4" />
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Event'}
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
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 ${
                    isPast ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="shrink-0 w-14 text-center">
                      <div
                        className={`rounded-md px-2 py-1.5 ${
                          isToday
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

/* ─── Main Page ─── */
export default function EventsPage() {
  const { addToast } = useToast();
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [markers, setMarkers] = useState([]);
  const [newMarkerName, setNewMarkerName] = useState('');
  const [newMarkerColor, setNewMarkerColor] = useState('#FD4040');
  const [creatingMarker, setCreatingMarker] = useState(false);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [preCategory, setPreCategory] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.categories.list().then(setCategories).catch(() => {});
    api.eventMarkers.list().then(setMarkers).catch(() => {});
  }, []);

  const handleCreateMarker = async (e) => {
    e.preventDefault();
    if (!newMarkerName.trim()) return;
    setCreatingMarker(true);
    try {
      const created = await api.eventMarkers.create({
        name: newMarkerName.trim(),
        color: newMarkerColor,
      });
      setMarkers((prev) => [...prev, created]);
      setNewMarkerName('');
      addToast('Event marker created');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setCreatingMarker(false);
    }
  };

  const handleDeleteMarker = async (id) => {
    try {
      await api.eventMarkers.remove(id);
      setMarkers((prev) => prev.filter((m) => m._id !== id));
      addToast('Event marker deleted');
    } catch (err) {
      addToast(err.message, 'warning');
    }
  };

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

  const hasFilters = search || filterCategoryId;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            Events
          </h1>
          <p className="text-sm text-muted mt-1">
            Schedule events with optional end dates &amp; times, assign categories, and link multiple polls.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Event
        </button>
      </div>

      {/* Event Markers Management */}
      <div className="bg-white border border-border rounded-lg p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-sm text-ink">
              Event Markers
            </h2>
            <p className="text-xs text-caption">
              Create markers (e.g. FIFA World Cup) to tag events, polls, and articles across analytics.
            </p>
          </div>
          <form onSubmit={handleCreateMarker} className="flex items-center gap-2">
            <input
              type="color"
              value={newMarkerColor}
              onChange={(e) => setNewMarkerColor(e.target.value)}
              title="Marker color"
              className="w-9 h-9 rounded border border-border cursor-pointer p-0.5 bg-white"
            />
            <input
              type="text"
              value={newMarkerName}
              onChange={(e) => setNewMarkerName(e.target.value)}
              placeholder="New marker name…"
              className="px-3 py-2 rounded-md border border-border bg-white text-xs text-ink focus:outline-none focus:border-brand"
            />
            <button
              type="submit"
              disabled={creatingMarker || !newMarkerName.trim()}
              className="px-3.5 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold disabled:opacity-50"
            >
              Add Marker
            </button>
          </form>
        </div>
        {markers.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {markers.map((m) => (
              <span
                key={m._id}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-xs font-semibold text-ink"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: m.color || '#FD4040' }}
                />
                {m.name}
                <button
                  type="button"
                  onClick={() => handleDeleteMarker(m._id)}
                  className="text-caption hover:text-ink"
                  title="Delete marker"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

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

      <EventFormModal
        open={modalOpen}
        editing={editing}
        categories={categories}
        markers={markers}
        onSave={handleSave}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
          setPreCategory('');
        }}
        saving={saving}
        preCategory={preCategory}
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
    </div>
  );
}
