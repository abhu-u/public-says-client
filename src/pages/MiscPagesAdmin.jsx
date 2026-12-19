import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Files,
  ExternalLink,
  Save,
  RotateCcw,
  Eye,
  EyeOff,
  Clock,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import RichTextEditor from '../components/RichTextEditor';
import ConfirmDialog from '../components/ConfirmDialog';
import BusyLabel from '../components/BusyLabel';

function formatDateTime(dateStr) {
  if (!dateStr) return 'Default template';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Default template';
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MiscPagesAdmin() {
  const { addToast } = useToast();

  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlug, setSelectedSlug] = useState('about-us');

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [content, setContent] = useState('');
  const [isVisible, setIsVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.sitePages.list({ admin: 'true' });
      const items = Array.isArray(list) ? list : [];
      setPages(items);
      if (items.length > 0 && !items.some((p) => p.slug === selectedSlug)) {
        setSelectedSlug(items[0].slug);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load site pages', 'warning');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  const activePage = pages.find((p) => p.slug === selectedSlug) || null;

  useEffect(() => {
    if (!activePage) return;
    setTitle(activePage.title || '');
    setSubtitle(activePage.subtitle || '');
    setContent(activePage.content || '');
    setIsVisible(activePage.isVisible !== false);
  }, [
    activePage?.slug,
    activePage?.title,
    activePage?.subtitle,
    activePage?.content,
    activePage?.isVisible,
  ]);

  const isDirty =
    Boolean(activePage) &&
    (title !== (activePage.title || '') ||
      subtitle !== (activePage.subtitle || '') ||
      content !== (activePage.content || '') ||
      isVisible !== (activePage.isVisible !== false));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!activePage) return;
    if (!title.trim()) {
      addToast('Page title is required', 'warning');
      return;
    }

    setSaving(true);
    try {
      const updated = await api.sitePages.update(activePage.slug, {
        title: title.trim(),
        subtitle: subtitle.trim(),
        content,
        isVisible,
      });
      setPages((prev) =>
        prev.map((p) => (p.slug === updated.slug ? updated : p))
      );
      addToast(`Saved "${updated.title}"`);
    } catch (err) {
      addToast(err.message || 'Failed to save page', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!activePage) return;
    setResetting(true);
    try {
      const reverted = await api.sitePages.reset(activePage.slug);
      setPages((prev) =>
        prev.map((p) => (p.slug === reverted.slug ? reverted : p))
      );
      setResetConfirmOpen(false);
      addToast(`Reset "${reverted.title}" to default content`);
    } catch (err) {
      addToast(err.message || 'Reset failed', 'warning');
    } finally {
      setResetting(false);
    }
  };

  const primaryPages = pages.filter((p) => p.group !== 'Footer');
  const secondaryPages = pages.filter((p) => p.group === 'Footer');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF2F75] to-[#FD4040] text-white flex items-center justify-center shadow-sm">
            <Files className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
              Misc &amp; Info Pages
            </h1>
            <p className="text-xs text-caption mt-0.5">
              Manage content for About Us, Privacy Policy, Terms of Service, Community Guidelines, and footer pages.
            </p>
          </div>
        </div>

        {activePage && activePage.isVisible !== false && (
          <Link
            to={activePage.routePath || `/page/${activePage.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-ink hover:border-brand/50 hover:text-brand transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-brand" />
            View Live Page
          </Link>
        )}
      </div>

      {loading ? (
        <div className="bg-white border border-border rounded-2xl p-10 text-center text-sm text-caption">
          Loading site pages…
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Page Picker Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-border bg-surface/60">
                <p className="text-[11px] font-bold uppercase tracking-wider text-caption">
                  Core Public Pages
                </p>
              </div>
              <div className="divide-y divide-border/80">
                {primaryPages.map((p) => {
                  const selected = p.slug === selectedSlug;
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => setSelectedSlug(p.slug)}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-2 ${
                        selected
                          ? 'bg-[#FFF0F5]/75 border-l-4 border-l-brand'
                          : 'hover:bg-surface/70 border-l-4 border-l-transparent'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink truncate">
                          {p.title}
                        </p>
                        <p className="text-[11px] text-caption truncate mt-0.5">
                          {p.routePath}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                          p.isVisible !== false
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {p.isVisible !== false ? 'Live' : 'Hidden'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {secondaryPages.length > 0 && (
              <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
                <div className="px-4 py-3 border-b border-border bg-surface/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-caption">
                    Additional Footer Pages
                  </p>
                </div>
                <div className="divide-y divide-border/80">
                  {secondaryPages.map((p) => {
                    const selected = p.slug === selectedSlug;
                    return (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => setSelectedSlug(p.slug)}
                        className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-2 ${
                          selected
                            ? 'bg-[#FFF0F5]/75 border-l-4 border-l-brand'
                            : 'hover:bg-surface/70 border-l-4 border-l-transparent'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink truncate">
                            {p.title}
                          </p>
                          <p className="text-[11px] text-caption truncate mt-0.5">
                            {p.routePath}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                            p.isVisible !== false
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {p.isVisible !== false ? 'Live' : 'Hidden'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Page Content Editor */}
          <div className="lg:col-span-8">
            {activePage ? (
              <form
                onSubmit={handleSave}
                className="bg-white border border-border rounded-2xl shadow-sm overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-border bg-surface/50 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-brand-wash text-brand flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-display text-lg font-bold text-ink truncate">
                          {activePage.title}
                        </h2>
                        {activePage.isCustomized ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Customized
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-caption text-[10px] font-semibold">
                            Default Template
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-caption inline-flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        Updated: {formatDateTime(activePage.updatedAt)}
                        {activePage.updatedBy ? ` by ${activePage.updatedBy}` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsVisible((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                      isVisible
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {isVisible ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Visible on User Side</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hidden from User Side</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-ink mb-1.5">
                        Page Title <span className="text-brand">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        maxLength={160}
                        placeholder="Enter page heading"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-ink mb-1.5">
                        Public URL Path
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={activePage.routePath || `/page/${activePage.slug}`}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-surface text-sm text-caption font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Subtitle / Summary <span className="text-caption font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      maxLength={400}
                      placeholder="Short summary shown under the page heading..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Page Content
                    </label>
                    <RichTextEditor
                      value={content}
                      onChange={setContent}
                      placeholder="Write formatted headings, paragraphs, bullet points, and links for this page..."
                    />
                  </div>

                  <div className="pt-2 border-t border-border/80 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setResetConfirmOpen(true)}
                      disabled={saving || resetting || !activePage.isCustomized}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-caption hover:text-ink hover:border-brand/40 transition-colors disabled:opacity-45"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset to Default
                    </button>

                    <div className="flex items-center gap-3">
                      {isDirty && (
                        <span className="text-xs font-semibold text-amber-700">
                          Unsaved changes
                        </span>
                      )}
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF2F75] via-[#FD4040] to-[#FF5A00] text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60"
                      >
                        {saving ? (
                          <BusyLabel>Saving…</BusyLabel>
                        ) : (
                          <>
                            <Save className="w-3.5 h-3.5" />
                            <span>Save Page Content</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            ) : null}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset to Default Content?"
        message={`This will replace your customized "${activePage?.title || 'page'}" content with the built-in Public Says template.`}
        confirmLabel={resetting ? 'Resetting…' : 'Reset Page'}
        danger
        onConfirm={handleReset}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
