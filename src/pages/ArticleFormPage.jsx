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
  Pencil,
  Copy,
  ExternalLink,
  Link2,
  Share2,
  Crop,
  Eye,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import RichTextEditor from '../components/RichTextEditor';
import PollForm from '../components/PollForm';
import PollSelectorModal from '../components/PollSelectorModal';
import ShareEmbedModal from '../components/ShareEmbedModal';
import ImageCropModal from '../components/ImageCropModal';
import CustomSelect from '../components/CustomSelect';
import DateTimePicker from '../components/DateTimePicker';
import ModalPortal from '../components/ModalPortal';
import { getImageFitClass } from '../utils/articleDisplay';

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
  const [featuredImageFit, setFeaturedImageFit] = useState('cover');
  const [featuredImagePosition, setFeaturedImagePosition] = useState('50% 50%');
  const [heroImage, setHeroImage] = useState('');
  const [heroImageFit, setHeroImageFit] = useState('cover');
  const [heroImagePosition, setHeroImagePosition] = useState('50% 50%');
  const [uploadingHeroImage, setUploadingHeroImage] = useState(false);
  const [cropTarget, setCropTarget] = useState(null); // 'featured' | 'hero' | null
  const [galleryImages, setGalleryImages] = useState([]);
  const [shareImage, setShareImage] = useState('');
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [status, setStatus] = useState('Draft');
  const [slug, setSlug] = useState('');
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [confirmSaveStatus, setConfirmSaveStatus] = useState(null);
  const [confirmPreviewOpen, setConfirmPreviewOpen] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharePollData, setSharePollData] = useState(null);
  const [loadingShare, setLoadingShare] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');

  // Linked poll (max 1 poll per article)
  const [selectedPoll, setSelectedPoll] = useState(null);
  const [showPollSelector, setShowPollSelector] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [editingPollData, setEditingPollData] = useState(null);
  const [loadingPollEdit, setLoadingPollEdit] = useState(false);
  const [savingPoll, setSavingPoll] = useState(false);

  useEffect(() => {
    api.categories
      .list({ excludeSystem: 'true' })
      .then((res) => {
        const list = (Array.isArray(res) ? res : res.items || []).filter(
          (c) => !c.isSystem && c.slug !== 'home'
        );
        setCategories(list);
        if (!isEdit && list.length > 0) {
          setCategoryId(list[0]._id);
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
        setFeaturedImageFit(art.featuredImageFit || 'cover');
        setFeaturedImagePosition(art.featuredImagePosition || '50% 50%');
        setHeroImage(art.heroImage || '');
        setHeroImageFit(art.heroImageFit || 'cover');
        setHeroImagePosition(art.heroImagePosition || '50% 50%');
        setGalleryImages(art.galleryImages || []);
        setShareImage(art.shareImage || '');
        setYoutubeUrl(art.youtubeUrl || '');
        setCategoryId(art.categoryId?._id || art.categoryId || '');
        setTags(art.tags || []);
        setStatus(art.status || 'Draft');
        setSlug(art.slug || '');
        setScheduledAt(toLocalInputValue(art.scheduledAt));
        setSelectedPoll(art.pollId || null);
        setInitialSnapshot(
          JSON.stringify({
            title: (art.title || '').trim(),
            excerpt: (art.excerpt || '').trim(),
            content: art.content || '',
            featuredImage: (art.featuredImage || '').trim(),
            featuredImageFit: art.featuredImageFit || 'cover',
            featuredImagePosition: art.featuredImagePosition || '50% 50%',
            heroImage: (art.heroImage || '').trim(),
            heroImageFit: art.heroImageFit || 'cover',
            heroImagePosition: art.heroImagePosition || '50% 50%',
            galleryImages: (art.galleryImages || []).map((u) => u.trim()).filter(Boolean),
            shareImage: (art.shareImage || '').trim(),
            youtubeUrl: (art.youtubeUrl || '').trim(),
            categoryId: art.categoryId?._id || art.categoryId || null,
            tags: art.tags || [],
            status: art.status || 'Draft',
            scheduledAt:
              (art.status || 'Draft') === 'Scheduled' && art.scheduledAt
                ? new Date(toLocalInputValue(art.scheduledAt)).toISOString()
                : null,
            pollId: art.pollId?._id || art.pollId || null,
          })
        );
      })
      .catch((err) => {
        addToast(err.message, 'warning');
        navigate('/articles');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingGallery(true);
    try {
      const urls = [];
      for (const f of files) {
        const res = await api.uploadImage(f);
        if (res?.url) urls.push(res.url);
      }
      if (urls.length > 0) {
        setGalleryImages((prev) => [...prev, ...urls]);
        addToast(`${urls.length} gallery image(s) added`);
      }
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const res = await api.uploadImage(file);
      setFeaturedImage(res.url);
      setFeaturedImagePosition('50% 50%');
      addToast('Featured image uploaded');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleHeroImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingHeroImage(true);
      const res = await api.uploadImage(file);
      setHeroImage(res.url);
      setHeroImagePosition('50% 50%');
      addToast('Hero card image uploaded');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setUploadingHeroImage(false);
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

  const openCreatePollModal = () => {
    setEditingPollData(null);
    setShowPollModal(true);
  };

  const openEditPollModal = async () => {
    if (!selectedPoll?._id) return;
    try {
      setLoadingPollEdit(true);
      const fullPoll = await api.polls.get(selectedPoll._id);
      setEditingPollData(fullPoll);
      setShowPollModal(true);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoadingPollEdit(false);
    }
  };

  const handlePollModalSubmit = async (pollPayload) => {
    try {
      setSavingPoll(true);
      if (editingPollData?._id) {
        const updated = await api.polls.update(editingPollData._id, pollPayload);
        setSelectedPoll(updated);
        setShowPollModal(false);
        setEditingPollData(null);
        addToast('Linked poll updated');
      } else {
        const created = await api.polls.create(pollPayload);
        setSelectedPoll(created);
        setShowPollModal(false);
        addToast('Poll created and linked to article');
      }
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSavingPoll(false);
    }
  };

  const handleSaveArticle = async (e, overrideStatus = null) => {
    if (e) e.preventDefault();

    const finalStatus = overrideStatus || status;
    if (!title.trim()) {
      addToast('Article title is required', 'warning');
      return;
    }
    if (finalStatus !== 'Draft' && !categoryId) {
      addToast('Please select a category', 'warning');
      return;
    }
    if (finalStatus === 'Scheduled' && !scheduledAt) {
      addToast('Please select a scheduled publish date and time', 'warning');
      return;
    }
    setConfirmSaveStatus(finalStatus);
  };

  const buildArticlePayload = (targetStatus) => ({
    title: title.trim(),
    excerpt: excerpt.trim(),
    content,
    featuredImage: featuredImage.trim(),
    featuredImageFit,
    featuredImagePosition,
    heroImage: heroImage.trim(),
    heroImageFit,
    heroImagePosition,
    galleryImages: galleryImages.map((u) => u.trim()).filter(Boolean),
    shareImage: shareImage.trim(),
    youtubeUrl: youtubeUrl.trim(),
    categoryId: categoryId || null,
    tags,
    status: targetStatus,
    scheduledAt:
      targetStatus === 'Scheduled' && scheduledAt
        ? new Date(scheduledAt).toISOString()
        : null,
    pollId: selectedPoll ? selectedPoll._id : null,
  });

  const currentSnapshot = JSON.stringify(buildArticlePayload(status));
  const isDirty = !isEdit || (Boolean(initialSnapshot) && currentSnapshot !== initialSnapshot);

  const confirmAndSaveArticle = async () => {
    if (!confirmSaveStatus) return;
    const finalStatus = confirmSaveStatus;
    setConfirmSaveStatus(null);

    try {
      setSaving(true);
      const payload = buildArticlePayload(finalStatus);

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

  const handleOpenPreviewClick = () => {
    if (!title.trim()) {
      addToast('Article title is required to preview', 'warning');
      return;
    }
    if (isEdit && status === 'Published' && slug && !isDirty) {
      window.open(`/article/${slug}`, '_blank', 'noopener,noreferrer');
      return;
    }
    setConfirmPreviewOpen(true);
  };

  const handleConfirmPreview = async () => {
    if (!title.trim()) return;
    setPreviewing(true);
    try {
      const payload = buildArticlePayload('Draft');
      const saved = isEdit
        ? await api.articles.update(id, payload)
        : await api.articles.create(payload);
      setStatus('Draft');
      setInitialSnapshot(JSON.stringify(buildArticlePayload('Draft')));
      if (saved?.slug) {
        setSlug(saved.slug);
        window.open(`/article/${saved.slug}`, '_blank', 'noopener,noreferrer');
      }
      setConfirmPreviewOpen(false);
      addToast('Saved as Draft — opening preview');
      if (!isEdit && saved?._id) {
        navigate(`/admin/articles/${saved._id}/edit`, { replace: true });
      }
    } catch (err) {
      addToast(err.message || 'Failed to save draft for preview', 'warning');
    } finally {
      setPreviewing(false);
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
            disabled={saving || (isEdit && !isDirty)}
            onClick={() => handleSaveArticle(null, status)}
            className="px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:bg-surface disabled:text-caption disabled:border disabled:border-border disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : 'Save'}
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

            {/* YouTube Video Embed */}
            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">
                YouTube Video URL <span className="text-xs font-normal text-caption">(optional, embeds responsively in article)</span>
              </label>
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                className="w-full px-4 py-2.5 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
              />
            </div>

            {/* Multiple Gallery Images */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-semibold text-ink">
                  Image Gallery / Carousel ({galleryImages.length})
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingGallery ? 'Uploading…' : 'Upload Images'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={galleryUrlInput}
                  onChange={(e) => setGalleryUrlInput(e.target.value)}
                  placeholder="Or paste an image URL and click Add…"
                  className="flex-1 px-3 py-2 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!galleryUrlInput.trim()) return;
                    setGalleryImages((prev) => [...prev, galleryUrlInput.trim()]);
                    setGalleryUrlInput('');
                  }}
                  className="px-3 py-2 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand"
                >
                  Add URL
                </button>
              </div>
              {galleryImages.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] text-caption">
                    Optional: select <span className="font-semibold text-ink">1 gallery image</span> as the Share Image. If none is selected, the Featured Image is used.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {galleryImages.map((imgUrl, idx) => {
                      const isShareSelected = shareImage === imgUrl;
                      return (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className={`relative rounded-md overflow-hidden border-2 bg-surface h-24 transition-all ${
                            isShareSelected ? 'border-brand ring-2 ring-brand/20' : 'border-border'
                          }`}
                        >
                          <img src={imgUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              setGalleryImages((prev) => prev.filter((_, i) => i !== idx));
                              if (isShareSelected) setShareImage('');
                            }}
                            className="absolute top-1 right-1 p-1 rounded-full bg-ink/70 text-white hover:bg-ink"
                            title="Remove image"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setShareImage((prev) => (prev === imgUrl ? '' : imgUrl))
                            }
                            className={`absolute bottom-1 left-1 right-1 py-0.5 px-1.5 rounded text-[10px] font-semibold transition-colors ${
                              isShareSelected
                                ? 'bg-brand text-white shadow-sm'
                                : 'bg-ink/65 text-white hover:bg-ink/85'
                            }`}
                            title={
                              isShareSelected
                                ? 'Click to revert to Featured Image for sharing'
                                : 'Use this image for sharing'
                            }
                          >
                            {isShareSelected ? '✓ Share Image' : 'Use for Share'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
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
                  onClick={openCreatePollModal}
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

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={openEditPollModal}
                    disabled={loadingPollEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white border border-brand-border text-xs font-semibold text-brand-dark hover:bg-brand hover:text-white hover:border-brand transition-colors disabled:opacity-50"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {loadingPollEdit ? 'Loading…' : 'Edit Poll'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPoll(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white border border-border text-xs font-semibold text-muted hover:text-ink"
                  >
                    <Unlink className="w-3.5 h-3.5" /> Unlink
                  </button>
                </div>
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
              <p className="text-xs text-caption mt-0.5 leading-relaxed">
                Only one featured image per article. Used across article cards and the article page.
              </p>
              <p className="text-[11px] font-semibold text-brand-dark mt-1">
                Best suited: 1200 &times; 750 px (16:10 landscape)
              </p>
            </div>

            {featuredImage ? (
              <div className="relative rounded-md overflow-hidden border border-border bg-white">
                <img
                  src={featuredImage}
                  alt="Featured preview"
                  style={
                    featuredImageFit === 'cover'
                      ? { objectPosition: featuredImagePosition }
                      : undefined
                  }
                  className={`w-full aspect-[16/10] ${getImageFitClass(featuredImageFit)}`}
                />
                {featuredImageFit === 'cover' && (
                  <button
                    type="button"
                    onClick={() => setCropTarget('featured')}
                    className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ink/85 hover:bg-brand text-white text-[11px] font-semibold shadow-sm transition-colors"
                  >
                    <Crop className="w-3 h-3" />
                    Choose Crop Area
                  </button>
                )}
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
                  Recommended 1200 &times; 750 px (16:10) · PNG, JPG, WebP up to 5MB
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

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">
                Image Fit
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { value: 'contain', label: 'Fit to Frame' },
                  { value: 'fill', label: 'Fill' },
                  { value: 'cover', label: 'Crop' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      const prevFit = featuredImageFit;
                      setFeaturedImageFit(opt.value);
                      if (opt.value === 'cover' && featuredImage && prevFit !== 'cover') {
                        setCropTarget('featured');
                      }
                    }}
                    className={`px-2.5 py-2 rounded-md text-xs font-semibold border transition-colors ${featuredImageFit === opt.value
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface text-ink border-border hover:border-brand'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {featuredImageFit === 'cover' && featuredImage && (
                <button
                  type="button"
                  onClick={() => setCropTarget('featured')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-brand-wash border border-brand-border text-xs font-semibold text-brand-dark hover:bg-brand hover:text-white hover:border-brand transition-colors"
                >
                  <Crop className="w-3.5 h-3.5" />
                  Preview &amp; Choose Crop Area ({featuredImagePosition})
                </button>
              )}
            </div>
          </div>

          {/* Optional Hero Card Image (Homepage & Category Hero Only) */}
          <div className="bg-white border border-border rounded-lg p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-semibold text-base text-ink">
                  Hero Card Image
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-semibold text-caption">
                  Optional
                </span>
              </div>
              <p className="text-xs text-caption mt-0.5 leading-relaxed">
                Shown <strong>only</strong> inside Homepage &amp; Category Hero cards. Falls back to Featured Image if left empty.
              </p>
              <p className="text-[11px] font-semibold text-brand-dark mt-1">
                Best suited: 1200 &times; 900 px (4:3 landscape)
              </p>
            </div>

            {heroImage ? (
              <div className="relative rounded-md overflow-hidden border border-border bg-white">
                <img
                  src={heroImage}
                  alt="Hero card preview"
                  style={
                    heroImageFit === 'cover'
                      ? { objectPosition: heroImagePosition }
                      : undefined
                  }
                  className={`w-full aspect-[4/3] ${getImageFitClass(heroImageFit)}`}
                />
                {heroImageFit === 'cover' && (
                  <button
                    type="button"
                    onClick={() => setCropTarget('hero')}
                    className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ink/85 hover:bg-brand text-white text-[11px] font-semibold shadow-sm transition-colors"
                  >
                    <Crop className="w-3 h-3" />
                    Choose Crop Area
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setHeroImage('')}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-ink hover:bg-white border border-border"
                  title="Remove hero card image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-brand rounded-md p-5 cursor-pointer bg-surface/60 transition-colors text-center">
                <Upload className="w-5 h-5 text-brand mb-1.5" />
                <span className="text-xs font-semibold text-ink">
                  {uploadingHeroImage ? 'Uploading...' : 'Upload Hero Card Image'}
                </span>
                <span className="text-[11px] text-caption mt-0.5">
                  Recommended 1200 &times; 900 px (4:3) · PNG, JPG, WebP up to 5MB
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleHeroImageUpload}
                  disabled={uploadingHeroImage}
                  className="hidden"
                />
              </label>
            )}

            <div>
              <label className="block text-xs font-medium text-caption mb-1">
                Or paste hero image URL
              </label>
              <input
                type="url"
                value={heroImage}
                onChange={(e) => setHeroImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">
                Hero Image Fit
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { value: 'contain', label: 'Fit to Frame' },
                  { value: 'fill', label: 'Fill' },
                  { value: 'cover', label: 'Crop' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      const prevFit = heroImageFit;
                      setHeroImageFit(opt.value);
                      if (opt.value === 'cover' && heroImage && prevFit !== 'cover') {
                        setCropTarget('hero');
                      }
                    }}
                    className={`px-2.5 py-2 rounded-md text-xs font-semibold border transition-colors ${heroImageFit === opt.value
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface text-ink border-border hover:border-brand'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {heroImageFit === 'cover' && heroImage && (
                <button
                  type="button"
                  onClick={() => setCropTarget('hero')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-brand-wash border border-brand-border text-xs font-semibold text-brand-dark hover:bg-brand hover:text-white hover:border-brand transition-colors"
                >
                  <Crop className="w-3.5 h-3.5" />
                  Preview &amp; Choose Crop Area ({heroImagePosition})
                </button>
              )}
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
              <CustomSelect
                value={categoryId}
                onChange={setCategoryId}
                className="w-full"
                ariaLabel="Article category"
                options={[
                  { value: '', label: 'Select category...' },
                  ...categories.map((c) => ({ value: c._id, label: c.name })),
                ]}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">
                Status
              </label>
              <CustomSelect
                value={status}
                onChange={setStatus}
                className="w-full"
                ariaLabel="Article status"
                options={[
                  { value: 'Draft', label: 'Draft' },
                  { value: 'Published', label: 'Published' },
                  { value: 'Scheduled', label: 'Scheduled' },
                ]}
              />
            </div>

            {status === 'Scheduled' && (
              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Schedule Date &amp; Time <span className="text-accent">*</span>
                </label>
                <DateTimePicker
                  mode="datetime"
                  value={scheduledAt}
                  onChange={setScheduledAt}
                  className="w-full"
                  placeholder="Select schedule date & time…"
                  ariaLabel="Schedule Date and Time"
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

        {/* Article Preview & Link (always visible at the bottom when creating or editing) */}
        <div className="lg:col-span-3 bg-white border border-border rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="font-display font-semibold text-base text-ink flex items-center gap-2">
              <Link2 className="w-4 h-4 text-brand shrink-0" />
              {isEdit && slug
                ? status === 'Published'
                  ? 'Published Article Link'
                  : `${status} Preview Link (Admins & Super Admin Only)`
                : 'Article Preview'}
            </h3>
            {isEdit && slug ? (
              <div className="space-y-1">
                <p className="text-xs text-caption truncate font-mono bg-surface border border-border rounded-md px-3 py-2">
                  {`${window.location.origin}/article/${slug}`}
                </p>
                {status === 'Published' && !isDirty && (
                  <p className="text-[11px] text-caption">
                    No unsaved edits — Preview opens the live published article page directly.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-caption">
                Preview saves this post as a Draft (visible to Admins &amp; Super Admin only) and opens it in a new tab.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={saving || previewing}
              onClick={handleOpenPreviewClick}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-surface border border-border text-ink hover:border-brand hover:text-brand text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>
            {isEdit && slug && (
              <>
                <button
                  type="button"
                  disabled={loadingShare}
                  onClick={async () => {
                    if (selectedPoll?._id) {
                      setLoadingShare(true);
                      try {
                        const fullPoll = await api.polls.get(selectedPoll._id);
                        setSharePollData(fullPoll);
                      } catch {
                        setSharePollData(selectedPoll);
                      } finally {
                        setLoadingShare(false);
                      }
                    } else {
                      setSharePollData(null);
                    }
                    setShowShareModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {loadingShare ? 'Loading...' : 'Share'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const url = `${window.location.origin}/article/${slug}`;
                    try {
                      await navigator.clipboard.writeText(url);
                      setCopiedLink(true);
                      addToast('Article link copied');
                      setTimeout(() => setCopiedLink(false), 2000);
                    } catch {
                      addToast('Unable to copy automatically — please copy from the box', 'warning');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Copied!' : 'Copy Link'}
                </button>
                <Link
                  to={`/article/${slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-surface border border-border text-ink hover:border-brand hover:text-brand text-xs font-semibold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open
                </Link>
              </>
            )}
          </div>
        </div>
      </form>

      {/* Share & Embed Modal (matches user side) */}
      <ShareEmbedModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        poll={sharePollData}
        articleUrl={slug ? `${window.location.origin}/article/${slug}` : window.location.href}
        articleTitle={title}
        bannerImage={shareImage || featuredImage || heroImage || ''}
        availableImages={[
          shareImage ? { label: 'Share Image', url: shareImage } : null,
          featuredImage
            ? { label: 'Featured Image', url: featuredImage }
            : heroImage
              ? { label: 'Featured Image', url: heroImage }
              : null,
          ...(galleryImages || []).map((url, idx) => ({
            label: `Gallery ${idx + 1}`,
            url,
          })),
        ].filter(Boolean)}
      />

      {/* Paginated Poll Selector Modal (handles 100+ polls) */}
      <PollSelectorModal
        open={showPollSelector}
        selectedPollId={selectedPoll?._id}
        onSelect={(poll) => setSelectedPoll(poll)}
        onClose={() => setShowPollSelector(false)}
      />

      {/* Preview Confirmation Modal */}
      {confirmPreviewOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <Eye className="w-5 h-5 text-brand" />
                Preview Article
              </h3>
              <p className="text-sm text-muted">
                This will save this post as <strong className="text-brand-dark">Draft</strong> and
                open the preview page in a new tab.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmPreviewOpen(false)}
                  disabled={previewing}
                  className="px-4 py-2 rounded-md bg-surface text-sm font-medium text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPreview}
                  disabled={previewing}
                  className="px-5 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold disabled:opacity-60"
                >
                  {previewing ? 'Saving Draft...' : 'Save Draft & Preview'}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Save Confirmation Modal */}
      {confirmSaveStatus && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display font-bold text-lg text-ink">
                Confirm Save Status
              </h3>
              <p className="text-sm text-muted">
                You are saving this article as{' '}
                <strong className="text-brand-dark">{confirmSaveStatus}</strong>.
                {confirmSaveStatus === 'Published'
                  ? ' It will be visible to the public.'
                  : confirmSaveStatus === 'Draft'
                    ? ' Only admins and super admins can preview it.'
                    : ' It will publish at the scheduled date and time.'}
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSaveStatus(null)}
                  disabled={saving}
                  className="px-4 py-2 rounded-md bg-surface text-sm font-medium text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmAndSaveArticle}
                  disabled={saving}
                  className="px-5 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : `Save as ${confirmSaveStatus}`}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Interactive Crop Area Modal (Featured Image or Hero Card Image) */}
      <ImageCropModal
        open={Boolean(cropTarget)}
        imageUrl={cropTarget === 'hero' ? heroImage : featuredImage}
        position={cropTarget === 'hero' ? heroImagePosition : featuredImagePosition}
        aspect={cropTarget === 'hero' ? 4 / 3 : 16 / 10}
        aspectLabel={cropTarget === 'hero' ? '4:3 Hero Card Frame' : '16:10 Card Frame'}
        title={
          cropTarget === 'hero'
            ? 'Choose Hero Card Image Crop Area'
            : 'Choose Featured Image Crop Area'
        }
        onApplyPosition={(nextPos) => {
          if (cropTarget === 'hero') setHeroImagePosition(nextPos);
          else setFeaturedImagePosition(nextPos);
        }}
        onClose={() => setCropTarget(null)}
      />

      {/* Flow A Modal: Create or Edit Poll directly from Article flow */}
      {showPollModal && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
            <div className="bg-surface border border-border rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display font-bold text-xl text-ink">
                    {editingPollData ? 'Edit Linked Poll' : 'Create & Link Poll'}
                  </h2>
                  <p className="text-xs text-caption mt-0.5">
                    {editingPollData
                      ? 'Changes save directly to this poll and stay linked to this article.'
                      : 'This poll will be saved to Manage Polls and linked to this article.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPollModal(false);
                    setEditingPollData(null);
                  }}
                  className="p-1.5 rounded-sm text-caption hover:text-ink bg-white border border-border"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <PollForm
                initialData={editingPollData}
                onSubmit={handlePollModalSubmit}
                onCancel={() => {
                  setShowPollModal(false);
                  setEditingPollData(null);
                }}
                submitLabel={editingPollData ? 'Save Poll Changes' : 'Create & Link Poll'}
                saving={savingPoll}
                compact={!editingPollData}
              />
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}

