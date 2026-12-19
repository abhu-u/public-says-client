import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  X,
  Check,
  LayoutTemplate,
  ArrowUp,
  ArrowDown,
  Save,
  FolderKanban,
  Calendar,
} from 'lucide-react';
import BusyLabel from '../components/BusyLabel';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import Pagination from '../components/Pagination';
import CustomSelect from '../components/CustomSelect';
import ModalPortal from '../components/ModalPortal';
import { getCardDisplayTitle } from '../utils/articleDisplay';

function normalizeSlots(arr, size) {
  const safe = Array.isArray(arr) ? arr : [];
  return Array.from({ length: size }, (_, i) => safe[i] || null);
}

function togglePositionalSlot(arr, size, item) {
  const next = normalizeSlots(arr, size);
  const existingIdx = next.findIndex((x) => x && x._id === item._id);
  if (existingIdx >= 0) {
    next[existingIdx] = null;
    return next;
  }
  const emptyIdx = next.findIndex((x) => !x);
  if (emptyIdx >= 0) {
    next[emptyIdx] = item;
  }
  return next;
}

function ArticlePickerModal({
  open,
  title,
  maxItems,
  selectedIds,
  otherPositions = {},
  categoryFilterId = '',
  onToggle,
  onClose,
}) {
  const [articles, setArticles] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setSearch('');
      setPage(1);
    }
  }, [open, title, categoryFilterId]);

  const effectiveLimit = search.trim() ? 100 : 8;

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
          limit: effectiveLimit,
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
    <ModalPortal>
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
              const disabled = maxItems > 1 && !isSelected && selectedIds.length >= maxItems;
              const otherPlace = !isSelected ? otherPositions[art._id] : null;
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
                      {getCardDisplayTitle(art)}
                    </p>
                    <p className="text-xs text-caption truncate">
                      {art.categoryId?.name || 'Uncategorized'} · {art.views || 0} views
                    </p>
                    {otherPlace && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10.5px] font-semibold">
                        Currently in {otherPlace} · Click to move here
                      </span>
                    )}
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
            limit={effectiveLimit}
            onPageChange={setPage}
            compact
            itemLabel="articles"
          />
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

