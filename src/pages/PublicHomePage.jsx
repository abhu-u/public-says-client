import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Image as ImageIcon,
  ArrowRight,
  TrendingUp,
  Share2,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import LazyImage from '../components/LazyImage';
import SponsoredSpotlight from '../components/SponsoredSpotlight';
import PollAnalyticsSection from '../components/PollAnalyticsSection';
import HeroPollDescription from '../components/HeroPollDescription';
import HeroPollBody from '../components/HeroPollBody';
import ShareEmbedModal from '../components/ShareEmbedModal';
import ModalPortal from '../components/ModalPortal';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import {
  getCardDisplayTitle,
  getFeaturedImageProps,
  getHeroImageProps,
} from '../utils/articleDisplay';
import {
  formatCloseDateTime,
  isPollClosed,
  isPollInsightsEnabled,
  isPredictionPoll,
} from '../utils/pollPresentation';
import { clearCachedData, getCachedData, setCachedData } from '../utils/pageCache';

const HOME_CACHE_TTL_MS = 60000;

function getHomeCacheKey() {
  try {
    const token = localStorage.getItem('public_says_token') || '';
    return token ? `home_v1_${token.slice(-12)}` : 'home_v1_anon';
  } catch {
    return 'home_v1_anon';
  }
}

export default function PublicHomePage() {
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const { addToast } = useToast();
  const initialCacheRef = useRef(undefined);
  if (initialCacheRef.current === undefined) {
    initialCacheRef.current = getCachedData(getHomeCacheKey(), HOME_CACHE_TTL_MS);
  }
  const initialCache = initialCacheRef.current;

  const [mainBanner, setMainBanner] = useState(() => initialCache?.mainBanner || []);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [heroImgIdx, setHeroImgIdx] = useState(0);
  const [isHoveringHero, setIsHoveringHero] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState({}); // pollId -> optionId
  const [votingPollId, setVotingPollId] = useState(null);
  const [votedPollMap, setVotedPollMap] = useState({}); // pollId -> optionId
  const [insightsSlide, setInsightsSlide] = useState(null);
  const [sideBanner, setSideBanner] = useState(() => initialCache?.sideBanner || []);
  const [events, setEvents] = useState(() => initialCache?.events || []);

  const [popularPosts, setPopularPosts] = useState(() => initialCache?.popularPosts || []);
  const [categoryBlocks, setCategoryBlocks] = useState(() => initialCache?.categoryBlocks || []);
  const [mixedPosts, setMixedPosts] = useState(() => initialCache?.mixedPosts || []);
  const [shareTarget, setShareTarget] = useState(null);
  const [loadingBanners, setLoadingBanners] = useState(() => !initialCache);
  const [loadingFeed, setLoadingFeed] = useState(() => !initialCache);
  const prevUserIdRef = useRef(undefined);

  const loadHomepage = useCallback(() => {
    let active = true;
    const cacheKey = getHomeCacheKey();
    const eventsPromise = api.events
      .list({ upcoming: 'true', sort: 'upcoming', page: 1, limit: 8 })
      .then((evRes) => {
        const items = evRes.items || [];
        if (active) setEvents(items);
        return items;
      })
      .catch(() => []);

    const mainPromise = Promise.all([
      api.siteConfig.getHomepage().catch(() => null),
      api.articles.list({ status: 'Published', sort: 'popular', page: 1, limit: 100 }),
      api.articles.list({ status: 'Published', page: 1, limit: 100 }),
      api.categories.list({ activeOnly: 'true' }),
    ])
      .then(async ([siteCfg, popRes, latRes, catsRes]) => {
        if (!active) return null;
        const heroLimit = Math.min(5, Math.max(1, siteCfg?.heroCount || 5));
        const popularLimit = 10;
        const configuredHero = siteCfg?.heroArticles || [];
        const configuredRhs = siteCfg?.rhsArticles || [];
        const allPopular = popRes.items || [];
        const allRecent = latRes.items || [];
        const configuredCatIds = new Set(
          (siteCfg?.categoryHighlights || [])
            .flatMap((ch) => (ch.articles || []).slice(0, 3))
            .filter(Boolean)
            .map((a) => String(a._id))
        );
        const pinnedHeroIds = new Set(
          configuredHero.filter(Boolean).map((a) => String(a._id))
        );
        const pinnedRhsIds = new Set(
          configuredRhs.filter(Boolean).map((a) => String(a._id))
        );

        const fillSlots = (selected, fallbackList, limit, excludeSet = new Set()) => {
          const result = new Array(limit).fill(null);
          const seen = new Set(excludeSet);
          for (let i = 0; i < Math.min(selected.length, limit); i++) {
            const item = selected[i];
            if (item && item._id && !seen.has(String(item._id))) {
              result[i] = item;
              seen.add(String(item._id));
            }
          }
          let fbIdx = 0;
          for (let i = 0; i < limit; i++) {
            if (!result[i]) {
              while (fbIdx < fallbackList.length && seen.has(String(fallbackList[fbIdx]._id))) {
                fbIdx++;
              }
              if (fbIdx < fallbackList.length) {
                result[i] = fallbackList[fbIdx];
                seen.add(String(fallbackList[fbIdx]._id));
                fbIdx++;
              }
            }
          }
          return result.filter(Boolean);
        };

        const takeUnique = (list, limit, seenSet) => {
          const out = [];
          for (const item of list || []) {
            if (out.length >= limit) break;
            if (item && item._id && !seenSet.has(String(item._id))) {
              seenSet.add(String(item._id));
              out.push(item);
            }
          }
          return out;
        };

        // Track every article already placed on the page so no article appears twice
        const pageSeenIds = new Set();

        // 1. Hero Section (LHS, recency-based when slots aren't pinned; never hijacks pinned RHS/Category items)
        const heroFallback = allRecent.filter(
          (a) => !pinnedRhsIds.has(String(a._id)) && !configuredCatIds.has(String(a._id))
        );
        const topHero = fillSlots(configuredHero, heroFallback, heroLimit, pageSeenIds);
        topHero.forEach((a) => pageSeenIds.add(String(a._id)));

        // 2. Latest Stories RHS (3 cards, recency-based when slots aren't pinned; never duplicates Hero or pinned Category items)
        const rhsFallback = allRecent.filter(
          (a) => !pinnedHeroIds.has(String(a._id)) && !configuredCatIds.has(String(a._id))
        );
        const topRhs = fillSlots(configuredRhs, rhsFallback, 3, pageSeenIds);
        topRhs.forEach((a) => pageSeenIds.add(String(a._id)));

        setMainBanner(topHero);
        setSideBanner(topRhs);
        // Unblock hero + latest stories immediately so the LCP image starts downloading right away
        setLoadingBanners(false);

        // 3. Category Rows (3 cards per category, recency-based after pinned slots; strictly deduplicated across the page)
        const highlightMap = new Map(
          (siteCfg?.categoryHighlights || []).map((ch) => [String(ch.categoryId), ch.articles || []])
        );
        const activeCats = (Array.isArray(catsRes) ? catsRes : catsRes.items || []).filter(
          (c) => !c.isSystem && c.slug !== 'home'
        );

        // First pass: assign pinned + already-fetched recent articles synchronously
        const pendingCats = [];
        for (const cat of activeCats) {
          const catIdStr = String(cat._id);
          const customSlots = (highlightMap.get(catIdStr) || []).slice(0, 3);
          const catRecent = allRecent.filter(
            (a) =>
              String(a.categoryId?._id || a.categoryId) === catIdStr &&
              !pageSeenIds.has(String(a._id)) &&
              !configuredCatIds.has(String(a._id))
          );
          const catArticles = fillSlots(customSlots, catRecent, 3, pageSeenIds);
          catArticles.forEach((a) => pageSeenIds.add(String(a._id)));
          pendingCats.push({ category: cat, catArticles });
        }

        // Second pass: only fetch under-filled category slots if there are more published articles beyond the 100 already loaded
        const hasMoreArticles = allRecent.length >= 100;
        const excludeSnapshot = Array.from(pageSeenIds).join(',');
        const fallbackResults = hasMoreArticles
          ? await Promise.all(
              pendingCats.map(({ category, catArticles }) => {
                if (catArticles.length >= 3) return Promise.resolve([]);
                const needed = 3 - catArticles.length;
                return api.articles
                  .list({
                    status: 'Published',
                    categoryId: category._id,
                    page: 1,
                    limit: needed + 6,
                    excludeIds: excludeSnapshot,
                  })
                  .then((r) => r.items || [])
                  .catch(() => []);
              })
            )
          : pendingCats.map(() => []);
        if (!active) return null;

        const blocks = [];
        pendingCats.forEach(({ category, catArticles }, idx) => {
          let finalArticles = catArticles;
          if (finalArticles.length < 3) {
            const needed = 3 - finalArticles.length;
            finalArticles = [
              ...finalArticles,
              ...takeUnique(
                fallbackResults[idx].filter((a) => !configuredCatIds.has(String(a._id))),
                needed,
                pageSeenIds
              ),
            ];
          }
          if (finalArticles.length > 0) {
            blocks.push({
              category,
              lead: finalArticles[0] || null,
              others: finalArticles.slice(1, 3),
            });
          }
        });
        setCategoryBlocks(blocks);

        // 4. Sticky Popular Posts Rail (Extreme RHS — popularity by views desc, falling back to recency; strictly deduplicated)
        const popItems = takeUnique([...allPopular, ...allRecent], popularLimit, pageSeenIds);
        setPopularPosts(popItems);

        // 5. Mixed Feed (2 rows = 8 cards after category blocks — round-robin by recency; strictly deduplicated)
        const mixedLimit = 8;
        const groupedByCategory = new Map();
        for (const item of allRecent) {
          if (!item?._id || pageSeenIds.has(String(item._id))) continue;
          const cid = String(item.categoryId?._id || item.categoryId || 'other');
          if (!groupedByCategory.has(cid)) groupedByCategory.set(cid, []);
          groupedByCategory.get(cid).push(item);
        }
        const mixedList = [];
        let addedInPass = true;
        while (mixedList.length < mixedLimit && addedInPass) {
          addedInPass = false;
          for (const [, list] of groupedByCategory) {
            if (mixedList.length >= mixedLimit) break;
            const nextItem = list.shift();
            if (nextItem) {
              pageSeenIds.add(String(nextItem._id));
              mixedList.push(nextItem);
              addedInPass = true;
            }
          }
        }
        setMixedPosts(mixedList);

        return {
          mainBanner: topHero,
          sideBanner: topRhs,
          categoryBlocks: blocks,
          popularPosts: popItems,
          mixedPosts: mixedList,
        };
      })
      .catch(() => null)
      .finally(() => {
        if (active) {
          setLoadingBanners(false);
          setLoadingFeed(false);
        }
      });

    // Save combined snapshot to cache once both main feed and events finish
    Promise.all([mainPromise, eventsPromise]).then(([mainData, evItems]) => {
      if (!active || !mainData) return;
      setCachedData(cacheKey, { ...mainData, events: evItems });
    });

    return () => {
      active = false;
    };
  }, []);

  // Fetch once immediately on mount (api/client.js already attaches any stored auth token)
  useEffect(() => {
    return loadHomepage();
  }, [loadHomepage]);

  // Refetch only when user actually logs in or logs out after initial auth check completes
  useEffect(() => {
    if (authLoading) return;
    const currentId = user?._id || null;
    if (prevUserIdRef.current === undefined) {
      prevUserIdRef.current = currentId;
      return;
    }
    if (prevUserIdRef.current !== currentId) {
      prevUserIdRef.current = currentId;
      return loadHomepage();
    }
  }, [authLoading, user?._id, loadHomepage]);

  const activeSlide = mainBanner[bannerIdx] || null;
  const activePollId = activeSlide?.pollId?._id;
  const isBannerPaused =
    isHoveringHero ||
    Boolean(insightsSlide) ||
    Boolean(activePollId && selectedOptions[activePollId]) ||
    Boolean(activePollId && votedPollMap[activePollId]);

  const activePoll = activeSlide?.pollId || null;
  const hasVotedHero = Boolean(
    activePoll && (votedPollMap[activePoll._id] || activePoll.userVoteOptionId)
  );
  const isClosedHero = isPollClosed(activePoll);
  const pollAllowsInsights = Boolean(activePoll && isPollInsightsEnabled(activePoll));
  const insightsUnlockedHero = Boolean(pollAllowsInsights && (hasVotedHero || isClosedHero));
  const activeIsPrediction = Boolean(activePoll && isPredictionPoll(activePoll));
  const heroImageCfg = getHeroImageProps(activeSlide);
  const heroMediaList = (() => {
    const list = [];
    const seen = new Set();
    if (heroImageCfg.src) {
      seen.add(heroImageCfg.src);
      list.push({
        src: heroImageCfg.src,
        fitClass: heroImageCfg.fitClass,
        objectPosition: heroImageCfg.objectPosition,
      });
    }
    for (const url of activeSlide?.galleryImages || []) {
      const clean = String(url || '').trim();
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      list.push({ src: clean, fitClass: 'object-cover', objectPosition: '50% 50%' });
    }
    return list;
  })();
  const activeHeroMedia = heroMediaList[heroImgIdx] || heroMediaList[0] || heroImageCfg;
  const heroImageCount = heroMediaList.length;
  const slideDurationMs = Math.max(7000, heroImageCount * 3500);

  // Reset carousel image index whenever the active hero slide changes
  useEffect(() => {
    setHeroImgIdx(0);
  }, [activeSlide?._id]);

  // Cycle gallery images inside the active hero card every 3.5s
  useEffect(() => {
    if (heroImageCount <= 1 || isBannerPaused) return;
    const t = setInterval(() => {
      setHeroImgIdx((i) => (i + 1) % heroImageCount);
    }, 3500);
    return () => clearInterval(t);
  }, [heroImageCount, isBannerPaused, activeSlide?._id]);

  // Auto-advance main banner after all carousel images finish cycling (min 7s); pauses on hover/selection/vote
  useEffect(() => {
    if (mainBanner.length <= 1 || isBannerPaused) return;
    const t = setTimeout(() => {
      setBannerIdx((i) => (i + 1) % mainBanner.length);
    }, slideDurationMs);
    return () => clearTimeout(t);
  }, [mainBanner.length, isBannerPaused, bannerIdx, slideDurationMs]);

  const submitBannerVote = async (pollId, optionId) => {
    setVotingPollId(pollId);
    try {
      const updated = await api.polls.vote(pollId, { optionId });
      clearCachedData(getHomeCacheKey());
      setVotedPollMap((prev) => ({ ...prev, [pollId]: optionId }));
      setMainBanner((prev) =>
        prev.map((slide) => {
          if (slide.pollId?._id !== pollId) return slide;
          const total = updated.totalVotes ?? 0;
          return {
            ...slide,
            pollId: {
              ...slide.pollId,
              totalVotes: total,
              resultsVisible: updated.resultsVisible,
              resultsHidden: updated.resultsHidden,
              chartsVisible: updated.chartsVisible,
              chartsHidden: updated.chartsHidden,
              isAnswerRevealed: updated.isAnswerRevealed,
              correctAnswerConfig: updated.correctAnswerConfig,
              userVoteOptionId: updated.userVoteOptionId || optionId,
              options: (updated.options || []).map((o) => ({
                ...o,
                percentage: total > 0 ? Math.round(((o.votes || 0) / total) * 100) : 0,
              })),
            },
          };
        })
      );
      addToast('Vote saved');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setVotingPollId(null);
    }
  };

  const handleBannerVoteSubmit = (e, pollId) => {
    e.preventDefault();
    const optionId = selectedOptions[pollId];
    if (!optionId) return;
    if (!user) {
      openAuthModal(() => submitBannerVote(pollId, optionId));
      return;
    }
    submitBannerVote(pollId, optionId);
  };

  return (
    <PublicLayout>
      <div className="space-y-7">
        <SponsoredSpotlight placement="Homepage" />

        {/* ─── HERO ROW: Expanded Main Banner (LHS) + Editorial Side Banner · 3 latest (RHS) ─── */}
        <section className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_336px] gap-4 items-stretch">
          {/* Left: Main banner */}
          <div className="flex flex-col relative z-10 min-w-0">
            {/* Live Community Poll / Prediction Poll / Featured Story tag OUTSIDE hero card, aligned on same line as Latest Stories */}
            <div className="flex items-center justify-between gap-2 px-1 mb-1.5 min-h-[24px] shrink-0">
              {loadingBanners ? (
                <div className="h-3.5 w-36 rounded-full bg-[#E4E8F2]/80 animate-pulse" />
              ) : activeSlide ? (
                activeSlide.pollId?.options?.length > 0 ? (
                  activeIsPrediction ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#001A4D] whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#001A4D] ring-[3px] ring-[#001A4D]/15 shrink-0" />
                      {isClosedHero ? 'Prediction Poll · Closed' : 'Prediction Poll'}
                    </span>
                  ) : isClosedHero ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-caption whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-caption/70 shrink-0" />
                      Closed Poll
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-brand whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand ring-[3px] ring-brand/15 shrink-0" />
                      Live Community Poll
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-brand whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent ring-[3px] ring-accent/15 shrink-0" />
                    Featured Story
                  </span>
                )
              ) : (
                <span />
              )}
            </div>

            <div
              onMouseEnter={() => setIsHoveringHero(true)}
              onMouseLeave={() => setIsHoveringHero(false)}
              className="relative z-10 overflow-hidden flex-1 md:flex-none bg-white/95 backdrop-blur-md border border-border/90 rounded-2xl p-3.5 sm:p-5 shadow-[0_18px_42px_-22px_rgba(0,26,77,0.14),0_4px_14px_-6px_rgba(0,26,77,0.06)] flex flex-col justify-between md:h-[500px] lg:h-[520px] xl:h-[540px]"
            >
              {loadingBanners ? (
                <div className="grid grid-cols-1 md:grid-cols-[1.32fr_1fr] xl:grid-cols-[1.5fr_1fr] gap-4 sm:gap-5 items-stretch h-full animate-pulse">
                  <div className="flex flex-col gap-2.5 h-full min-h-0">
                    <div className="w-full aspect-[4/3] md:aspect-auto md:flex-1 min-h-0 rounded-2xl bg-[#E4E8F2]/80" />
                    <div className="flex items-center justify-between px-1 shrink-0">
                      <div className="h-3 w-24 rounded bg-[#E4E8F2]/60" />
                      <div className="h-2 w-16 rounded-full bg-[#E4E8F2]/60" />
                    </div>
                  </div>
                  <div className="flex flex-col justify-between gap-4 h-full py-1">
                    <div className="space-y-3.5">
                      <div className="space-y-2">
                        <div className="h-6 w-full rounded bg-[#E4E8F2]/80" />
                        <div className="h-6 w-4/5 rounded bg-[#E4E8F2]/80" />
                      </div>
                      <div className="space-y-2 pt-1">
                        <div className="h-11 w-full rounded-xl bg-[#E4E8F2]/60" />
                        <div className="h-11 w-full rounded-xl bg-[#E4E8F2]/60" />
                        <div className="h-11 w-full rounded-xl bg-[#E4E8F2]/60" />
                      </div>
                      <div className="h-10 w-32 rounded-full bg-[#E4E8F2]/80" />
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-border/60">
                      <div className="h-5 w-24 rounded-full bg-[#E4E8F2]/60" />
                      <div className="flex gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#E4E8F2]/60" />
                        <div className="w-8 h-8 rounded-full bg-[#E4E8F2]/60" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : !activeSlide ? (
                <div className="p-10 text-sm text-caption flex-1 flex items-center justify-center">
                  No published articles yet.
                </div>
              ) : (
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-[1.32fr_1fr] xl:grid-cols-[1.5fr_1fr] gap-4 sm:gap-5 items-stretch flex-1 min-h-0">
                  {/* Left: Large Edge-Filling Landscape Image + Subtle Meta Strip */}
                  <div className="flex flex-col gap-2.5 h-full min-h-0">
                    <Link
                      key={activeSlide._id}
                      to={`/article/${activeSlide.slug}`}
                      className="relative group/hero-img block w-full aspect-[4/3] md:aspect-auto md:flex-1 min-h-0 rounded-2xl overflow-hidden bg-white ring-1 ring-brand-border/60 shadow-sm animate-slide-fade"
                    >
                      {activeHeroMedia.src ? (
                        <LazyImage
                          key={activeHeroMedia.src}
                          eager
                          src={activeHeroMedia.src}
                          alt={activeSlide.pollId?.question || activeSlide.title}
                          style={{ objectPosition: activeHeroMedia.objectPosition }}
                          className={`w-full h-full ${activeHeroMedia.fitClass} transition-transform duration-500 ease-out group-hover/hero-img:scale-[1.03] animate-slide-fade`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-wash via-surface to-brand-border/40 text-brand-light">
                          <div className="w-14 h-14 rounded-2xl bg-white/85 border border-brand-border/60 flex items-center justify-center shadow-sm">
                            <ImageIcon className="w-7 h-7" />
                          </div>
                        </div>
                      )}

                      {/* Top-left frosted category badge */}
                      <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-white/60 shadow-sm text-xs font-semibold text-ink">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
                        Top in {activeSlide.categoryId?.name || 'Featured'}
                      </span>

                      {heroImageCount > 1 && (
                        <div className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-ink/45 backdrop-blur-sm">
                          {heroMediaList.map((img, idx) => (
                            <button
                              key={`${img.src}-${idx}`}
                              type="button"
                              aria-label={`Show image ${idx + 1} of ${heroImageCount}`}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setHeroImgIdx(idx);
                              }}
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                idx === heroImgIdx
                                  ? 'w-4 bg-white'
                                  : 'w-1.5 bg-white/55 hover:bg-white/85'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </Link>

                    {/* Clean meta & slide dots underneath image (no consumer vote/view counts) */}
                    <div className="flex items-center justify-between gap-2 px-1 shrink-0">
                      <span className="text-xs font-medium text-caption inline-flex items-center gap-2 flex-wrap">
                        <span>
                          {new Date(activeSlide.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        {activeSlide.pollId?.votingSettings?.closesAt && (
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            · <Clock className="w-3 h-3" />
                            {isClosedHero ? 'Closed' : 'Closes'}{' '}
                            {formatCloseDateTime(activeSlide.pollId.votingSettings.closesAt)}
                          </span>
                        )}
                      </span>

                      {mainBanner.length > 1 && (
                        <div className="flex items-center gap-1.5">
                          {mainBanner.map((slide, idx) => (
                            <button
                              key={slide._id || idx}
                              type="button"
                              onClick={() => setBannerIdx(idx)}
                              aria-label={`Go to slide ${idx + 1}`}
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                idx === bannerIdx
                                  ? 'w-5 bg-brand'
                                  : 'w-1.5 bg-border hover:bg-brand-light'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Top Actions (Insights & Share), Headline above Description, Interactive Poll & Pinned Toggle Footer */}
                  <div className="relative z-10 flex flex-col justify-between gap-2.5 md:min-h-0">
                    <div className="flex items-center justify-end gap-2 shrink-0">
                      {insightsUnlockedHero ? (
                        <button
                          type="button"
                          onClick={() => setInsightsSlide(activeSlide)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-wash border border-brand-border text-brand-dark hover:bg-brand hover:border-brand hover:text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                        >
                          <TrendingUp className="w-3 h-3" />
                          Insights
                        </button>
                      ) : (
                        pollAllowsInsights && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border text-caption text-[11px] font-medium whitespace-nowrap">
                            <TrendingUp className="w-3 h-3 text-brand" />
                            Insights after vote
                          </span>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => setShareTarget(activeSlide)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border hover:border-brand text-[11px] font-semibold text-ink hover:text-brand transition-colors whitespace-nowrap"
                        aria-label="Share this story"
                      >
                        <Share2 className="w-3 h-3 text-brand" />
                        Share
                      </button>
                    </div>

                    <div
                      key={activeSlide._id}
                      className="flex-1 flex flex-col min-h-0 md:overflow-y-auto animate-slide-fade [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      <div className="space-y-2.5 sm:space-y-3">
                        <Link
                          to={`/article/${activeSlide.slug}`}
                          title={activeSlide.pollId?.question || activeSlide.title}
                          className="block group"
                        >
                          <h1 className="font-display font-bold text-lg sm:text-[21px] xl:text-[23px] text-ink group-hover:text-brand transition-colors leading-[1.24] tracking-[-0.01em] line-clamp-3">
                            {activeSlide.pollId?.question || activeSlide.title}
                          </h1>
                        </Link>

                        <HeroPollDescription slide={activeSlide} />

                        {!activeSlide.pollId?.options?.length && (
                          <div className="space-y-4 pt-1">
                            {activeSlide.excerpt && (
                              <p className="text-sm xl:text-[15px] text-muted leading-relaxed line-clamp-4">
                                {activeSlide.excerpt}
                              </p>
                            )}
                            <Link
                              to={`/article/${activeSlide.slug}`}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-sm font-semibold shadow-[0_6px_18px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 transition-opacity"
                            >
                              Read Full Story <ArrowRight className="w-4 h-4" />
                            </Link>
                          </div>
                        )}

                        {/* Interactive Radio Voting or Closed / Voted Results */}
                        <HeroPollBody
                          poll={activeSlide.pollId}
                          inputPrefix="hero-poll"
                          votedOptionId={
                            votedPollMap[activeSlide.pollId?._id] ||
                            activeSlide.pollId?.userVoteOptionId
                          }
                          selectedOptionId={selectedOptions[activeSlide.pollId?._id]}
                          votingPollId={votingPollId}
                          onSelectOption={(pollId, optId) =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [pollId]: optId,
                            }))
                          }
                          onSubmitVote={handleBannerVoteSubmit}
                        />
                      </div>
                    </div>

                    {/* Bottom Pinned Footer: View Details (Left) + Fixed Slide Controls (Right) */}
                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-brand-border/70 shrink-0">
                      <Link
                        to={`/article/${activeSlide.slug}`}
                        className="group/link inline-flex items-center gap-1 text-sm font-semibold text-brand hover:text-brand-dark transition-colors whitespace-nowrap"
                      >
                        View Details
                        <ArrowRight className="w-4 h-4 transition-transform group-hover/link:translate-x-0.5" />
                      </Link>

                      {mainBanner.length > 1 && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs font-medium text-caption tabular-nums min-w-[2.5rem] text-right mr-0.5">
                            {bannerIdx + 1} / {mainBanner.length}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setBannerIdx((i) => (i - 1 + mainBanner.length) % mainBanner.length)
                            }
                            className="w-8 h-8 rounded-full border border-brand-border/80 bg-white/90 text-ink hover:bg-brand hover:border-brand hover:text-white flex items-center justify-center transition-colors"
                            aria-label="Previous story"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setBannerIdx((i) => (i + 1) % mainBanner.length)}
                            className="w-8 h-8 rounded-full border border-brand-border/80 bg-white/90 text-ink hover:bg-brand hover:border-brand hover:text-white flex items-center justify-center transition-colors"
                            aria-label="Next story"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Editorial Side banner · 1 Lead + 2 Compact (3 latest) */}
          <div className="flex flex-col relative z-10 min-w-0">
            <div className="flex items-center justify-between px-1 mb-1.5 min-h-[24px] shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
                <span className="w-1.5 h-1.5 rounded-full bg-brand ring-[3px] ring-brand/15 shrink-0" />
                Latest Stories
              </span>
              <span className="text-[11px] font-medium text-caption">Quick Reads</span>
            </div>

            {loadingBanners ? (
              <div className="flex-1 flex flex-col gap-2.5 animate-pulse">
                <div className="rounded-2xl bg-white/95 border border-border/80 overflow-hidden shrink-0">
                  <div className="w-full h-[180px] sm:h-[200px] lg:h-[154px] xl:h-[168px] bg-[#E4E8F2]/80" />
                  <div className="p-3 space-y-2">
                    <div className="h-4 w-full rounded bg-[#E4E8F2]/80" />
                    <div className="h-4 w-3/4 rounded bg-[#E4E8F2]/80" />
                    <div className="h-3 w-1/2 rounded bg-[#E4E8F2]/60 pt-0.5" />
                  </div>
                </div>
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                  {Array.from({ length: 2 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex items-stretch gap-3 p-2.5 rounded-2xl bg-white/95 border border-border/80"
                    >
                      <div className="w-[104px] sm:w-[110px] min-h-[84px] rounded-xl bg-[#E4E8F2]/80 shrink-0" />
                      <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                        <div className="h-3 w-20 rounded bg-[#E4E8F2]/60" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-full rounded bg-[#E4E8F2]/80" />
                          <div className="h-3.5 w-4/5 rounded bg-[#E4E8F2]/80" />
                        </div>
                        <div className="h-2.5 w-16 rounded bg-[#E4E8F2]/60" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : sideBanner.length === 0 ? (
              <div className="flex-1 rounded-2xl bg-white/90 border border-border/90 p-5 text-xs text-caption flex items-center justify-center">
                No recent stories yet.
              </div>
            ) : (
              <div className="flex-1 flex flex-col gap-2.5">
                {(() => {
                  const [leadStory, ...restStories] = sideBanner.slice(0, 3);
                  return (
                    <>
                      {leadStory && (
                        <div
                          key={leadStory._id}
                          className="bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl overflow-hidden shadow-[0_10px_28px_-16px_rgba(0,26,77,0.12)] hover:border-brand/45 hover:-translate-y-px hover:shadow-[0_14px_30px_-14px_rgba(255,47,117,0.22)] transition-all duration-200 group flex flex-col shrink-0"
                        >
                          <Link
                            to={`/article/${leadStory.slug}`}
                            className="relative w-full h-[180px] sm:h-[200px] lg:h-[154px] xl:h-[168px] bg-surface overflow-hidden shrink-0 block"
                          >
                            {leadStory.featuredImage ? (
                              <LazyImage
                                src={leadStory.featuredImage}
                                alt={getCardDisplayTitle(leadStory)}
                                style={{
                                  objectPosition: getFeaturedImageProps(leadStory).objectPosition,
                                }}
                                className={`w-full h-full ${getFeaturedImageProps(leadStory).fitClass} transition-transform duration-500 ease-out group-hover:scale-105`}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-wash via-surface to-brand-border/40 text-brand-light">
                                <ImageIcon className="w-6 h-6" />
                              </div>
                            )}
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-md border border-white/60 shadow-sm text-[10.5px] font-semibold text-ink">
                              {leadStory.categoryId?.name || 'Latest'}
                            </span>
                          </Link>
                          <div className="p-3 space-y-1.5">
                            <Link to={`/article/${leadStory.slug}`} className="block">
                              <p className="font-display text-[14.5px] font-bold text-ink group-hover:text-brand line-clamp-2 leading-snug transition-colors">
                                {getCardDisplayTitle(leadStory)}
                              </p>
                            </Link>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-caption">
                              <span>
                                {new Date(leadStory.createdAt).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                              <button
                                type="button"
                                onClick={() => setShareTarget(leadStory)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-brand-wash text-caption hover:text-brand font-semibold transition-colors"
                                aria-label={`Share ${getCardDisplayTitle(leadStory)}`}
                              >
                                <Share2 className="w-3 h-3" />
                                Share
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {restStories.length > 0 && (
                        <div
                          className={`flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 ${
                            restStories.length === 2 ? 'lg:grid-rows-2' : ''
                          }`}
                        >
                          {restStories.map((art) => {
                            const rhsImg = getHeroImageProps(art);
                            return (
                            <div
                              key={art._id}
                              className="flex items-stretch gap-3 p-2.5 rounded-2xl bg-white/95 backdrop-blur-sm border border-border/90 shadow-[0_8px_22px_-16px_rgba(0,26,77,0.10)] hover:bg-gradient-to-r hover:from-white hover:to-brand-wash/55 hover:border-brand/45 hover:-translate-y-px hover:shadow-[0_12px_26px_-14px_rgba(255,47,117,0.2)] transition-all duration-200 group min-w-0"
                            >
                              <Link
                                to={`/article/${art.slug}`}
                                className="w-[104px] sm:w-[110px] min-h-[84px] self-stretch rounded-xl overflow-hidden bg-white ring-1 ring-ink/5 shrink-0 flex items-center justify-center"
                              >
                                {rhsImg.src ? (
                                  <LazyImage
                                    src={rhsImg.src}
                                    alt={getCardDisplayTitle(art)}
                                    style={{ objectPosition: rhsImg.objectPosition }}
                                    className={`w-full h-full ${rhsImg.fitClass} transition-transform duration-500 ease-out group-hover:scale-105`}
                                  />
                                ) : (
                                  <ImageIcon className="w-5 h-5 text-brand-light" />
                                )}
                              </Link>
                              <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                                <span className="text-[11px] font-semibold text-brand truncate">
                                  {art.categoryId?.name || 'Story'}
                                </span>
                                <Link to={`/article/${art.slug}`} className="block">
                                  <p className="font-display text-[13px] xl:text-[13.5px] font-semibold text-ink group-hover:text-brand line-clamp-2 leading-[1.3] transition-colors">
                                    {getCardDisplayTitle(art)}
                                  </p>
                                </Link>
                                <div className="flex items-center justify-between gap-2 text-[11px] text-caption">
                                  <span>
                                    {new Date(art.createdAt).toLocaleDateString(undefined, {
                                      month: 'short',
                                      day: 'numeric',
                                    })}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setShareTarget(art)}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full hover:bg-brand-wash text-caption hover:text-brand font-semibold transition-colors shrink-0"
                                    aria-label={`Share ${getCardDisplayTitle(art)}`}
                                  >
                                    <Share2 className="w-3 h-3" />
                                    Share
                                  </button>
                                </div>
                              </div>
                            </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </section>

        {/* ─── MAIN FEED: Category Blocks 3-per-row (LHS) + Sticky Popular Posts Rail (aligned with Latest Stories) ─── */}
        <section
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_336px] gap-4 items-start"
          style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 900px' }}
        >
          {/* LHS: Category Blocks stacked vertically */}
          <div className="min-w-0 space-y-8">
            {loadingFeed ? (
              Array.from({ length: 2 }).map((_, blockIdx) => (
                <div key={blockIdx} className="space-y-4 animate-pulse">
                  <div className="flex items-center justify-between">
                    <div className="h-8 w-44 rounded bg-[#E4E8F2]/80" />
                    <div className="h-7 w-20 rounded-full bg-[#E4E8F2]/60" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 3 }).map((__, cardIdx) => (
                      <div
                        key={cardIdx}
                        className="bg-white/95 border border-border rounded-2xl overflow-hidden"
                      >
                        <div className="bg-[#E4E8F2]/80 aspect-[16/10] w-full" />
                        <div className="p-4 space-y-2">
                          <div className="h-3 w-20 rounded bg-[#E4E8F2]/60" />
                          <div className="h-4 w-full rounded bg-[#E4E8F2]/80" />
                          <div className="h-4 w-3/4 rounded bg-[#E4E8F2]/80" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : categoryBlocks.length === 0 ? (
              <div className="bg-white/90 border border-border/90 rounded-2xl p-10 text-center text-sm text-caption">
                No category stories available yet.
              </div>
            ) : (
              categoryBlocks.map(({ category, lead, others }) => (
                <div key={category._id} className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      to={`/category/${category.slug}`}
                      className="inline-flex items-center gap-2.5 font-display font-bold text-xl text-ink hover:text-brand transition-colors group"
                    >
                      <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-brand to-accent shrink-0" />
                      {category.name}
                    </Link>
                    <Link
                      to={`/category/${category.slug}`}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/85 border border-border hover:border-brand text-xs font-semibold text-brand transition-colors shadow-sm"
                    >
                      View all <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {lead && (
                      <div className="bg-white/95 border border-border/90 rounded-2xl overflow-hidden shadow-[0_8px_24px_-16px_rgba(0,26,77,0.10)] hover:border-brand/45 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(255,47,117,0.22),0_8px_18px_-10px_rgba(0,26,77,0.10)] transition-all duration-200 flex flex-col group">
                        <Link
                          to={`/article/${lead.slug}`}
                          className="relative bg-surface aspect-[16/10] w-full overflow-hidden block"
                        >
                          {lead.featuredImage ? (
                            <LazyImage
                              src={lead.featuredImage}
                              alt={getCardDisplayTitle(lead)}
                              style={{ objectPosition: getFeaturedImageProps(lead).objectPosition }}
                              className={`w-full h-full ${getFeaturedImageProps(lead).fitClass} transition-transform duration-500 ease-out group-hover:scale-105`}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-wash/70 to-surface text-brand-light">
                              <ImageIcon className="w-6 h-6" />
                            </div>
                          )}
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm border border-white/60 text-[10px] font-semibold text-brand-dark shadow-sm">
                            Featured
                          </span>
                        </Link>
                        <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                          <Link to={`/article/${lead.slug}`} className="block">
                            <h3 className="font-display font-semibold text-sm text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                              {getCardDisplayTitle(lead)}
                            </h3>
                          </Link>
                          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-medium text-caption">
                            <span>
                              {new Date(lead.createdAt).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShareTarget(lead)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-brand-wash text-caption hover:text-brand font-semibold transition-colors"
                              aria-label={`Share ${getCardDisplayTitle(lead)}`}
                            >
                              <Share2 className="w-3 h-3" /> Share
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {others.map((art) => (
                      <div
                        key={art._id}
                        className="bg-white/95 border border-border/90 rounded-2xl overflow-hidden shadow-[0_8px_24px_-16px_rgba(0,26,77,0.10)] hover:border-brand/45 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(255,47,117,0.22),0_8px_18px_-10px_rgba(0,26,77,0.10)] transition-all duration-200 flex flex-col group"
                      >
                        <Link
                          to={`/article/${art.slug}`}
                          className="relative bg-surface aspect-[16/10] w-full overflow-hidden block"
                        >
                          {art.featuredImage ? (
                            <LazyImage
                              src={art.featuredImage}
                              alt={getCardDisplayTitle(art)}
                              style={{ objectPosition: getFeaturedImageProps(art).objectPosition }}
                              className={`w-full h-full ${getFeaturedImageProps(art).fitClass} transition-transform duration-500 ease-out group-hover:scale-105`}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-wash/70 to-surface text-brand-light">
                              <ImageIcon className="w-6 h-6" />
                            </div>
                          )}
                        </Link>
                        <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                          <Link to={`/article/${art.slug}`} className="block">
                            <h3 className="font-display font-semibold text-sm text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                              {getCardDisplayTitle(art)}
                            </h3>
                          </Link>
                          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-medium text-caption">
                            <span>
                              {new Date(art.createdAt).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShareTarget(art)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-brand-wash text-caption hover:text-brand font-semibold transition-colors"
                              aria-label={`Share ${getCardDisplayTitle(art)}`}
                            >
                              <Share2 className="w-3 h-3" /> Share
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Extreme RHS: Sticky Narrow Long-Running Popular Posts List (no numbering, no share button) */}
          <aside className="min-w-0 lg:sticky lg:top-24">
            <div className="bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl p-4 shadow-[0_12px_34px_-18px_rgba(0,26,77,0.12),0_2px_8px_-4px_rgba(0,26,77,0.04)] lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="flex items-center justify-between pb-3 border-b border-border/80">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-wash to-accent/15 text-brand flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-display font-bold text-base text-ink leading-tight">
                      Popular Posts
                    </h2>
                    <p className="text-[10.5px] font-medium text-caption">Most read stories</p>
                  </div>
                </div>
              </div>

              {loadingFeed ? (
                <div className="divide-y divide-border/70 animate-pulse pt-1">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div key={idx} className="py-2.5 flex items-start gap-2.5">
                      <div className="w-16 h-12 rounded-lg bg-[#E4E8F2]/80 shrink-0" />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="h-3 w-full rounded bg-[#E4E8F2]/80" />
                        <div className="h-3 w-4/5 rounded bg-[#E4E8F2]/80" />
                        <div className="h-2.5 w-1/2 rounded bg-[#E4E8F2]/60" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : popularPosts.length === 0 ? (
                <p className="text-xs text-caption py-6 text-center">
                  Top popular stories are featured in the main banner above.
                </p>
              ) : (
                <div className="divide-y divide-border/60">
                  {popularPosts.map((art) => (
                    <Link
                      key={art._id}
                      to={`/article/${art.slug}`}
                      className="py-2.5 first:pt-2.5 last:pb-1 flex items-start gap-2.5 group rounded-lg hover:bg-brand-wash/35 px-1.5 -mx-1.5 transition-colors"
                    >
                      <div className="relative w-[76px] h-[56px] rounded-lg overflow-hidden bg-surface ring-1 ring-ink/5 shrink-0 flex items-center justify-center">
                        {art.featuredImage ? (
                          <LazyImage
                            src={art.featuredImage}
                            alt={getCardDisplayTitle(art)}
                            style={{ objectPosition: getFeaturedImageProps(art).objectPosition }}
                            className={`w-full h-full ${getFeaturedImageProps(art).fitClass} transition-transform duration-300 group-hover:scale-105`}
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-brand-light" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-display text-[13px] font-semibold text-ink group-hover:text-brand transition-colors line-clamp-2 leading-[1.32]">
                          {getCardDisplayTitle(art)}
                        </p>
                        <div className="flex items-center justify-between gap-1.5 text-[10.5px] text-caption">
                          <span className="truncate text-brand font-semibold">
                            {art.categoryId?.name || 'Story'}
                          </span>
                          <span className="shrink-0">
                            {new Date(art.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* ─── MIXED FEED (2 rows = 8 posts across categories after category sections) ─── */}
        {mixedPosts.length > 0 && (
          <section
            className="space-y-4"
            style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 650px' }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-brand to-accent shrink-0" />
                <h2 className="font-display font-bold text-2xl sm:text-[26px] tracking-tight text-ink">
                  More Across Public Says
                </h2>
              </div>
              <span className="text-xs font-medium text-caption">Curated mix</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {mixedPosts.map((art) => (
                <div
                  key={art._id}
                  className="bg-white/95 border border-border/90 rounded-2xl overflow-hidden shadow-[0_8px_24px_-16px_rgba(0,26,77,0.10)] hover:border-brand/45 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(255,47,117,0.22),0_8px_18px_-10px_rgba(0,26,77,0.10)] transition-all duration-200 flex flex-col group"
                >
                  <Link
                    to={`/article/${art.slug}`}
                    className="relative bg-surface aspect-[16/10] w-full overflow-hidden block"
                  >
                    {art.featuredImage ? (
                      <LazyImage
                        src={art.featuredImage}
                        alt={getCardDisplayTitle(art)}
                        style={{ objectPosition: getFeaturedImageProps(art).objectPosition }}
                        className={`w-full h-full ${getFeaturedImageProps(art).fitClass} transition-transform duration-500 ease-out group-hover:scale-105`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-wash/70 to-surface text-brand-light">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                    )}
                    {art.categoryId?.name && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-sm border border-white/60 text-[10px] font-semibold text-ink shadow-sm">
                        {art.categoryId.name}
                      </span>
                    )}
                  </Link>
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <Link to={`/article/${art.slug}`} className="block">
                      <h3 className="font-display font-semibold text-sm text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                        {getCardDisplayTitle(art)}
                      </h3>
                    </Link>
                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-medium text-caption">
                      <span>
                        {new Date(art.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShareTarget(art)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-brand-wash text-caption hover:text-brand font-semibold transition-colors"
                        aria-label={`Share ${getCardDisplayTitle(art)}`}
                      >
                        <Share2 className="w-3 h-3" /> Share
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─── UPCOMING & ONGOING EVENTS (Max 8 events) ─── */}
        {events.length > 0 && (
          <section
            id="events-section"
            className="space-y-4"
            style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 320px' }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-accent to-brand shrink-0" />
                <h2 className="font-display font-bold text-xl text-ink">
                  Upcoming &amp; Ongoing Events
                </h2>
              </div>
              <Link
                to="/events"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/85 border border-border hover:border-brand text-xs font-semibold text-brand transition-colors"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {events.slice(0, 8).map((ev) => {
                const isOngoing = new Date(ev.eventDate) <= new Date();
                const pollCount = ev.polls?.length || 0;
                return (
                  <Link
                    key={ev._id}
                    to={`/event/${ev.slug}`}
                    className="bg-white/95 border border-border/90 rounded-2xl p-4 flex items-start gap-3.5 shadow-[0_8px_24px_-16px_rgba(0,26,77,0.10)] hover:border-brand/50 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(255,47,117,0.20),0_8px_18px_-10px_rgba(0,26,77,0.10)] transition-all duration-200 group"
                  >
                    <div className="shrink-0 w-12 text-center rounded-xl overflow-hidden bg-white border border-brand-border/80 shadow-sm group-hover:border-brand/50 transition-colors">
                      <p className="bg-[#001A4D] text-[9px] font-bold uppercase tracking-wider text-white py-0.5">
                        {new Date(ev.eventDate).toLocaleDateString(undefined, { month: 'short' })}
                      </p>
                      <p className="text-lg font-display font-bold text-ink leading-none py-1.5">
                        {new Date(ev.eventDate).getDate()}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1">
                      {isOngoing && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-wash border border-brand-border/70 text-brand-dark text-[10px] font-semibold mb-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand" />
                          Ongoing
                        </span>
                      )}
                      <h3 className="font-display font-semibold text-sm text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                        {ev.customTitle || ev.name}
                      </h3>
                      {pollCount > 0 && (
                        <p className="text-[11px] text-brand-dark font-semibold mt-1.5">
                          {pollCount} poll{pollCount === 1 ? '' : 's'}
                        </p>
                      )}
                      {ev.hasTime !== false && (
                        <p className="text-[11px] text-caption mt-0.5 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(ev.eventDate).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Hero Poll Insights Modal */}
      {insightsSlide?.pollId && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
            <div className="bg-surface border border-border rounded-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
              <div className="sticky top-0 z-10 bg-white border-b border-border px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                    Poll Insights
                  </p>
                  <h3 className="font-display font-bold text-base sm:text-lg text-ink truncate">
                    {insightsSlide.pollId.question || insightsSlide.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/article/${insightsSlide.slug}`}
                    onClick={() => setInsightsSlide(null)}
                    className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors"
                  >
                    Full Article &amp; Comments <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setInsightsSlide(null)}
                    className="p-2 rounded-md text-muted hover:text-ink hover:bg-surface transition-colors"
                    aria-label="Close insights"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-4 sm:p-6">
                <PollAnalyticsSection
                  pollId={insightsSlide.pollId._id}
                  refreshKey={insightsSlide.pollId.totalVotes ?? 0}
                />
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
      {/* Card Share Modal */}
      <ShareEmbedModal
        open={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        poll={shareTarget?.pollId || null}
        articleUrl={
          shareTarget ? `${window.location.origin}/article/${shareTarget.slug}` : window.location.href
        }
        articleTitle={shareTarget ? getCardDisplayTitle(shareTarget) : ''}
        bannerImage={shareTarget?.shareImage || shareTarget?.featuredImage || shareTarget?.heroImage || ''}
        availableImages={
          shareTarget
            ? [
                shareTarget.shareImage
                  ? { label: 'Share Image', url: shareTarget.shareImage }
                  : null,
                shareTarget.featuredImage
                  ? { label: 'Featured Image', url: shareTarget.featuredImage }
                  : shareTarget.heroImage
                    ? { label: 'Featured Image', url: shareTarget.heroImage }
                    : null,
                ...(shareTarget.galleryImages || []).map((url, idx) => ({
                  label: `Gallery ${idx + 1}`,
                  url,
                })),
              ].filter(Boolean)
            : []
        }
      />
    </PublicLayout>
  );
}
