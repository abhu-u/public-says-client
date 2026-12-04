import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  X,
  Search,
  Plus,
  BarChart3,
  Check,
  Unlink,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import RichTextEditor from '../components/RichTextEditor';
import PollForm from '../components/PollForm';
import PollSelectorModal from '../components/PollSelectorModal';

function toLocalInputValue(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function ArticleFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);

  // Article fields
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [status, setStatus] = useState('Draft');
  const [scheduledAt, setScheduledAt] = useState('');

  // Linked poll (max 1 poll per article)
  const [selectedPoll, setSelectedPoll] = useState(null);
  const [showPollSelector, setShowPollSelector] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [creatingPoll, setCreatingPoll] = useState(false);

  useEffect(() => {
    api.categories
      .list()
      .then((cats) => {
        setCategories(cats);
        if (!isEdit && cats.length > 0) {
          setCategoryId(cats[0]._id);
        }
      })
      .catch((err) => addToast(err.message, 'warning'));
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit) return;
    setLoading(true);
    api.articles
      .get(id)
      .then((art) => {
        setTitle(art.title || '');
        setExcerpt(art.excerpt || '');
        setContent(art.content || '');
        setFeaturedImage(art.featuredImage || '');
        setCategoryId(art.categoryId?._id || art.categoryId || '');
        setTags(art.tags || []);
        setStatus(art.status || 'Draft');
        setScheduledAt(toLocalInputValue(art.scheduledAt));
        setSelectedPoll(art.pollId || null);
      })
      .catch((err) => {
        addToast(err.message, 'warning');
        navigate('/articles');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const res = await api.uploadImage(file);
      setFeaturedImage(res.url);
      addToast('Featured image uploaded');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setUploadingImage(false);
    }
  };

  const addTag = (raw) => {
    const cleaned = raw.trim().replace(/^#/, '');
    if (cleaned && !tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const handleCreatePollInFlow = async (pollPayload) => {
    try {
      setCreatingPoll(true);
      const created = await api.polls.create(pollPayload);
      setSelectedPoll(created);
      setShowPollModal(false);
      addToast('Poll created and linked to article');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setCreatingPoll(false);
    }
  };

  const handleSaveArticle = async (e, overrideStatus = null) => {
    if (e) e.preventDefault();

    if (!title.trim()) {
      addToast('Article title is required', 'warning');
      return;
    }
    if (!categoryId) {
      addToast('Please select a category', 'warning');
      return;
    }

    const finalStatus = overrideStatus || status;
    if (finalStatus === 'Scheduled' && !scheduledAt) {
      addToast('Please select a scheduled publish date and time', 'warning');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        title: title.trim(),
        excerpt: excerpt.trim(),
        content,
        featuredImage: featuredImage.trim(),
        categoryId,
        tags,
        status: finalStatus,
        scheduledAt:
          finalStatus === 'Scheduled' && scheduledAt
            ? new Date(scheduledAt).toISOString()
            : null,
        pollId: selectedPoll ? selectedPoll._id : null,
      };

      if (isEdit) {
        await api.articles.update(id, payload);
        addToast('Article updated');
      } else {
        await api.articles.create(payload);
        addToast('Article created');
      }
      navigate('/admin/articles');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-caption">Loading article...</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/articles"
            className="p-2 rounded-md bg-surface border border-border text-muted hover:text-ink transition-colors"
            title="Back to articles"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
              {isEdit ? 'Edit Article' : 'Create Article'}
            </h1>
            <p className="text-xs sm:text-sm text-muted">
              Format your story, upload one featured image, and link a poll.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveArticle(null, 'Draft')}
            className="px-4 py-2.5 rounded-md bg-surface border border-border text-ink hover:bg-brand-wash text-sm font-semibold transition-colors disabled:opacity-60"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              handleSaveArticle(null, status === 'Scheduled' ? 'Scheduled' : 'Published')
            }
            className="px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : status === 'Scheduled'
              ? 'Schedule Article'
              : isEdit
              ? 'Update & Publish'
              : 'Publish Article'}
          </button>
        </div>
      </div>

      <form onSubmit={(e) => handleSaveArticle(e)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Editorial Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-ink mb-2">
                Article Title <span className="text-accent">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a clear, compelling headline..."
                className="w-full px-4 py-3 rounded-md border border-border text-base font-display font-semibold text-ink placeholder:text-caption focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-2">
                Short Description / Excerpt
              </label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="A brief 1-2 sentence summary shown in article cards..."
                className="w-full px-4 py-2.5 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand resize-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-sm font-semibold text-ink">
                  Article Content
                </label>
                <span className="text-xs text-caption">
                  Text formatting only (no embedded body images)
                </span>
              </div>
              <RichTextEditor value={content} onChange={setContent} />
            </div>
          </div>

          {/* Poll Linking Section (Flow A & Flow B) */}
          <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-semibold text-lg text-ink flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-brand" />
                  Linked Poll
                </h2>
                <p className="text-xs text-caption mt-0.5">
                  Each article can link to 1 poll. Existing polls can be shared across multiple articles.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowPollSelector(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-surface border border-border text-ink hover:border-brand hover:text-brand text-xs font-semibold transition-colors"
                >
                  <Search className="w-4 h-4" />
                  {selectedPoll ? 'Change Poll' : 'Select Existing Poll'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPollModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create New Poll
                </button>
              </div>
            </div>

            {selectedPoll ? (
              <div className="p-4 rounded-md border border-brand-border bg-brand-wash/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-brand text-white text-[11px] font-semibold">
                      Linked
                    </span>
                    <span className="text-xs font-medium text-caption">
                      Status: {selectedPoll.status}
                    </span>
                  </div>
                  <p className="font-display font-semibold text-base text-ink">
                    {selectedPoll.question}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedPoll.options?.map((opt, idx) => (
                      <span
                        key={opt._id || idx}
                        className="px-2.5 py-0.5 rounded-full bg-white border border-border text-xs text-muted"
                      >
                        {opt.text}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPoll(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white border border-border text-xs font-semibold text-muted hover:text-ink shrink-0"
                >
                  <Unlink className="w-3.5 h-3.5" /> Unlink
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowPollSelector(true)}
                className="w-full p-5 rounded-md border border-dashed border-border bg-surface/60 hover:border-brand hover:bg-brand-wash/20 transition-colors text-center"
              >
                <Search className="w-5 h-5 text-brand mx-auto mb-1.5" />
                <p className="text-sm font-semibold text-ink">
                  Browse &amp; Search Existing Polls
                </p>
                <p className="text-xs text-caption mt-0.5">
                  Opens a searchable, paginated poll selector to link an existing poll.
                </p>
              </button>
            )}
          </div>
        </div>

        {/* Right Metadata Column */}
        <div className="space-y-6">
          {/* Featured Image (1 per article) */}
          <div className="bg-white border border-border rounded-lg p-5 space-y-4">
            <div>
              <h3 className="font-display font-semibold text-base text-ink">
                Featured Image
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Only one featured image per article.
              </p>
            </div>

            {featuredImage ? (
              <div className="relative rounded-md overflow-hidden border border-border bg-surface">
                <img
                  src={featuredImage}
                  alt="Featured preview"
                  className="w-full h-44 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setFeaturedImage('')}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-ink hover:bg-white border border-border"
                  title="Remove featured image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-brand rounded-md p-6 cursor-pointer bg-surface/60 transition-colors text-center">
                <Upload className="w-6 h-6 text-brand mb-2" />
                <span className="text-sm font-semibold text-ink">
                  {uploadingImage ? 'Uploading...' : 'Upload Featured Image'}
                </span>
                <span className="text-xs text-caption mt-1">
                  PNG, JPG, WebP up to 5MB
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>
            )}

            <div>
              <label className="block text-xs font-medium text-caption mb-1">
                Or paste image URL
              </label>
              <input
                type="url"
                value={featuredImage}
                onChange={(e) => setFeaturedImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          {/* Publishing & Category */}
          <div className="bg-white border border-border rounded-lg p-5 space-y-4">
            <h3 className="font-display font-semibold text-base text-ink">
              Publishing Details
            </h3>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">
                Category <span className="text-accent">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Scheduled">Scheduled</option>
              </select>
            </div>

            {status === 'Scheduled' && (
              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Schedule Date &amp; Time <span className="text-accent">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">
                Tags
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder="Type tag & press Enter"
                  className="flex-1 px-3 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
                <button
                  type="button"
                  onClick={() => addTag(tagInput)}
                  className="px-3 py-2 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold"
                >
                  Add
                </button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border text-xs font-medium text-ink"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                        className="text-caption hover:text-ink"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Paginated Poll Selector Modal (handles 100+ polls) */}
      <PollSelectorModal
        open={showPollSelector}
        selectedPollId={selectedPoll?._id}
        onSelect={(poll) => setSelectedPoll(poll)}
        onClose={() => setShowPollSelector(false)}
      />

      {/* Flow A Modal: Create Poll directly from Article creation flow */}
      {showPollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
          <div className="bg-surface border border-border rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display font-bold text-xl text-ink">
                  Create &amp; Link Poll
                </h2>
                <p className="text-xs text-caption mt-0.5">
                  This poll will be saved to Manage Polls and linked to this article.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPollModal(false)}
                className="p-1.5 rounded-sm text-caption hover:text-ink bg-white border border-border"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <PollForm
              onSubmit={handleCreatePollInFlow}
              onCancel={() => setShowPollModal(false)}
              submitLabel="Create & Link Poll"
              saving={creatingPoll}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
}