function HomepagePlacementsSection({ categories }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [heroCount, setHeroCount] = useState(5);
  const [defaultCategoryHeroCount, setDefaultCategoryHeroCount] = useState(5);
  const [categoryHeroCounts, setCategoryHeroCounts] = useState({});
  const [heroArticles, setHeroArticles] = useState([]);
  const [rhsArticles, setRhsArticles] = useState([null, null, null]);
  const [catHighlights, setCatHighlights] = useState({});
  const [catPageHeroes, setCatPageHeroes] = useState({});
  const [catPopular, setCatPopular] = useState({});
  const [events, setEvents] = useState([]);
  const [highlightedEventId, setHighlightedEventId] = useState('');
  const [previewCatId, setPreviewCatId] = useState('');
  const [previewPage, setPreviewPage] = useState('home'); // 'home' | 'events' | categoryId
  const [picker, setPicker] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');

  const buildSnapshot = (count, catCountsMap, hero, rhs, catsMap, pageHeroesMap, popMap, eventId) => {
    const sortedCats = Object.keys(catsMap)
      .sort()
      .map((cid) => ({
        categoryId: cid,
        ids: [0, 1, 2, 3, 4].map((i) => catsMap[cid]?.[i]?._id || null),
      }))
      .filter((entry) => entry.ids.some(Boolean));
    const sortedPageHeroes = Object.keys(pageHeroesMap || {})
      .sort()
      .map((cid) => ({
        categoryId: cid,
        ids: [0, 1, 2, 3, 4].map((i) => pageHeroesMap[cid]?.[i]?._id || null),
      }))
      .filter((entry) => entry.ids.some(Boolean));
    const sortedPop = Object.keys(popMap)
      .sort()
      .map((cid) => ({
        categoryId: cid,
        ids: [0, 1, 2, 3].map((i) => popMap[cid]?.[i]?._id || null),
      }))
      .filter((entry) => entry.ids.some(Boolean));
    const sortedCounts = Object.keys(catCountsMap || {})
      .sort()
      .map((cid) => [cid, catCountsMap[cid]]);
    return JSON.stringify({
      heroCount: count,
      categoryHeroCounts: sortedCounts,
      hero: hero.map((a) => a?._id || null),
      rhs: [0, 1, 2].map((i) => rhs[i]?._id || null),
      cats: sortedCats,
      pageHeroes: sortedPageHeroes,
      pop: sortedPop,
      highlightedEventId: eventId || '',
    });
  };

  useEffect(() => {
    Promise.all([
      api.siteConfig.getHomepageAdmin(),
      api.events.list().catch(() => []),
    ])
      .then(([cfg, evRes]) => {
        const count = cfg.heroCount || 5;
        const catCountDefault = cfg.categoryHeroCount || 5;
        const catCountsMap =
          cfg.categoryHeroCounts && typeof cfg.categoryHeroCounts === 'object'
            ? cfg.categoryHeroCounts
            : {};
        const hero = (cfg.heroArticles || []).filter(Boolean);
        const rhs = normalizeSlots(cfg.rhsArticles, 3);
        const map = {};
        for (const ch of cfg.categoryHighlights || []) {
          map[String(ch.categoryId)] = normalizeSlots(ch.articles, 5);
        }
        const pageHeroMap = {};
        for (const ch of cfg.categoryPageHeroes || cfg.categoryHighlights || []) {
          pageHeroMap[String(ch.categoryId)] = normalizeSlots(ch.articles, 5);
        }
        const popMap = {};
        for (const ch of cfg.categoryPopular || []) {
          popMap[String(ch.categoryId)] = normalizeSlots(ch.articles, 4);
        }
        const evList = Array.isArray(evRes) ? evRes : evRes.items || [];
        const hEventId = cfg.highlightedEventId ? String(cfg.highlightedEventId) : '';

        setEvents(evList);
        setHighlightedEventId(hEventId);
        setHeroCount(count);
        setDefaultCategoryHeroCount(catCountDefault);
        setCategoryHeroCounts(catCountsMap);
        setHeroArticles(hero);
        setRhsArticles(rhs);
        setCatHighlights(map);
        setCatPageHeroes(pageHeroMap);
        setCatPopular(popMap);
        setSavedSnapshot(
          buildSnapshot(count, catCountsMap, hero, rhs, map, pageHeroMap, popMap, hEventId)
        );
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
        .filter(([, arr]) => arr.some(Boolean))
        .map(([categoryId, arr]) => ({
          categoryId,
          articleIds: [0, 1, 2, 3, 4].map((i) => arr[i]?._id || null),
        }));
      const categoryPageHeroes = Object.entries(catPageHeroes)
        .filter(([, arr]) => arr.some(Boolean))
        .map(([categoryId, arr]) => ({
          categoryId,
          articleIds: [0, 1, 2, 3, 4].map((i) => arr[i]?._id || null),
        }));
      const categoryPopular = Object.entries(catPopular)
        .filter(([, arr]) => arr.some(Boolean))
        .map(([categoryId, arr]) => ({
          categoryId,
          articleIds: [0, 1, 2, 3].map((i) => arr[i]?._id || null),
        }));

      await api.siteConfig.updateHomepage({
        heroCount,
        categoryHeroCount: defaultCategoryHeroCount,
        categoryHeroCounts,
        heroArticleIds: heroArticles.filter(Boolean).map((a) => a._id),
        rhsArticleIds: [0, 1, 2].map((i) => rhsArticles[i]?._id || null),
        categoryHighlights,
        categoryPageHeroes,
        categoryPopular,
        highlightedEventId: highlightedEventId || null,
        popularPostsLimit: 10,
      });
      setSavedSnapshot(
        buildSnapshot(
          heroCount,
          categoryHeroCounts,
          heroArticles,
          rhsArticles,
          catHighlights,
          catPageHeroes,
          catPopular,
          highlightedEventId
        )
      );
      addToast('Prioritization & layout settings saved');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-caption">Loading homepage configuration…</div>;
  }

  const activePreviewCat =
    categories.find((c) => c._id === previewCatId) || categories[0] || null;
  const activePreviewItems = activePreviewCat ? catHighlights[activePreviewCat._id] || [] : [];
  const activeNavCategory = categories.find((c) => c._id === previewPage) || null;
  const activeNavCatItems = activeNavCategory ? catPageHeroes[activeNavCategory._id] || [] : [];
  const activeNavPopItems = activeNavCategory ? catPopular[activeNavCategory._id] || [] : [];
  const activeCategoryHeroCount = activeNavCategory
    ? (categoryHeroCounts[activeNavCategory._id] ?? defaultCategoryHeroCount)
    : defaultCategoryHeroCount;
  const selectedHighlightedEvent =
    events.find((ev) => String(ev._id) === String(highlightedEventId)) || null;

  const hasChanges =
    savedSnapshot !== '' &&
    buildSnapshot(
      heroCount,
      categoryHeroCounts,
      heroArticles,
      rhsArticles,
      catHighlights,
      catPageHeroes,
      catPopular,
      highlightedEventId
    ) !== savedSnapshot;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight">
            Prioritization &amp; Page Layouts
          </h1>
          <p className="text-sm text-muted mt-1">
            Click any zone in the visual structure viewer below or use the cards underneath to prioritize Homepage, Category, and Event slots.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !hasChanges}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold transition-colors shrink-0 ${
            hasChanges && !saving
              ? 'bg-brand text-white hover:bg-brand-dark shadow-sm'
              : 'bg-surface text-caption border border-border cursor-not-allowed opacity-70'
          }`}
        >
          {saving ? (
            <BusyLabel>Saving…</BusyLabel>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Prioritization
            </>
          )}
        </button>
      </div>

      {/* Interactive Visual Homepage Gist / Wireframe */}
      <div className="bg-white border border-border rounded-2xl p-5 shadow-sm space-y-4">
        {/* Top Nav Preview (clickable page layout switcher) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-border/60">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPreviewPage('home')}
              className={`text-sm font-bold transition-colors ${
                previewPage === 'home'
                  ? 'text-brand underline underline-offset-4'
                  : 'text-ink hover:text-brand'
              }`}
            >
              Public Says
            </button>
            {categories.slice(0, 5).map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => {
                  setPreviewPage(cat._id);
                  setPreviewCatId(cat._id);
                }}
                className={`transition-colors ${
                  previewPage === cat._id
                    ? 'text-brand underline underline-offset-4'
                    : 'text-ink hover:text-brand'
                }`}
              >
                {cat.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPreviewPage('events')}
              className={`px-3 py-1 rounded-full font-bold transition-colors ${
                previewPage === 'events'
                  ? 'bg-accent text-white'
                  : 'bg-accent/20 text-ink hover:bg-accent/30'
              }`}
            >
              {selectedHighlightedEvent
                ? selectedHighlightedEvent.customTitle || selectedHighlightedEvent.name
                : 'Highlighted Event'}
            </button>
          </div>
          <span className="text-[11px] text-caption">
            {previewPage === 'home'
              ? 'Homepage layout · click a zone to edit'
              : previewPage === 'events'
              ? 'Highlighted Event spotlight · select event below'
              : `${activeNavCategory?.name || 'Category'} page layout · click a slot to assign`}
          </span>
        </div>

        {previewPage === 'events' ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-accent/20 border border-accent/30 p-5 min-h-[140px] flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-full bg-accent text-white text-[11px] font-bold">
                  <Calendar className="w-3.5 h-3.5" />
                  Navbar Highlighted Event
                </span>
                {selectedHighlightedEvent?.eventDate && (
                  <span className="text-xs font-semibold text-ink/75">
                    {new Date(selectedHighlightedEvent.eventDate).toLocaleDateString(undefined, {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                )}
              </div>
              <div className="space-y-1 pt-3">
                <p className="text-base font-display font-bold text-ink">
                  {selectedHighlightedEvent
                    ? selectedHighlightedEvent.customTitle || selectedHighlightedEvent.name
                    : 'No Event Highlighted (Events Tab Only)'}
                </p>
                <p className="text-xs text-muted">
                  {selectedHighlightedEvent?.description ||
                    'When an event is highlighted, it appears as an accent pill next to the Events tab in the public navigation bar. When none is selected, only the Events tab is shown.'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {['Event Card + Linked Polls', 'Event Card + Linked Polls', 'Event Card + Linked Polls'].map(
                (label, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-brand/15 border border-brand/20 p-4 min-h-[110px] flex flex-col justify-between"
                  >
                    <span className="text-[11px] font-semibold text-brand-dark">
                      Poll {idx + 1}
                    </span>
                    <span className="text-xs font-medium text-brand">{label}</span>
                  </div>
                )
              )}
            </div>
          </div>
        ) : activeNavCategory ? (
          <div className="space-y-4">
            {/* Top Row: Category Hero Carousel (LHS) + 4 Compact Popular Posts (RHS) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <button
                type="button"
                onClick={() =>
                  setPicker({
                    mode: 'categoryHero',
                    categoryId: activeNavCategory._id,
                    title: `Select Hero Carousel Items in ${activeNavCategory.name}`,
                    max: activeCategoryHeroCount,
                  })
                }
                className="lg:col-span-8 text-left rounded-2xl bg-accent/25 hover:bg-accent/35 border border-accent/30 p-4 min-h-[188px] flex flex-col justify-between transition-colors group"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 pb-1">
                    <span className="text-xs font-bold text-ink/85">
                      {activeNavCategory.name} Hero Carousel
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/85 text-[10px] font-bold text-ink">
                      {activeCategoryHeroCount} {activeCategoryHeroCount === 1 ? 'card (no arrows)' : 'cards'}
                    </span>
                  </div>
                  {activeNavCatItems.filter(Boolean).slice(0, activeCategoryHeroCount).length > 0 ? (
                    activeNavCatItems
                      .filter(Boolean)
                      .slice(0, activeCategoryHeroCount)
                      .map((art, i) => (
                        <p key={art._id} className="text-xs font-medium text-ink truncate">
                          {i + 1}. {getCardDisplayTitle(art)}
                        </p>
                      ))
                  ) : (
                    <p className="text-xs text-ink/70">
                      Auto-populating latest {activeCategoryHeroCount} stories in {activeNavCategory.name}…
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] font-semibold text-ink/75">
                    {activeNavCatItems.filter(Boolean).slice(0, activeCategoryHeroCount).length}/{activeCategoryHeroCount} pinned
                  </span>
                  <span className="text-[11px] font-semibold text-brand opacity-0 group-hover:opacity-100 transition-opacity">
                    Click to assign →
                  </span>
                </div>
              </button>

              <div className="lg:col-span-4 rounded-2xl bg-brand/15 border border-brand/20 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-bold text-brand-dark pb-2">
                  Popular Posts (Top 4 · Compact Cards)
                </span>
                <div className="space-y-1.5 flex-1 flex flex-col justify-between">
                  {[0, 1, 2, 3].map((idx) => {
                    const art = activeNavPopItems[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setPicker({
                            mode: 'categoryPopular',
                            categoryId: activeNavCategory._id,
                            slotIndex: idx,
                            title: `Select Popular Slot ${idx + 1} in ${activeNavCategory.name}`,
                            max: 1,
                          })
                        }
                        className="w-full text-left px-3 py-1.5 rounded-lg bg-white/85 hover:bg-white text-[11px] font-medium text-ink truncate transition-colors"
                      >
                        #{idx + 1} {art ? getCardDisplayTitle(art) : 'Auto Popular · click to edit'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Structural preview of Latest Articles (auto-populated) + Category Events */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[1, 2, 3, 4].map((num) => (
                <div
                  key={num}
                  className="rounded-xl bg-surface border border-border/80 px-3 py-2.5 text-[11px] text-caption flex flex-col justify-between gap-1"
                >
                  <span className="font-semibold text-ink/75">Latest Article {num}</span>
                  <span>Auto newest in {activeNavCategory.name}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>

        {/* Main Banner + Latest Stories Side Banner Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <button
            type="button"
            onClick={() =>
              setPicker({
                mode: 'hero',
                title: 'Select Hero Section Items',
                max: heroCount,
              })
            }
            className="lg:col-span-8 text-left rounded-2xl bg-brand/15 hover:bg-brand/25 border border-brand/20 p-4 min-h-[168px] flex flex-col justify-between transition-colors group"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 pb-1">
                <span className="text-xs font-bold text-brand-dark">Main Hero Carousel</span>
                <span className="px-2 py-0.5 rounded-full bg-white/85 text-[10px] font-bold text-brand-dark">
                  {heroCount} {heroCount === 1 ? 'card (no arrows)' : 'cards'}
                </span>
              </div>
              {heroArticles.length > 0 ? (
                heroArticles.slice(0, 3).map((art, i) => (
                  <p key={art._id} className="text-xs font-medium text-brand-dark truncate">
                    {i + 1}. {getCardDisplayTitle(art)}
                  </p>
                ))
              ) : (
                <p className="text-xs text-brand-dark/70">
                  Auto-populating latest {heroCount} polls &amp; stories…
                </p>
              )}
              {heroArticles.length > 3 && (
                <p className="text-[11px] text-brand-dark/70">
                  +{heroArticles.length - 3} more selected
                </p>
              )}
            </div>
            <div className="flex items-center justify-between pt-3">
              <span className="text-xs font-semibold text-brand">
                Main banner · {heroArticles.length > 0 ? `${heroArticles.length}/${heroCount} pinned` : `${heroCount} latest`}
              </span>
              <span className="text-[11px] font-semibold text-brand opacity-0 group-hover:opacity-100 transition-opacity">
                Click to edit →
              </span>
            </div>
          </button>

          <div className="lg:col-span-4 flex flex-col justify-between gap-2">
            <div className="space-y-2 flex-1 flex flex-col justify-between">
              {[0, 1, 2].map((slotIdx) => {
                const item = rhsArticles[slotIdx];
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    onClick={() =>
                      setPicker({
                        mode: 'rhs',
                        slotIndex: slotIdx,
                        title: `Select Latest Stories Slot ${slotIdx + 1}`,
                        max: 1,
                      })
                    }
                    className="w-full text-left px-3 py-2 rounded-xl bg-brand/15 hover:bg-brand/25 border border-brand/15 transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="text-[11px] font-medium text-brand-dark truncate">
                      {slotIdx === 0 ? '★ Lead: ' : `Compact ${slotIdx + 1}: `}
                      {item ? getCardDisplayTitle(item) : 'Auto'}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs font-medium text-muted pt-1">
              Latest Stories RHS · {rhsArticles.filter(Boolean).length > 0 ? `${rhsArticles.filter(Boolean).length}/3 pinned` : '3 latest'}
            </p>
          </div>
        </div>

        {/* Main Feed Preview: Category Sections (3 cards per row LHS) + Wider Sticky Popular Posts Rail (RHS) + Mixed Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-1">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink">
                Category Row (3 cards){activePreviewCat ? ` · ${activePreviewCat.name}` : ''}
              </span>
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => setPreviewCatId(cat._id)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                        activePreviewCat?._id === cat._id
                          ? 'bg-brand text-white'
                          : 'bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[0, 1, 2].map((idx) => {
                const art = activePreviewItems[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!activePreviewCat}
                    onClick={() =>
                      activePreviewCat &&
                      setPicker({
                        mode: 'category',
                        categoryId: activePreviewCat._id,
                        slotIndex: idx,
                        title: `Select Slot ${idx + 1} in ${activePreviewCat.name}`,
                        max: 1,
                      })
                    }
                    className={`text-left rounded-2xl p-3 min-h-[84px] flex flex-col justify-between border transition-colors ${
                      idx === 0
                        ? 'bg-accent/25 hover:bg-accent/35 border-accent/30'
                        : 'bg-brand/15 hover:bg-brand/25 border-brand/15'
                    }`}
                  >
                    <span className="text-[10px] font-semibold text-ink/80">
                      {idx === 0 ? '★ Featured Card' : `Card ${idx + 1}`}
                    </span>
                    <span className="text-[11px] font-medium text-ink line-clamp-2">
                      {art ? getCardDisplayTitle(art) : 'Auto'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-surface border border-border/80 px-3 py-2 text-[11px] text-caption">
                <span className="font-semibold text-ink/80 block">More Across Public Says</span>
                2 rows (8 mixed stories across categories)
              </div>
              <div className="rounded-xl bg-surface border border-border/80 px-3 py-2 text-[11px] text-caption">
                <span className="font-semibold text-ink/80 block">Upcoming &amp; Ongoing Events</span>
                Chronological event cards strip
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-surface border border-brand/25 p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink">Popular Posts Rail</span>
              <span className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-bold">
                10 sticky items
              </span>
            </div>
            <p className="text-[11px] text-caption leading-snug">
              Wider sticky list on the extreme RHS beside category rows (auto top 10).
            </p>
          </div>
        </div>
          </>
        )}
      </div>

      {previewPage === 'events' ? (
        <div className="bg-white border border-border rounded-lg p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <Calendar className="w-4 h-4 text-accent" />
                Set Highlighted Event
              </h3>
              <p className="text-xs text-muted mt-1">
                Choose which event appears as the highlighted pill in the public navigation bar.
              </p>
            </div>
            <Link
              to="/admin/events"
              className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-surface border border-border text-ink hover:border-brand hover:text-brand text-xs font-semibold shrink-0 transition-colors"
            >
              Manage Events →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">
                Highlighted Navbar Event
              </label>
              <CustomSelect
                value={highlightedEventId}
                onChange={setHighlightedEventId}
                className="w-full"
                ariaLabel="Select highlighted event"
                options={[
                  { value: '', label: 'None (show Events tab only)' },
                  ...events.map((ev) => ({
                    value: String(ev._id),
                    label: `${ev.customTitle || ev.name} (${new Date(ev.eventDate).toLocaleDateString()})`,
                  })),
                ]}
              />
              <p className="text-[11px] text-caption">
                Click <strong>Save Placements</strong> at the top right after changing the highlighted event.
              </p>
            </div>

            {selectedHighlightedEvent && (
              <div className="p-3.5 rounded-md bg-surface border border-border flex items-center gap-3">
                {selectedHighlightedEvent.heroImage ? (
                  <img
                    src={selectedHighlightedEvent.heroImage}
                    alt={selectedHighlightedEvent.customTitle || selectedHighlightedEvent.name}
                    className="w-16 h-14 rounded-sm object-cover border border-border shrink-0"
                  />
                ) : (
                  <div className="w-16 h-14 rounded-sm bg-accent/15 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5 text-accent" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink truncate">
                    {selectedHighlightedEvent.customTitle || selectedHighlightedEvent.name}
                  </p>
                  <p className="text-xs text-caption mt-0.5">
                    {new Date(selectedHighlightedEvent.eventDate).toLocaleDateString(undefined, {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    · {(selectedHighlightedEvent.polls || selectedHighlightedEvent.pollIds || []).length} poll(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHighlightedEventId('')}
                  className="p-1.5 rounded-sm text-caption hover:text-ink"
                  title="Reset to auto"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : activeNavCategory ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Hero Carousel & Count */}
          <div className="bg-white border border-border rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-ink">
                  {activeNavCategory.name} Hero Carousel ({activeNavCatItems.filter(Boolean).slice(0, activeCategoryHeroCount).length}/{activeCategoryHeroCount})
                </h3>
                <p className="text-xs text-caption mt-0.5">
                  Choose 1 to 5 hero cards for {activeNavCategory.name} (arrows hidden when set to 1). Empty slots auto-populate.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <CustomSelect
                  value={activeCategoryHeroCount}
                  onChange={(val) =>
                    setCategoryHeroCounts((prev) => ({
                      ...prev,
                      [activeNavCategory._id]: Number(val),
                    }))
                  }
                  size="compact"
                  variant="surface"
                  className="w-28"
                  ariaLabel={`${activeNavCategory.name} hero carousel count`}
                  options={[1, 2, 3, 4, 5].map((n) => ({
                    value: n,
                    label: n === 1 ? '1 card' : `${n} cards`,
                  }))}
                />
                <button
                  type="button"
                  onClick={() =>
                    setPicker({
                      mode: 'categoryHero',
                      categoryId: activeNavCategory._id,
                      title: `Select Hero Carousel in ${activeNavCategory.name}`,
                      max: activeCategoryHeroCount,
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Assign
                </button>
              </div>
            </div>

            {activeNavCatItems.filter(Boolean).slice(0, activeCategoryHeroCount).length === 0 ? (
              <p className="text-xs text-caption bg-surface border border-border rounded-md p-4 text-center">
                Auto mode: showing latest {activeCategoryHeroCount} stories in {activeNavCategory.name}.
              </p>
            ) : (
              <div className="divide-y divide-border border border-border rounded-md">
                {activeNavCatItems.slice(0, activeCategoryHeroCount).map((art, idx) =>
                  art ? (
                    <div key={`${art._id}-${idx}`} className="p-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink truncate">
                        {idx === 0 ? '★ Slot 1: ' : `Slot ${idx + 1}: `}
                        {getCardDisplayTitle(art)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCatPageHeroes((prev) => {
                            const next = [...(prev[activeNavCategory._id] || [])];
                            next[idx] = null;
                            return { ...prev, [activeNavCategory._id]: next };
                          })
                        }
                        className="p-1 text-caption hover:text-ink shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : null
                )}
              </div>
            )}
          </div>

          {/* Category Popular Posts (Top 4) */}
          <div className="bg-white border border-border rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-ink">
                  Popular Posts (Top 4) ({activeNavPopItems.filter(Boolean).length}/4)
                </h3>
                <p className="text-xs text-caption mt-0.5">
                  Pin up to 4 posts for the Popular Posts compact cards beside the hero in {activeNavCategory.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPicker({
                    mode: 'categoryPopular',
                    categoryId: activeNavCategory._id,
                    title: `Select Top 4 Popular Posts in ${activeNavCategory.name}`,
                    max: 4,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Select
              </button>
            </div>

            {activeNavPopItems.filter(Boolean).length === 0 ? (
              <p className="text-xs text-caption bg-surface border border-border rounded-md p-4 text-center">
                Auto mode: showing top 4 most viewed stories in {activeNavCategory.name}.
              </p>
            ) : (
              <div className="divide-y divide-border border border-border rounded-md">
                {activeNavPopItems.map((art, idx) =>
                  art ? (
                    <div key={`${art._id}-${idx}`} className="p-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink truncate">
                        Slot {idx + 1}: {getCardDisplayTitle(art)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCatPopular((prev) => {
                            const next = [...(prev[activeNavCategory._id] || [])];
                            next[idx] = null;
                            return { ...prev, [activeNavCategory._id]: next };
                          })
                        }
                        className="p-1 text-caption hover:text-ink shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : null
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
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
                Choose 1 to 5 featured items. Leave empty to auto-show latest stories.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <CustomSelect
                value={heroCount}
                onChange={(val) => {
                  const num = Number(val);
                  setHeroCount(num);
                  setHeroArticles((prev) => prev.slice(0, num));
                }}
                size="compact"
                variant="surface"
                className="w-28"
                ariaLabel="Hero section item count"
                options={[1, 2, 3, 4, 5].map((n) => ({
                  value: n,
                  label: n === 1 ? '1 item' : `${n} items`,
                }))}
              />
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
              Auto mode: showing latest {heroCount} stories. Click Select to pin specific items.
            </p>
          ) : (
            <div className="divide-y divide-border border border-border rounded-md">
              {heroArticles.map((art, idx) => (
                <div key={art._id} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">
                      {idx + 1}. {getCardDisplayTitle(art)}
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
                Right-Hand Sidebar ({rhsArticles.filter(Boolean).length}/3)
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Select up to 3 items for the homepage RHS. Leave empty for 3 latest stories.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setPicker({
                  mode: 'rhs',
                  title: 'Select 3 Right-Hand Sidebar Items',
                  max: 3,
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Select
            </button>
          </div>

          {rhsArticles.filter(Boolean).length === 0 ? (
            <p className="text-xs text-caption bg-surface border border-border rounded-md p-4 text-center">
              Auto mode: showing 3 latest stories. Click Select to choose exact RHS items.
            </p>
          ) : (
            <div className="divide-y divide-border border border-border rounded-md">
              {rhsArticles.map((art, idx) =>
                art ? (
                  <div key={`${art._id}-${idx}`} className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        Slot {idx + 1}: {getCardDisplayTitle(art)}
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
                          setRhsArticles((prev) => {
                            const next = [...prev];
                            next[idx] = null;
                            return next;
                          })
                        }
                        className="p-1 text-caption hover:text-ink"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : null
              )}
            </div>
          )}
        </div>
      </div>

      {/* Category Highlights on Homepage (3 per row) */}
      <div className="bg-white border border-border rounded-lg p-5 space-y-4">
        <div>
          <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-brand" />
            Category Highlights on Homepage (3 per row)
          </h3>
          <p className="text-xs text-caption mt-0.5">
            Highlight up to 3 articles per category row on Homepage (Slot 1 is featured). Leave empty to auto-populate.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => {
            const list = (catHighlights[cat._id] || []).slice(0, 3);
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
                      {list.filter(Boolean).length}/3 highlighted on homepage
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPicker({
                        mode: 'category',
                        categoryId: cat._id,
                        title: `Highlight Articles in ${cat.name}`,
                        max: 3,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-border text-xs font-semibold text-brand hover:border-brand"
                  >
                    <Plus className="w-3.5 h-3.5" /> Assign
                  </button>
                </div>

                {list.some(Boolean) && (
                  <div className="space-y-1.5">
                    {list.map((art, idx) =>
                      art ? (
                        <div
                          key={`${art._id}-${idx}`}
                          className="px-3 py-2 rounded-sm bg-white border border-border flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-medium text-ink truncate">
                            {idx === 0 ? '★ Slot 1: ' : `Slot ${idx + 1}: `}
                            {getCardDisplayTitle(art)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCatHighlights((prev) => {
                                const next = [...(prev[cat._id] || [])];
                                next[idx] = null;
                                return { ...prev, [cat._id]: next };
                              })
                            }
                            className="text-caption hover:text-ink shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : null
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
        </>
      )}

      {picker && (() => {
        const currentSelectedIds =
          picker.mode === 'hero'
            ? heroArticles.filter(Boolean).map((a) => a._id)
            : picker.mode === 'rhs'
            ? picker.slotIndex !== undefined
              ? [rhsArticles[picker.slotIndex]?._id].filter(Boolean)
              : rhsArticles.filter(Boolean).map((a) => a._id)
            : picker.mode === 'categoryHero'
            ? picker.slotIndex !== undefined
              ? [(catPageHeroes[picker.categoryId] || [])[picker.slotIndex]?._id].filter(Boolean)
              : (catPageHeroes[picker.categoryId] || []).filter(Boolean).map((a) => a._id)
            : picker.mode === 'categoryPopular'
            ? picker.slotIndex !== undefined
              ? [(catPopular[picker.categoryId] || [])[picker.slotIndex]?._id].filter(Boolean)
              : (catPopular[picker.categoryId] || []).filter(Boolean).map((a) => a._id)
            : picker.slotIndex !== undefined
            ? [(catHighlights[picker.categoryId] || [])[picker.slotIndex]?._id].filter(Boolean)
            : (catHighlights[picker.categoryId] || []).filter(Boolean).map((a) => a._id);

        // Build map of articles prioritized in OTHER positions on the same page
        const otherPositions = {};
        if (picker.mode === 'hero' || picker.mode === 'rhs' || picker.mode === 'category') {
          if (picker.mode !== 'hero') {
            heroArticles.forEach((a, i) => {
              if (a?._id) otherPositions[a._id] = `Hero Section (Slot ${i + 1})`;
            });
          }
          rhsArticles.forEach((a, i) => {
            if (!a?._id) return;
            if (picker.mode === 'rhs' && (picker.slotIndex === undefined || picker.slotIndex === i)) {
              return;
            }
            otherPositions[a._id] = `Right-Hand Sidebar (Slot ${i + 1})`;
          });
          Object.entries(catHighlights).forEach(([cid, arr]) => {
            const cName = categories.find((c) => c._id === cid)?.name || 'Category';
            (arr || []).slice(0, 3).forEach((a, i) => {
              if (!a?._id) return;
              if (
                picker.mode === 'category' &&
                cid === picker.categoryId &&
                (picker.slotIndex === undefined || picker.slotIndex === i)
              ) {
                return;
              }
              otherPositions[a._id] = `${cName} Highlights (Slot ${i + 1})`;
            });
          });
        } else if (picker.mode === 'categoryHero' || picker.mode === 'categoryPopular') {
          const cid = picker.categoryId;
          (catPageHeroes[cid] || []).forEach((a, i) => {
            if (!a?._id) return;
            if (
              picker.mode === 'categoryHero' &&
              (picker.slotIndex === undefined || picker.slotIndex === i)
            ) {
              return;
            }
            otherPositions[a._id] = `Category Hero Carousel (Slot ${i + 1})`;
          });
          (catPopular[cid] || []).forEach((a, i) => {
            if (!a?._id) return;
            if (
              picker.mode === 'categoryPopular' &&
              (picker.slotIndex === undefined || picker.slotIndex === i)
            ) {
              return;
            }
            otherPositions[a._id] = `Popular Posts RHS (Slot ${i + 1})`;
          });
        }

        const removeArticleFromHomepageExcept = (artId, keepMode) => {
          if (keepMode !== 'hero') {
            setHeroArticles((prev) => prev.filter((x) => x && x._id !== artId));
          }
          if (keepMode !== 'rhs') {
            setRhsArticles((prev) =>
              normalizeSlots(prev, 3).map((x) => (x && x._id === artId ? null : x))
            );
          }
          if (keepMode !== 'category') {
            setCatHighlights((prev) => {
              let changed = false;
              const next = {};
              for (const [cid, arr] of Object.entries(prev)) {
                const mapped = (arr || []).map((x) => {
                  if (x && x._id === artId) {
                    changed = true;
                    return null;
                  }
                  return x;
                });
                next[cid] = mapped;
              }
              return changed ? next : prev;
            });
          }
        };

        const stripArticleFromSlots = (arr, size, artId, exceptIdx = -1) =>
          normalizeSlots(arr, size).map((x, i) => (i !== exceptIdx && x && x._id === artId ? null : x));

        return (
          <ArticlePickerModal
            open={Boolean(picker)}
            title={picker.title}
            maxItems={picker.max}
            categoryFilterId={picker.categoryId || ''}
            selectedIds={currentSelectedIds}
            otherPositions={otherPositions}
            onToggle={(art) => {
              const isRemoving = currentSelectedIds.includes(art._id);
              const movedFrom = !isRemoving ? otherPositions[art._id] : null;

              if (picker.mode === 'hero') {
                if (!isRemoving && heroArticles.length >= heroCount) return;
                toggleInList(heroArticles, setHeroArticles, art, heroCount);
                if (!isRemoving) removeArticleFromHomepageExcept(art._id, 'hero');
                if (movedFrom) addToast(`Moved from ${movedFrom} to Hero Section`);
              } else if (picker.mode === 'rhs') {
                if (picker.slotIndex !== undefined) {
                  setRhsArticles((prev) => {
                    const next = stripArticleFromSlots(prev, 3, art._id, picker.slotIndex);
                    next[picker.slotIndex] =
                      next[picker.slotIndex]?._id === art._id ? null : art;
                    return next;
                  });
                  if (!isRemoving) removeArticleFromHomepageExcept(art._id, 'rhs');
                  if (movedFrom) {
                    addToast(`Moved from ${movedFrom} to Right-Hand Sidebar (Slot ${picker.slotIndex + 1})`);
                  }
                  setPicker(null);
                } else {
                  if (!isRemoving && rhsArticles.filter(Boolean).length >= 3) return;
                  setRhsArticles((prev) => togglePositionalSlot(prev, 3, art));
                  if (!isRemoving) removeArticleFromHomepageExcept(art._id, 'rhs');
                  if (movedFrom) addToast(`Moved from ${movedFrom} to Right-Hand Sidebar`);
                }
              } else if (picker.mode === 'category') {
                const maxSlots = Math.max(3, picker.max || 3);
                if (picker.slotIndex !== undefined) {
                  setCatHighlights((prev) => {
                    const clearedOthers = {};
                    for (const [cid, arr] of Object.entries(prev)) {
                      clearedOthers[cid] = (arr || []).map((x, idx) =>
                        x && x._id === art._id && !(cid === picker.categoryId && idx === picker.slotIndex)
                          ? null
                          : x
                      );
                    }
                    const next = normalizeSlots(clearedOthers[picker.categoryId], 5);
                    next[picker.slotIndex] =
                      next[picker.slotIndex]?._id === art._id ? null : art;
                    return { ...clearedOthers, [picker.categoryId]: next };
                  });
                  if (!isRemoving) removeArticleFromHomepageExcept(art._id, 'category');
                  if (movedFrom) {
                    addToast(`Moved from ${movedFrom} to Category Highlights (Slot ${picker.slotIndex + 1})`);
                  }
                  setPicker(null);
                } else {
                  const curCount = (catHighlights[picker.categoryId] || []).slice(0, maxSlots).filter(Boolean).length;
                  if (!isRemoving && curCount >= maxSlots) return;
                  setCatHighlights((prev) => {
                    const clearedOthers = {};
                    for (const [cid, arr] of Object.entries(prev)) {
                      clearedOthers[cid] =
                        cid === picker.categoryId
                          ? arr
                          : (arr || []).map((x) => (x && x._id === art._id ? null : x));
                    }
                    return {
                      ...clearedOthers,
                      [picker.categoryId]: togglePositionalSlot(
                        clearedOthers[picker.categoryId],
                        maxSlots,
                        art
                      ),
                    };
                  });
                  if (!isRemoving) removeArticleFromHomepageExcept(art._id, 'category');
                  if (movedFrom) addToast(`Moved from ${movedFrom} to Category Highlights`);
                }
              } else if (picker.mode === 'categoryHero') {
                const cid = picker.categoryId;
                const heroMax = picker.max || 5;
                if (!isRemoving) {
                  setCatPopular((prev) => ({
                    ...prev,
                    [cid]: stripArticleFromSlots(prev[cid], 4, art._id),
                  }));
                }
                setCatPageHeroes((prev) => ({
                  ...prev,
                  [cid]: togglePositionalSlot(prev[cid], heroMax, art),
                }));
                if (movedFrom) addToast(`Moved from ${movedFrom} to Category Hero Carousel`);
              } else if (picker.mode === 'categoryPopular') {
                const cid = picker.categoryId;
                if (!isRemoving) {
                  setCatPageHeroes((prev) => ({
                    ...prev,
                    [cid]: stripArticleFromSlots(prev[cid], 5, art._id),
                  }));
                }
                if (picker.slotIndex !== undefined) {
                  setCatPopular((prev) => {
                    const next = stripArticleFromSlots(prev[cid], 4, art._id, picker.slotIndex);
                    next[picker.slotIndex] =
                      next[picker.slotIndex]?._id === art._id ? null : art;
                    return { ...prev, [cid]: next };
                  });
                  if (movedFrom) {
                    addToast(`Moved from ${movedFrom} to Popular Posts RHS (Slot ${picker.slotIndex + 1})`);
                  }
                  setPicker(null);
                } else {
                  setCatPopular((prev) => ({
                    ...prev,
                    [cid]: togglePositionalSlot(prev[cid], 4, art),
                  }));
                  if (movedFrom) addToast(`Moved from ${movedFrom} to Popular Posts RHS`);
                }
              }
            }}
            onClose={() => setPicker(null)}
          />
        );
      })()}
    </div>
  );
}

export default function SponsorshipsPage() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api.categories
      .list({ activeOnly: 'true', excludeSystem: 'true' })
      .then((res) =>
        setCategories(
          (Array.isArray(res) ? res : res.items || []).filter(
            (c) => !c.isSystem && c.slug !== 'home'
          )
        )
      )
      .catch(() => {});
  }, []);

  return <HomepagePlacementsSection categories={categories} />;
}
