import { useEffect, useState, useRef } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ModalPortal from '../components/ModalPortal';
import {
  GripVertical,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Link2,
  Search,
  FileText,
  Unlink,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';

const MODAL_LIMIT = 6;

/* ─── Link Articles Modal ─── */
function LinkArticlesModal({ category, onClose }) {
  const { addToast } = useToast();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchTotalPages, setSearchTotalPages] = useState(1);

  const [linked, setLinked] = useState([]);
  const [linkedPage, setLinkedPage] = useState(1);
  const [linkedTotal, setLinkedTotal] = useState(0);
  const [linkedTotalPages, setLinkedTotalPages] = useState(1);
  const [loadingLinked, setLoadingLinked] = useState(true);
  const [linking, setLinking] = useState(null); // articleId being processed
  const searchRef = useRef(null);

  // Load articles currently in this category (paginated)
  useEffect(() => {
    setLoadingLinked(true);
    api.articles
      .list({ categoryId: category._id, page: linkedPage, limit: MODAL_LIMIT })
      .then((res) => {
        setLinked(res.items || []);
        setLinkedTotal(res.total || 0);
        setLinkedTotalPages(res.totalPages || 1);
      })
      .catch(() => {})
      .finally(() => setLoadingLinked(false));
  }, [category._id, linkedPage]);

  useEffect(() => {
    setTimeout(() => searchRef.current?.focus(), 80);
  }, [category._id]);

  useEffect(() => {
    setSearchPage(1);
  }, [search]);

  // Search articles by title (paginated, all categories so admin can reassign)
  const effectiveSearchLimit = search.trim() ? 100 : MODAL_LIMIT;

  useEffect(() => {
    if (!search.trim()) {
      setResults([]);
      setSearchTotal(0);
      setSearchTotalPages(1);
      return;
    }
    const timer = setTimeout(() => {
      api.articles
        .list({
          search: search.trim(),
          page: searchPage,
          limit: effectiveSearchLimit,
        })
        .then((res) => {
          setResults(res.items || []);
          setSearchTotal(res.total || 0);
          setSearchTotalPages(res.totalPages || 1);
        })
        .catch(() => {});
    }, 220);
    return () => clearTimeout(timer);
  }, [search, searchPage]);

  const isLinked = (art) => {
    const artId = typeof art === 'object' ? art._id : art;
    if (typeof art === 'object' && art.categoryId) {
      const catId = typeof art.categoryId === 'object' ? art.categoryId._id : art.categoryId;
      if (String(catId) === String(category._id)) return true;
    }
    return linked.some((a) => a._id === artId);
  };

  const handleLink = async (article) => {
    if (isLinked(article)) return;
    setLinking(article._id);
    try {
      const updated = await api.articles.update(article._id, {
        categoryId: category._id,
      });
      setLinked((prev) => [...prev, updated]);
      setResults((prev) => prev.filter((a) => a._id !== article._id));
      addToast(`"${article.title}" linked to ${category.name}`);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLinking(null);
    }
  };

  const handleUnlink = async (article) => {
    // "Unlink" means we can't set categoryId to null (required field),
    // so we just surface this as a no-reassign action — instead inform admin.
    // For a clean UX we remove it from the linked list visually and tell admin
    // to reassign via the article editor if they want a different category.
    setLinking(article._id);
    try {
      // We don't truly unlink (category is required on articles).
      // Instead we prompt the user to open the article editor.
      addToast(
        `To move "${article.title}" to a different category, edit the article directly.`,
        'info'
      );
    } finally {
      setLinking(null);
    }
  };

  const STATUS_DOT = {
    Published: 'bg-brand',
    Draft: 'bg-caption',
    Scheduled: 'bg-accent',
  };

  const ArticleRow = ({ article, action }) => (
    <div className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface/60 transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-2 h-2 rounded-full shrink-0 ${
            STATUS_DOT[article.status] || 'bg-caption'
          }`}
          title={article.status}
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink truncate leading-tight">
            {article.title}
          </p>
          <p className="text-[11px] text-caption mt-0.5 truncate">
            {article.categoryId?.name || article.status}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => action === 'link' ? handleLink(article) : handleUnlink(article)}
        disabled={linking === article._id}
        className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors disabled:opacity-50 ${
          action === 'link'
            ? 'bg-brand-wash text-brand-dark hover:bg-brand hover:text-white'
            : 'bg-surface border border-border text-muted hover:text-ink'
        }`}
      >
        {linking === article._id ? (
          '…'
        ) : action === 'link' ? (
          <>
            <Link2 className="w-3.5 h-3.5" /> Link
          </>
        ) : (
          <>
            <Unlink className="w-3.5 h-3.5" /> Linked
          </>
        )}
      </button>
    </div>
  );

  // Filter out already-linked articles from search results
  const filteredResults = results.filter((r) => !isLinked(r));

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-xl w-full max-h-[88vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-border shrink-0">
          <div>
            <h2 className="font-display font-bold text-xl text-ink">
              Link Articles to&nbsp;
              <span className="text-brand">{category.name}</span>
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Search article titles and link them to this category.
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

        {/* Search input */}
        <div className="px-6 py-4 border-b border-border shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search article by title…"
              className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border bg-surface text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand focus:bg-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => { setSearch(''); setResults([]); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-caption hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {/* Search results */}
          {search.trim() && (
            <div>
              <p className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-caption bg-surface border-b border-border">
                Search results
              </p>
              {filteredResults.length === 0 ? (
                <p className="px-4 py-4 text-sm text-caption text-center">
                  {results.length > 0
                    ? 'All matching articles on this page are already linked.'
                    : 'No articles found for that search.'}
                </p>
              ) : (
                filteredResults.map((art) => (
                  <ArticleRow key={art._id} article={art} action="link" />
                ))
              )}
              {searchTotalPages > 1 && (
                <div className="px-4 pb-3">
                  <Pagination
                    page={searchPage}
                    totalPages={searchTotalPages}
                    total={searchTotal}
                    limit={effectiveSearchLimit}
                    onPageChange={setSearchPage}
                    compact
                    itemLabel="results"
                  />
                </div>
              )}
            </div>
          )}

          {/* Currently linked articles */}
          <div>
            <p className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-caption bg-surface border-b border-border flex items-center gap-2">
              <span>Linked to {category.name}</span>
              <span className="px-2 py-0.5 rounded-full bg-brand text-white text-[10px] font-bold">
                {linkedTotal}
              </span>
            </p>
            {loadingLinked ? (
              <p className="px-4 py-4 text-sm text-caption text-center">Loading…</p>
            ) : linked.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <FileText className="w-8 h-8 text-brand-light mx-auto mb-2" />
                <p className="text-sm text-caption">
                  No articles linked to this category yet.
                </p>
                <p className="text-xs text-caption mt-1">
                  Search article titles above to link them.
                </p>
              </div>
            ) : (
              <>
                {linked.map((art) => (
                  <ArticleRow key={art._id} article={art} action="unlink" />
                ))}
                {linkedTotalPages > 1 && (
                  <div className="px-4 pb-3">
                    <Pagination
                      page={linkedPage}
                      totalPages={linkedTotalPages}
                      total={linkedTotal}
                      limit={MODAL_LIMIT}
                      onPageChange={setLinkedPage}
                      compact
                      itemLabel="articles"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border bg-surface shrink-0 flex items-center justify-between gap-3">
          <p className="text-xs text-caption">
            To change a linked article&apos;s category, open it in the article editor.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

/* ─── Sortable Category Row ─── */
function SortableCategoryRow({ category, index, onEdit, onDelete, onLinkArticles }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: category._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-md border bg-white transition-colors ${
        isDragging ? 'border-brand bg-brand-wash/40 z-10' : 'border-border'
      }`}
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="mt-0.5 sm:mt-0 p-1.5 rounded-sm text-caption hover:text-brand hover:bg-brand-wash cursor-grab active:cursor-grabbing transition-colors shrink-0"
          title="Drag to reorder priority"
          aria-label={`Drag ${category.name}`}
        >
          <GripVertical className="w-5 h-5" />
        </button>

        <span className="w-7 h-7 rounded-full bg-brand-wash text-brand-dark text-xs font-bold flex items-center justify-center shrink-0">
          #{index + 1}
        </span>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-semibold text-base text-ink truncate">
              {category.name}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-surface text-caption border border-border">
              /{category.slug}
            </span>
            {!category.isActive && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface text-muted">
                Hidden
              </span>
            )}
          </div>
          {category.description && (
            <p className="text-xs text-caption mt-1 line-clamp-1">{category.description}</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-3 pl-10 sm:pl-0 shrink-0">
        {/* Article count + link button */}
        <button
          type="button"
          onClick={() => onLinkArticles(category)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors"
          title="Link articles to this category"
        >
          <Link2 className="w-3.5 h-3.5" />
          {category.articleCount ?? 0} article{category.articleCount === 1 ? '' : 's'}
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(category)}
            className="p-2 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
            title="Edit category"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(category)}
            className="p-2 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
            title="Delete category"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ─── */
export default function CategoriesPage() {
  const { addToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Link articles modal
  const [linkTarget, setLinkTarget] = useState(null);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteForceWarning, setDeleteForceWarning] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await api.categories.list();
      setCategories(data);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setIcon('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setIcon(cat.icon || '');
    setIsActive(cat.isActive ?? true);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast('Category name is required', 'warning');
      return;
    }
    try {
      setSaving(true);
      if (editing) {
        const updated = await api.categories.update(editing._id, {
          name: name.trim(),
          description: description.trim(),
          icon: icon.trim(),
          isActive,
        });
        setCategories((prev) =>
          prev.map((c) => (c._id === updated._id ? updated : c))
        );
        addToast('Category updated');
      } else {
        const created = await api.categories.create({
          name: name.trim(),
          description: description.trim(),
          icon: icon.trim(),
          isActive,
        });
        setCategories((prev) => [...prev, created]);
        addToast('Category created');
      }
      setModalOpen(false);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = categories.findIndex((c) => c._id === active.id);
    const newIndex = categories.findIndex((c) => c._id === over.id);
    const reordered = arrayMove(categories, oldIndex, newIndex);

    setCategories(reordered);
    try {
      await api.categories.reorder(reordered.map((c) => c._id));
      addToast('Display priority updated');
    } catch (err) {
      addToast('Failed to save order: ' + err.message, 'warning');
      loadCategories();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await api.categories.remove(deleteTarget._id, deleteForceWarning > 0);
      setCategories((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      addToast(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      setDeleteForceWarning(0);
    } catch (err) {
      if (err.status === 409 && err.data?.articleCount) {
        setDeleteForceWarning(err.data.articleCount);
      } else {
        addToast(err.message, 'warning');
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  // After closing the link modal, refresh counts
  const handleLinkModalClose = () => {
    setLinkTarget(null);
    loadCategories();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            Categories
          </h1>
          <p className="text-sm text-muted mt-1">
            Drag and drop to set display priority. Click the article count to search and link articles.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {loading ? (
        <div className="bg-surface border border-border rounded-lg p-8 text-center text-sm text-caption">
          Loading categories...
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg p-10 text-center">
          <p className="font-display font-semibold text-lg text-ink">No categories yet</p>
          <p className="text-sm text-caption mt-1">
            Create your first category like News, Politics, or Sports.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-brand text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={categories.map((c) => c._id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2.5">
              {categories.map((cat, idx) => (
                <SortableCategoryRow
                  key={cat._id}
                  category={cat}
                  index={idx}
                  onEdit={openEdit}
                  onDelete={(c) => {
                    setDeleteForceWarning(0);
                    setDeleteTarget(c);
                  }}
                  onLinkArticles={setLinkTarget}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
          <div className="bg-white border border-border rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-xl text-ink">
                {editing ? 'Edit Category' : 'New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-caption hover:text-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Category Name <span className="text-accent">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Sports"
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-semibold text-ink">
                    Category Icon <span className="text-xs font-normal text-caption">(optional, none by default)</span>
                  </label>
                  {icon && (
                    <button
                      type="button"
                      onClick={() => setIcon('')}
                      className="text-xs font-semibold text-caption hover:text-ink"
                    >
                      Clear icon
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <button
                    type="button"
                    onClick={() => setIcon('')}
                    className={`px-2.5 h-9 rounded-md border text-xs font-semibold flex items-center justify-center transition-colors ${
                      !icon
                        ? 'bg-brand-wash border-brand text-brand-dark'
                        : 'bg-surface border-border text-muted hover:border-brand-border'
                    }`}
                  >
                    None
                  </button>
                  {['⚽', '📰', '🏛️', '🎬', '💻', '🛡️', '🌍', '📊', '✨'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setIcon(em)}
                      className={`w-9 h-9 rounded-md border text-base flex items-center justify-center transition-colors ${
                        icon === em
                          ? 'bg-brand-wash border-brand'
                          : 'bg-surface border-border hover:border-brand-border'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold cursor-pointer transition-colors shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingIcon ? 'Uploading…' : 'Upload Custom'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingIcon(true);
                        try {
                          const res = await api.uploadImage(file);
                          if (res?.url) setIcon(res.url);
                        } catch (err) {
                          addToast(err.message, 'warning');
                        } finally {
                          setUploadingIcon(false);
                        }
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    placeholder="Or paste custom icon URL / emoji…"
                    maxLength={500}
                    className="flex-1 px-3 py-2 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description for this category..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand resize-none"
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-brand rounded"
                />
                <span className="text-sm text-ink font-medium">
                  Visible on public website
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Link Articles Modal */}
      {linkTarget && (
        <LinkArticlesModal
          category={linkTarget}
          onClose={handleLinkModalClose}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteForceWarning > 0
            ? `Category has ${deleteForceWarning} article(s)`
            : 'Delete Category'
        }
        description={
          deleteForceWarning > 0
            ? `"${deleteTarget?.name}" is currently assigned to ${deleteForceWarning} article(s). Are you sure you want to delete it anyway?`
            : `Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`
        }
        confirmLabel={deleteForceWarning > 0 ? 'Delete Anyway' : 'Delete'}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteForceWarning(0);
        }}
        loading={deleting}
      />
    </div>
  );
}
