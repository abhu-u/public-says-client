import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Megaphone,
  ExternalLink,
  X,
  Check,
  RotateCcw,
  LayoutTemplate,
  ArrowUp,
  ArrowDown,
  Save,
  FolderKanban,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';

const LIMIT = 10;

const STATUS_BADGES = {
  Active: 'bg-brand-wash text-brand-dark',
  Paused: 'bg-accent/15 text-ink',
  Ended: 'bg-surface text-muted border border-border',
};

function SponsorshipModal({ open, editing, categories, polls, events, onSave, onClose, saving }) {
  const [sponsorName, setSponsorName] = useState('');
  const [tagline, setTagline] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [placement, setPlacement] = useState('Homepage');
  const [contentType, setContentType] = useState('Sponsored Event');
  const [eventId, setEventId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [pollId, setPollId] = useState('');
  const [budget, setBudget] = useState('0');
  const [impressions, setImpressions] = useState('0');
  const [clicks, setClicks] = useState('0');
  const [status, setStatus] = useState('Active');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setSponsorName(editing.sponsorName || '');
      setTagline(editing.tagline || '');
      setLogoUrl(editing.logoUrl || '');
      setWebsiteUrl(editing.websiteUrl || '');
      setPlacement(editing.placement || 'Homepage');
      setContentType(editing.contentType || 'Sponsored Content');
      setEventId(editing.eventId?._id || editing.eventId || '');
      setCategoryId(editing.categoryId?._id || editing.categoryId || '');
      setPollId(editing.pollId?._id || editing.pollId || '');
      setBudget(String(editing.budget ?? 0));
      setImpressions(String(editing.impressions ?? 0));
      setClicks(String(editing.clicks ?? 0));
      setStatus(editing.status || 'Active');
      setStartDate(editing.startDate ? editing.startDate.slice(0, 10) : '');
      setEndDate(editing.endDate ? editing.endDate.slice(0, 10) : '');
      setNotes(editing.notes || '');
    } else {
      setSponsorName('');
      setTagline('');
      setLogoUrl('');
      setWebsiteUrl('');
      setPlacement('Homepage');
      setContentType('Sponsored Event');
      setEventId('');
      setCategoryId('');
      setPollId('');
      setBudget('0');
      setImpressions('0');
      setClicks('0');
      setStatus('Active');
      setStartDate('');
      setEndDate('');
      setNotes('');
    }
    setError('');
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!sponsorName.trim()) {
      setError('Sponsor name is required.');
      return;
    }
    onSave({
      sponsorName: sponsorName.trim(),
      tagline: tagline.trim(),
      logoUrl: logoUrl.trim(),
      websiteUrl: websiteUrl.trim(),
      placement,
      contentType,
      eventId: eventId || null,
      categoryId: categoryId || null,
      pollId: pollId || null,
      budget: Number(budget) || 0,
      impressions: Number(impressions) || 0,
      clicks: Number(clicks) || 0,
      status,
      startDate: startDate || null,
      endDate: endDate || null,
      notes: notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display font-bold text-xl text-ink">
              {editing ? 'Edit Sponsorship' : 'Add Sponsorship'}
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Configure sponsor placement, campaign dates, and performance tracking.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">
                Sponsor Name <span className="text-accent">*</span>
              </label>
              <input
                type="text"
                value={sponsorName}
                onChange={(e) => setSponsorName(e.target.value)}
                placeholder="e.g., Acme Mobility"
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
                <option value="Ended">Ended</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Short sponsor message…"
              className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Website URL</label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Logo URL</label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Placement</label>
              <select
                value={placement}
                onChange={(e) => setPlacement(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="Homepage">Homepage</option>
                <option value="Category Page">Category Page</option>
                <option value="Events Page">Events Page</option>
                <option value="Poll Card">Poll Card</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Content Type</label>
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="Sponsored Event">Sponsored Event</option>
                <option value="Highlighted Event">Highlighted Event</option>
                <option value="Sponsored Content">Sponsored Content</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">
                Promoted Event
              </label>
              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="">None</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.customTitle || ev.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">
                Target Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="">All / None</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Target Poll</label>
              <select
                value={pollId}
                onChange={(e) => setPollId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="">None</option>
                {polls.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.question}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Budget (₹)</label>
              <input
                type="number"
                min="0"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Impressions</label>
              <input
                type="number"
                min="0"
                value={impressions}
                onChange={(e) => setImpressions(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Clicks</label>
              <input
                type="number"
                min="0"
                value={clicks}
                onChange={(e) => setClicks(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal campaign notes…"
              className="w-full px-3.5 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-md bg-surface text-muted hover:text-ink text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Sponsorship'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ArticlePickerModal({ open, title, maxItems, selectedIds, categoryFilterId = '', onToggle, onClose }) {
  const [articles, setArticles] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilterId]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.articles.list({
          status: 'Published',
          categoryId: categoryFilterId,
          search: search.trim(),
          page,
          limit: 8,
        });
        if (!active) return;
        setArticles(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch {
        if (active) setArticles([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [open, page, search, categoryFilterId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-2xl w-full max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h3 className="font-display font-bold text-lg text-ink">{title}</h3>
            <p className="text-xs text-caption">
              Select up to {maxItems} published items ({selectedIds.length}/{maxItems} selected)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-surface border-b border-border">
          <div className="relative">
            <Search className="w-4 h-4 text-caption absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search published articles / polls…"
              autoFocus
              className="w-full pl-9 pr-4 py-2 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {loading ? (
            <p className="p-8 text-center text-sm text-caption">Loading…</p>
          ) : articles.length === 0 ? (
            <p className="p-8 text-center text-sm text-caption">No matching articles found.</p>
          ) : (
            articles.map((art) => {
              const isSelected = selectedIds.includes(art._id);
              const disabled = !isSelected && selectedIds.length >= maxItems;
              return (
                <button
                  key={art._id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggle(art)}
                  className={`w-full text-left px-5 py-3 flex items-center justify-between gap-3 transition-colors disabled:opacity-40 ${
                    isSelected ? 'bg-brand-wash/50' : 'hover:bg-surface'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">
                      {art.pollId?.question || art.title}
                    </p>
                    <p className="text-xs text-caption truncate">
                      {art.categoryId?.name || 'Uncategorized'} · {art.views || 0} views
                    </p>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-sm border flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-brand border-brand text-white' : 'bg-white border-border'
                    }`}
                  >
                    {isSelected && <Check className="w-4 h-4" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-5 pb-4 bg-white rounded-b-lg">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={8}
            onPageChange={setPage}
            compact
            itemLabel="articles"
          />
        </div>
      </div>
    </div>
  );
}

function HomepagePlacementsSection({ categories }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [heroCount, setHeroCount] = useState(5);
  const [heroArticles, setHeroArticles] = useState([]);
  const [rhsArticles, setRhsArticles] = useState([]);
  const [catHighlights, setCatHighlights] = useState({});
  const [picker, setPicker] = useState(null);

  useEffect(() => {
    api.siteConfig
      .getHomepage()
      .then((cfg) => {
        setHeroCount(cfg.heroCount || 5);
        setHeroArticles(cfg.heroArticles || []);
        setRhsArticles(cfg.rhsArticles || []);

        const map = {};
        for (const ch of cfg.categoryHighlights || []) {
          map[String(ch.categoryId)] = ch.articles || [];
        }
        setCatHighlights(map);
      })
      .catch((err) => addToast(err.message, 'warning'))
      .finally(() => setLoading(false));
  }, []);

  const toggleInList = (list, setList, item, max) => {
    const exists = list.some((x) => x._id === item._id);
    if (exists) {
      setList(list.filter((x) => x._id !== item._id));
    } else if (list.length < max) {
      setList([...list, item]);
    }
  };

  const moveItem = (list, setList, idx, dir) => {
    const next = [...list];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setList(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const categoryHighlights = Object.entries(catHighlights)
        .filter(([, arr]) => arr.length > 0)
        .map(([categoryId, arr]) => ({
          categoryId,
          articleIds: arr.map((a) => a._id),
        }));

      await api.siteConfig.updateHomepage({
        heroCount,
        heroArticleIds: heroArticles.map((a) => a._id),
        rhsArticleIds: rhsArticles.map((a) => a._id),
        categoryHighlights,
      });
      addToast('Homepage & category highlights saved');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-caption">Loading homepage configuration…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface border border-border rounded-lg p-4">
        <div>
          <h2 className="font-display font-bold text-lg text-ink">
            Homepage &amp; Category Highlights
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Control which polls and articles appear in the Homepage Hero, Right-Hand Sidebar, and per-category highlights.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors shrink-0 disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save Placements'}
        </button>
      </div>

      {/* Hero + RHS Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-border rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4 text-brand" />
                Hero Section ({heroArticles.length}/{heroCount})
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Choose 4 or 5 featured items. Leave empty to auto-show top popular stories.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={heroCount}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setHeroCount(val);
                  setHeroArticles((prev) => prev.slice(0, val));
                }}
                className="px-2.5 py-1.5 rounded-md border border-border bg-surface text-xs font-semibold text-ink"
              >
                <option value={4}>4 items</option>
                <option value={5}>5 items</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setPicker({
                    mode: 'hero',
                    title: 'Select Hero Section Items',
                    max: heroCount,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Select
              </button>
            </div>
          </div>

          {heroArticles.length === 0 ? (
            <p className="text-xs text-caption bg-surface border border-border rounded-md p-4 text-center">
              Auto mode: showing top {heroCount} popular stories. Click Select to pin specific items.
            </p>
          ) : (
            <div className="divide-y divide-border border border-border rounded-md">
              {heroArticles.map((art, idx) => (
                <div key={art._id} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">
                      {idx + 1}. {art.pollId?.question || art.title}
                    </p>
                    <p className="text-[11px] text-caption">{art.categoryId?.name}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(heroArticles, setHeroArticles, idx, -1)}
                      disabled={idx === 0}
                      className="p-1 text-caption hover:text-ink disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(heroArticles, setHeroArticles, idx, 1)}
                      disabled={idx === heroArticles.length - 1}
                      className="p-1 text-caption hover:text-ink disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setHeroArticles((prev) => prev.filter((x) => x._id !== art._id))
                      }
                      className="p-1 text-caption hover:text-ink"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-border rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-lg text-ink">
                Right-Hand Sidebar ({rhsArticles.length}/4)
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Select up to 4 items for the homepage RHS. Leave empty for 4 latest stories.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setPicker({
                  mode: 'rhs',
                  title: 'Select 4 Right-Hand Sidebar Items',
                  max: 4,
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Select
            </button>
          </div>

          {rhsArticles.length === 0 ? (
            <p className="text-xs text-caption bg-surface border border-border rounded-md p-4 text-center">
              Auto mode: showing 4 latest stories. Click Select to choose exact RHS items.
            </p>
          ) : (
            <div className="divide-y divide-border border border-border rounded-md">
              {rhsArticles.map((art, idx) => (
                <div key={art._id} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">
                      {idx + 1}. {art.pollId?.question || art.title}
                    </p>
                    <p className="text-[11px] text-caption">{art.categoryId?.name}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(rhsArticles, setRhsArticles, idx, -1)}
                      disabled={idx === 0}
                      className="p-1 text-caption hover:text-ink disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(rhsArticles, setRhsArticles, idx, 1)}
                      disabled={idx === rhsArticles.length - 1}
                      className="p-1 text-caption hover:text-ink disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRhsArticles((prev) => prev.filter((x) => x._id !== art._id))
                      }
                      className="p-1 text-caption hover:text-ink"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category Highlights Management */}
      <div className="bg-white border border-border rounded-lg p-5 space-y-4">
        <div>
          <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-brand" />
            Category Highlights on Homepage
          </h3>
          <p className="text-xs text-caption mt-0.5">
            Highlight up to 4 articles per category (1st item appears as the lead card). Leave empty to auto-populate.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => {
            const list = catHighlights[cat._id] || [];
            return (
              <div
                key={cat._id}
                className="p-4 rounded-md bg-surface border border-border space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display font-semibold text-base text-ink">
                      {cat.name}
                    </h4>
                    <p className="text-[11px] text-caption">
                      {list.length}/4 highlighted on homepage
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPicker({
                        mode: 'category',
                        categoryId: cat._id,
                        title: `Highlight Articles in ${cat.name}`,
                        max: 4,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-border text-xs font-semibold text-brand hover:border-brand"
                  >
                    <Plus className="w-3.5 h-3.5" /> Assign
                  </button>
                </div>

                {list.length > 0 && (
                  <div className="space-y-1.5">
                    {list.map((art, idx) => (
                      <div
                        key={art._id}
                        className="px-3 py-2 rounded-sm bg-white border border-border flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-ink truncate">
                          {idx === 0 ? '★ ' : `${idx + 1}. `}
                          {art.pollId?.question || art.title}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCatHighlights((prev) => ({
                              ...prev,
                              [cat._id]: (prev[cat._id] || []).filter((x) => x._id !== art._id),
                            }))
                          }
                          className="text-caption hover:text-ink shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {picker && (
        <ArticlePickerModal
          open={Boolean(picker)}
          title={picker.title}
          maxItems={picker.max}
          categoryFilterId={picker.categoryId || ''}
          selectedIds={
            picker.mode === 'hero'
              ? heroArticles.map((a) => a._id)
              : picker.mode === 'rhs'
              ? rhsArticles.map((a) => a._id)
              : (catHighlights[picker.categoryId] || []).map((a) => a._id)
          }
          onToggle={(art) => {
            if (picker.mode === 'hero') {
              toggleInList(heroArticles, setHeroArticles, art, heroCount);
            } else if (picker.mode === 'rhs') {
              toggleInList(rhsArticles, setRhsArticles, art, 4);
            } else if (picker.mode === 'category') {
              const cur = catHighlights[picker.categoryId] || [];
              const exists = cur.some((x) => x._id === art._id);
              const next = exists
                ? cur.filter((x) => x._id !== art._id)
                : cur.length < 4
                ? [...cur, art]
                : cur;
              setCatHighlights((prev) => ({ ...prev, [picker.categoryId]: next }));
            }
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}

export default function SponsorshipsPage() {
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [categories, setCategories] = useState([]);
  const [polls, setPolls] = useState([]);
  const [events, setEvents] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [placementFilter, setPlacementFilter] = useState('');

  const [activeTab, setActiveTab] = useState('campaigns');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.categories.list().then(setCategories).catch(() => {});
    api.polls.list({ page: 1, limit: 50 }).then((res) => setPolls(res.items || [])).catch(() => {});
    api.events.list({ sort: 'latest' }).then((res) => setEvents(Array.isArray(res) ? res : res.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, placementFilter]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.sponsorships.list({
        page,
        limit: LIMIT,
        search: search.trim(),
        status: statusFilter,
        placement: placementFilter,
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, placementFilter]);

  useEffect(() => {
    const t = setTimeout(fetchItems, 200);
    return () => clearTimeout(t);
  }, [fetchItems]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        const updated = await api.sponsorships.update(editing._id, payload);
        setItems((prev) => prev.map((x) => (x._id === updated._id ? updated : x)));
        addToast('Sponsorship updated');
      } else {
        await api.sponsorships.create(payload);
        addToast('Sponsorship created');
        fetchItems();
      }
      setModalOpen(false);
      setEditing(null);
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
      await api.sponsorships.remove(deleteTarget._id);
      setItems((prev) => prev.filter((x) => x._id !== deleteTarget._id));
      addToast('Sponsorship deleted');
      setDeleteTarget(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = items.filter((i) => i.status === 'Active').length;
  const totalBudget = items.reduce((s, i) => s + (i.budget || 0), 0);
  const totalImpressions = items.reduce((s, i) => s + (i.impressions || 0), 0);
  const totalClicks = items.reduce((s, i) => s + (i.clicks || 0), 0);
  const hasFilters = search || statusFilter || placementFilter;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            Sponsorship Management
          </h1>
          <p className="text-sm text-muted mt-1">
            Create, monitor, and manage sponsor placements across polls, categories, and events.
          </p>
        </div>

        {activeTab === 'campaigns' && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Sponsorship
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab('campaigns')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'campaigns'
              ? 'border-brand text-brand'
              : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          Sponsorship Campaigns
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('homepage')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'homepage'
              ? 'border-brand text-brand'
              : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <LayoutTemplate className="w-4 h-4" />
          Homepage &amp; Category Placements
        </button>
      </div>

      {activeTab === 'homepage' ? (
        <HomepagePlacementsSection categories={categories} />
      ) : (
        <>
          {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-lg p-4">
          <p className="text-xs text-caption font-semibold">Active Campaigns</p>
          <p className="font-display font-bold text-2xl text-ink mt-1">{activeCount}</p>
        </div>
        <div className="bg-surface border border-border rounded-lg p-4">
          <p className="text-xs text-caption font-semibold">Total Budget</p>
          <p className="font-display font-bold text-2xl text-ink mt-1">
            ₹{totalBudget.toLocaleString()}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-lg p-4">
          <p className="text-xs text-caption font-semibold">Impressions</p>
          <p className="font-display font-bold text-2xl text-ink mt-1">
            {totalImpressions.toLocaleString()}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-lg p-4">
          <p className="text-xs text-caption font-semibold">Clicks</p>
          <p className="font-display font-bold text-2xl text-ink mt-1">
            {totalClicks.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-border rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sponsors or notes…"
              className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>

          <select
            value={placementFilter}
            onChange={(e) => setPlacementFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
          >
            <option value="">All Placements</option>
            <option value="Poll Card">Poll Card</option>
            <option value="Homepage Banner">Homepage Banner</option>
            <option value="Category Page">Category Page</option>
            <option value="Event Page">Event Page</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Ended">Ended</option>
          </select>
        </div>

        {hasFilters && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPlacementFilter('');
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
      <div className="bg-white border border-border rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-caption">Loading sponsorships…</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-md bg-brand-wash text-brand flex items-center justify-center mx-auto">
              <Megaphone className="w-6 h-6" />
            </div>
            <p className="font-display font-semibold text-lg text-ink">No sponsorships yet</p>
            <p className="text-sm text-caption">
              Click &ldquo;Add Sponsorship&rdquo; to create your first sponsor campaign.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-caption">
                  <th className="py-3.5 px-5">Sponsor</th>
                  <th className="py-3.5 px-4">Placement</th>
                  <th className="py-3.5 px-4">Target</th>
                  <th className="py-3.5 px-4">Budget</th>
                  <th className="py-3.5 px-4">Performance</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-surface/60 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        {item.logoUrl && (
                          <img
                            src={item.logoUrl}
                            alt={item.sponsorName}
                            className="w-9 h-9 rounded-sm object-cover border border-border"
                          />
                        )}
                        <div>
                          <p className="font-display font-semibold text-ink">
                            {item.sponsorName}
                          </p>
                          {item.tagline && (
                            <p className="text-xs text-caption line-clamp-1">{item.tagline}</p>
                          )}
                          {item.websiteUrl && (
                            <a
                              href={item.websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-brand hover:underline"
                            >
                              Visit site <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-xs font-medium text-ink whitespace-nowrap">
                      {item.placement}
                    </td>

                    <td className="py-4 px-4 text-xs text-muted max-w-xs">
                      {item.categoryId?.name && <div>Category: {item.categoryId.name}</div>}
                      {item.pollId?.question && (
                        <div className="truncate">Poll: {item.pollId.question}</div>
                      )}
                      {!item.categoryId && !item.pollId && (
                        <span className="text-caption">Global</span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-xs font-semibold text-ink whitespace-nowrap">
                      ₹{(item.budget || 0).toLocaleString()}
                    </td>

                    <td className="py-4 px-4 text-xs text-muted whitespace-nowrap">
                      <div>{(item.impressions || 0).toLocaleString()} imp.</div>
                      <div>{(item.clicks || 0).toLocaleString()} clicks</div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          STATUS_BADGES[item.status] || STATUS_BADGES.Active
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td className="py-4 px-5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(item);
                            setModalOpen(true);
                          }}
                          className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash"
                          title="Edit sponsorship"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="p-2 rounded-sm text-muted hover:text-ink hover:bg-surface"
                          title="Delete sponsorship"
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
        limit={LIMIT}
        onPageChange={setPage}
        itemLabel="sponsorships"
      />

      <SponsorshipModal
        open={modalOpen}
        editing={editing}
        categories={categories}
        polls={polls}
        events={events}
        onSave={handleSave}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        saving={saving}
      />

          <ConfirmDialog
            open={Boolean(deleteTarget)}
            title="Delete Sponsorship"
            description={`Are you sure you want to delete "${deleteTarget?.sponsorName}"?`}
            confirmLabel="Delete Sponsorship"
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
            loading={deleting}
          />
        </>
      )}
    </div>
  );
}

