import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Clock,
  Image as ImageIcon,
  ArrowRight,
  Check,
  CheckCircle2,
  TrendingUp,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import SponsoredSpotlight from '../components/SponsoredSpotlight';
import PollAnalyticsSection from '../components/PollAnalyticsSection';
import { HomeHeroCardVectors, HomeHeroOuterVectors } from '../components/HeroVectors';
import ModalPortal from '../components/ModalPortal';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import { getCardDisplayTitle } from '../utils/articleDisplay';
import { getPollOptionColor } from '../utils/pollColors';

const FEED_LIMIT = 5;

export default function PublicHomePage() {
  const { user, openAuthModal } = useAuth();
  const { addToast } = useToast();
  const [mainBanner, setMainBanner] = useState([]);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [isHoveringHero, setIsHoveringHero] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState({}); // pollId -> optionId
  const [votingPollId, setVotingPollId] = useState(null);
  const [votedPollMap, setVotedPollMap] = useState({}); // pollId -> optionId
  const [insightsSlide, setInsightsSlide] = useState(null);
  const [sideBanner, setSideBanner] = useState([]);
  const [events, setEvents] = useState([]);

  const [newPosts, setNewPosts] = useState([]);
  const [popularPosts, setPopularPosts] = useState([]);
  const [categoryBlocks, setCategoryBlocks] = useState([]);
  const [loadingBanners, setLoadingBanners] = useState(true);

  useEffect(() => {
    Promise.all([
      api.siteConfig.getHomepage().catch(() => null),
      api.articles.list({ status: 'Published', sort: 'popular', page: 1, limit: 12 }),
      api.articles.list({ status: 'Published', page: 1, limit: 12 }),
      api.events.list({ upcoming: 'true', sort: 'upcoming', page: 1, limit: 8 }),
      api.categories.list({ activeOnly: 'true' }),
    ])
      .then(async ([siteCfg, popRes, latRes, evRes, catsRes]) => {
        const heroLimit = siteCfg?.heroCount || 5;
        const configuredHero = siteCfg?.heroArticles || [];
        const configuredRhs = siteCfg?.rhsArticles || [];

        const fillSlots = (selected, fallbackList, limit, excludeSet = new Set()) => {
          const result = new Array(limit).fill(null);
          const seen = new Set(excludeSet);
          for (let i = 0; i < Math.min(selected.length, limit); i++) {
            const item = selected[i];
            if (item && item._id && !seen.has(item._id)) {
              result[i] = item;
              seen.add(item._id);
            }
          }
          let fbIdx = 0;
          for (let i = 0; i < limit; i++) {
            if (!result[i]) {
              while (fbIdx < fallbackList.length && seen.has(fallbackList[fbIdx]._id)) {
                fbIdx++;
              }
              if (fbIdx < fallbackList.length) {
                result[i] = fallbackList[fbIdx];
                seen.add(fallbackList[fbIdx]._id);
                fbIdx++;
              }
            }
          }
          return result.filter(Boolean);
        };

        const backfillUnique = (primary, pool, limit) => {
          const out = [...(primary || [])];
          const seen = new Set(out.map((a) => a._id));
          for (const item of pool || []) {
            if (out.length >= limit) break;
            if (item && item._id && !seen.has(item._id)) {
              seen.add(item._id);
              out.push(item);
            }
          }
          return out.slice(0, limit);
        };

        const topPop = fillSlots(configuredHero, popRes.items || [], heroLimit);
        const heroIdSet = new Set(topPop.map((a) => a._id));
        const rhsFallback = [...(latRes.items || []), ...(popRes.items || [])];
        const initialRhs = fillSlots(configuredRhs, rhsFallback, 3, heroIdSet);
        // If total articles are scarce, backfill RHS up to 3 from available articles so it never looks empty
        const topLat = backfillUnique(initialRhs, rhsFallback, 3);

        setMainBanner(topPop);
        setSideBanner(topLat);
        setEvents(evRes.items || []);

        const bannerIds = [...new Set([...topPop, ...topLat].map((a) => a._id))];

        // Fetch Popular Posts first (excluding banners), then backfill up to FEED_LIMIT if needed
        const popularFeedRes = await api.articles.list({
          status: 'Published',
          sort: 'popular',
          page: 1,
          limit: FEED_LIMIT,
          excludeIds: bannerIds.join(','),
        });
        const popItems = backfillUnique(
          popularFeedRes.items || [],
          [...(popRes.items || []), ...(latRes.items || [])],
          FEED_LIMIT
        );
        setPopularPosts(popItems);

        // Fetch New Posts excluding banners & Popular Posts, backfilling automatically if needed
        const newExcludeIds = [...new Set([...bannerIds, ...popItems.map((p) => p._id)])];
        const newFeedRes = await api.articles.list({
          status: 'Published',
          page: 1,
          limit: FEED_LIMIT,
          excludeIds: newExcludeIds.join(','),
        });
        const newItems = backfillUnique(
          newFeedRes.items || [],
          [...(latRes.items || []), ...(popRes.items || [])],
          FEED_LIMIT
        );
        setNewPosts(newItems);

        // Build per-category blocks using admin categoryHighlights when configured
        const highlightMap = new Map(
          (siteCfg?.categoryHighlights || []).map((ch) => [String(ch.categoryId), ch.articles || []])
        );
        const activeCats = Array.isArray(catsRes) ? catsRes : catsRes.items || [];
        const blocks = await Promise.all(
          activeCats.slice(0, 5).map(async (cat) => {
            const customList = highlightMap.get(String(cat._id)) || [];
            const filledCount = customList.filter(Boolean).length;
            if (filledCount >= 4) {
              return {
                category: cat,
                lead: customList[0] || null,
                others: customList.slice(1, 4),
              };
            }
            if (filledCount > 0) {
              const catFillRes = await api.articles.list({
                status: 'Published',
                categoryId: cat._id,
                page: 1,
                limit: 6,
                excludeIds: customList.filter(Boolean).map((a) => a._id).join(','),
              });
              const merged = fillSlots(customList, catFillRes.items || [], 4);
              return {
                category: cat,
                lead: merged[0] || null,
                others: merged.slice(1, 4),
              };
            }
            const popCat = await api.articles.list({
              status: 'Published',
              categoryId: cat._id,
              sort: 'popular',
              page: 1,
              limit: 1,
            });
            const lead = (popCat.items || [])[0] || null;
            const newCat = await api.articles.list({
              status: 'Published',
              categoryId: cat._id,
              page: 1,
              limit: 3,
              excludeIds: lead ? lead._id : '',
            });
            return {
              category: cat,
              lead,
              others: newCat.items || [],
            };
          })
        );
        setCategoryBlocks(blocks.filter((b) => b.lead || b.others.length > 0));
      })
      .catch(() => { })
      .finally(() => setLoadingBanners(false));
  }, [user?._id]);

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
  const isClosedHero = Boolean(
    activePoll &&
    (activePoll.status !== 'Active' ||
      (activePoll.votingSettings?.closesAt &&
        new Date() > new Date(activePoll.votingSettings.closesAt)))
  );
  const pollAllowsInsights = Boolean(
    activePoll && !activePoll.chartsHidden && activePoll.resultsVisible !== false
  );
  const insightsUnlockedHero = Boolean(pollAllowsInsights && (hasVotedHero || isClosedHero));

  // Auto-advance main banner every 7s; pauses when user selects an option or hovers over the card
  useEffect(() => {
    if (mainBanner.length <= 1 || isBannerPaused) return;
    const t = setInterval(() => {
      setBannerIdx((i) => (i + 1) % mainBanner.length);
    }, 7000);
    return () => clearInterval(t);
  }, [mainBanner.length, isBannerPaused]);

  const submitBannerVote = async (pollId, optionId) => {
    setVotingPollId(pollId);
    try {
      const updated = await api.polls.vote(pollId, { optionId });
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
      <div className="space-y-9">
        <SponsoredSpotlight placement="Homepage" />

        {/* ─── HERO ROW: Expanded Main Banner (LHS) + Editorial Side Banner · 3 latest (RHS) ─── */}
        <section className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_336px] gap-4 items-stretch">
          <HomeHeroOuterVectors />
          {/* Left: Main banner */}
          <div className="flex flex-col relative z-10 min-w-0">
            {/* Soft ambient glow behind hero card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-[24px] bg-gradient-to-r from-[#FF2F75]/15 via-[#FD4040]/10 to-[#FF5A00]/15 blur-xl opacity-80"
            />
            <div
              onMouseEnter={() => setIsHoveringHero(true)}
              onMouseLeave={() => setIsHoveringHero(false)}
              className="relative z-10 overflow-hidden flex-1 md:flex-none bg-gradient-to-br from-[#FFF0F5]/95 via-white/95 to-[#FFF5F5]/95 backdrop-blur-md border border-[#FFC2D8]/85 rounded-2xl p-3.5 sm:p-5 shadow-[0_20px_48px_-22px_rgba(0,26,77,0.16),0_8px_20px_-12px_rgba(255,47,117,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] flex flex-col justify-between md:h-[500px] lg:h-[520px] xl:h-[540px]"
            >
              {/* Voice wave & silk ribbon SVG vector shapes */}
              <HomeHeroCardVectors />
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
                      <div className="h-3.5 w-28 rounded-full bg-[#E4E8F2]/80" />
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
                      {activeSlide.featuredImage ? (
                        <img
                          src={activeSlide.featuredImage}
                          alt={activeSlide.pollId?.question || activeSlide.title}
                          decoding="async"
                          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover/hero-img:scale-[1.03]"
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
                    </Link>

                    {/* Clean meta & slide dots underneath image */}
                    <div className="flex items-center justify-between gap-2 px-1 shrink-0">
                      <span className="text-xs font-medium text-caption">
                        {new Date(activeSlide.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                        {activeSlide.pollId?.chartsVisible && activeSlide.pollId?.totalVotes != null
                          ? ` · ${activeSlide.pollId.totalVotes} votes`
                          : activeSlide.views > 0
                            ? ` · ${activeSlide.views} views`
                            : ''}
                      </span>

                      {mainBanner.length > 1 && (
                        <div className="flex items-center gap-1.5">
                          {mainBanner.map((slide, idx) => (
                            <button
                              key={slide._id || idx}
                              type="button"
                              onClick={() => setBannerIdx(idx)}
                              aria-label={`Go to slide ${idx + 1}`}
                              className={`h-1.5 rounded-full transition-all duration-300 ${idx === bannerIdx
                                ? 'w-5 bg-brand'
                                : 'w-1.5 bg-border hover:bg-brand-light'
                                }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Headline, Interactive Poll & Pinned Actions */}
                  <div className="relative z-10 flex flex-col justify-between gap-3 py-0.5 min-h-[330px] md:min-h-0">
                    <div className="flex items-center justify-between gap-1.5 min-h-[26px] shrink-0">
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] xl:text-[11px] font-semibold uppercase tracking-[0.07em] text-brand whitespace-nowrap">
                        {activeSlide.pollId?.options?.length > 0 ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-brand ring-4 ring-brand/15 shrink-0" />
                            Live Community Poll
                          </>
                        ) : (
                          <>
                            <span className="w-2 h-2 rounded-full bg-accent ring-4 ring-accent/15 shrink-0" />
                            Featured Story
                          </>
                        )}
                      </span>

                      {insightsUnlockedHero ? (
                        <button
                          type="button"
                          onClick={() => setInsightsSlide(activeSlide)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-brand-dark border border-brand-border hover:bg-brand hover:border-brand hover:text-white text-[10.5px] xl:text-[11px] font-semibold transition-colors shrink-0"
                        >
                          <TrendingUp className="w-3 h-3" />
                          Insights
                        </button>
                      ) : (
                        pollAllowsInsights && (
                          <span className="inline-flex items-center gap-1 px-2 xl:px-2.5 py-1 rounded-full bg-white/80 border border-brand-border/80 text-caption text-[10.5px] xl:text-[11px] font-medium shrink-0 whitespace-nowrap">
                            <TrendingUp className="w-3 h-3 text-brand" />
                            Insights after vote
                          </span>
                        )
                      )}
                    </div>

                    <div
                      key={activeSlide._id}
                      className="flex-1 flex flex-col min-h-0 overflow-y-auto animate-slide-fade [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      <div className="my-auto space-y-4 py-1">

                      <Link
                        to={`/article/${activeSlide.slug}`}
                        title={activeSlide.pollId?.question || activeSlide.title}
                        className="block group"
                      >
                        <h1 className="font-display font-bold text-lg sm:text-[21px] xl:text-[23px] text-ink group-hover:text-brand transition-colors leading-[1.24] tracking-[-0.01em] line-clamp-3">
                          {activeSlide.pollId?.question || activeSlide.title}
                        </h1>
                      </Link>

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

                      {/* Interactive Radio Voting or Results */}
                      {activeSlide.pollId?.options?.length > 0 &&
                        (() => {
                          const votedOptionId =
                            votedPollMap[activeSlide.pollId._id] ||
                            activeSlide.pollId.userVoteOptionId;
                          if (votedOptionId) {
                            const showPct = activeSlide.pollId.chartsVisible;
                            return (
                              <div className="space-y-2.5 pt-0.5">
                                {activeSlide.pollId.options.slice(0, 4).map((opt, idx) => {
                                  const color = getPollOptionColor(idx);
                                  const pct = opt.percentage ?? 0;
                                  const isUserChoice =
                                    String(opt._id) === String(votedOptionId);
                                  const isCorrect =
                                    activeSlide.pollId.isAnswerRevealed &&
                                    String(opt._id) ===
                                    String(activeSlide.pollId.correctAnswerConfig?.correctOptionId);
                                  return (
                                    <div
                                      key={opt._id || idx}
                                      className={`space-y-1.5 rounded-xl px-3.5 py-2.5 border transition-colors ${isCorrect
                                        ? 'bg-white/95 border-brand shadow-sm'
                                        : isUserChoice
                                          ? 'bg-white/90 border-brand-border shadow-sm'
                                          : 'bg-white/60 border-white/80'
                                        }`}
                                    >
                                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink">
                                        <span className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                          <span
                                            className="w-2 h-2 rounded-full shrink-0"
                                            style={{ backgroundColor: color }}
                                          />
                                          {isUserChoice && (
                                            <Check className="w-3.5 h-3.5 text-brand shrink-0" />
                                          )}
                                          <span
                                            className={`truncate ${isUserChoice || isCorrect
                                              ? 'font-semibold text-brand-dark'
                                              : ''
                                              }`}
                                          >
                                            {opt.text}
                                          </span>
                                          {isUserChoice && (
                                            <span className="px-1.5 py-0.5 rounded-full bg-brand-wash border border-brand-border text-brand-dark text-[10px] font-semibold shrink-0">
                                              Your vote
                                            </span>
                                          )}
                                          {isCorrect && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-brand text-white text-[10px] font-semibold shrink-0">
                                              <CheckCircle2 className="w-3 h-3" />
                                              Correct
                                            </span>
                                          )}
                                        </span>
                                        {showPct && (
                                          <span className="text-caption font-semibold tabular-nums shrink-0">
                                            {pct}%
                                          </span>
                                        )}
                                      </div>
                                      {showPct && (
                                        <div className="w-full h-1.5 rounded-full bg-brand-wash overflow-hidden">
                                          <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{
                                              width: `${Math.max(pct, 4)}%`,
                                              backgroundColor: color,
                                            }}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                                {showPct && activeSlide.pollId.totalVotes != null && (
                                  <p className="text-xs text-caption font-medium pt-0.5">
                                    {activeSlide.pollId.totalVotes} total votes
                                  </p>
                                )}
                              </div>
                            );
                          }
                          return (
                            <form
                              onSubmit={(e) => handleBannerVoteSubmit(e, activeSlide.pollId._id)}
                              className="space-y-3.5 pt-0.5"
                            >
                              <div className="space-y-2">
                                {activeSlide.pollId.options.slice(0, 4).map((opt) => {
                                  const isChecked =
                                    selectedOptions[activeSlide.pollId._id] === String(opt._id);
                                  return (
                                    <label
                                      key={opt._id}
                                      className={`group/opt flex items-center gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer text-[13.5px] font-medium transition-all ${isChecked
                                        ? 'bg-[#FFF0F5] border-brand text-brand-dark shadow-[0_6px_16px_-8px_rgba(255,47,117,0.28)] ring-2 ring-brand/15'
                                        : 'bg-white/90 border-brand-border/70 text-ink hover:bg-white hover:border-brand/55 hover:-translate-y-px hover:shadow-[0_6px_16px_-10px_rgba(0,26,77,0.14)]'
                                        }`}
                                    >
                                      <input
                                        type="radio"
                                        name={`hero-poll-${activeSlide.pollId._id}`}
                                        value={opt._id}
                                        checked={isChecked}
                                        onChange={() =>
                                          setSelectedOptions((prev) => ({
                                            ...prev,
                                            [activeSlide.pollId._id]: String(opt._id),
                                          }))
                                        }
                                        className="sr-only"
                                      />
                                      <span
                                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${isChecked
                                          ? 'border-brand bg-brand'
                                          : 'border-caption/40 bg-white group-hover/opt:border-brand'
                                          }`}
                                      >
                                        {isChecked && (
                                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                        )}
                                      </span>
                                      <span className="truncate">{opt.text}</span>
                                    </label>
                                  );
                                })}
                              </div>

                              <div>
                                <button
                                  type="submit"
                                  disabled={
                                    votingPollId === activeSlide.pollId._id ||
                                    !selectedOptions[activeSlide.pollId._id]
                                  }
                                  className="px-5 py-2.5 rounded-full bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-sm font-semibold shadow-[0_6px_18px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 hover:-translate-y-px active:translate-y-0 transition-all disabled:opacity-45 disabled:shadow-none disabled:translate-y-0"
                                >
                                  {votingPollId === activeSlide.pollId._id
                                    ? 'Submitting…'
                                    : 'Submit Vote'}
                                </button>
                              </div>
                            </form>
                          );
                        })()}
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
            <div className="flex items-center justify-between px-1 mb-2.5 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink">
                <span className="w-1.5 h-1.5 rounded-full bg-brand" />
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
                        <Link
                          key={leadStory._id}
                          to={`/article/${leadStory.slug}`}
                          className="bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl overflow-hidden shadow-[0_10px_28px_-16px_rgba(0,26,77,0.12)] hover:border-brand/45 hover:-translate-y-px hover:shadow-[0_14px_30px_-14px_rgba(255,47,117,0.22)] transition-all duration-200 group flex flex-col shrink-0"
                        >
                          <div className="relative w-full h-[180px] sm:h-[200px] lg:h-[154px] xl:h-[168px] bg-surface overflow-hidden shrink-0">
                            {leadStory.featuredImage ? (
                              <img
                                src={leadStory.featuredImage}
                                alt={getCardDisplayTitle(leadStory)}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-wash via-surface to-brand-border/40 text-brand-light">
                                <ImageIcon className="w-6 h-6" />
                              </div>
                            )}
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-md border border-white/60 shadow-sm text-[10.5px] font-semibold text-ink">
                              {leadStory.categoryId?.name || 'Latest'}
                            </span>
                            {leadStory.pollId && (
                              <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-md border border-white/60 shadow-sm text-[10.5px] font-semibold text-brand-dark">
                                <BarChart3 className="w-3 h-3 text-brand" />
                                Poll
                              </span>
                            )}
                          </div>
                          <div className="p-3 space-y-1.5">
                            <p className="font-display text-[14.5px] font-bold text-ink group-hover:text-brand line-clamp-2 leading-snug transition-colors">
                              {getCardDisplayTitle(leadStory)}
                            </p>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-caption">
                              <span>
                                {new Date(leadStory.createdAt).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                                {leadStory.pollId?.chartsVisible && leadStory.pollId?.totalVotes != null
                                  ? ` · ${leadStory.pollId.totalVotes} votes`
                                  : leadStory.views > 0
                                    ? ` · ${leadStory.views} views`
                                    : ''}
                              </span>
                              <span className="inline-flex items-center gap-0.5 font-semibold text-brand group-hover:translate-x-0.5 transition-transform">
                                {leadStory.pollId ? 'Vote' : 'Read'}
                                <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      )}

                      {restStories.length > 0 && (
                        <div
                          className={`flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 ${
                            restStories.length === 2 ? 'lg:grid-rows-2' : ''
                          }`}
                        >
                          {restStories.map((art) => (
                            <Link
                              key={art._id}
                              to={`/article/${art.slug}`}
                              className="flex items-stretch gap-3 p-2.5 rounded-2xl bg-white/95 backdrop-blur-sm border border-border/90 shadow-[0_8px_22px_-16px_rgba(0,26,77,0.10)] hover:bg-gradient-to-r hover:from-white hover:to-brand-wash/55 hover:border-brand/45 hover:-translate-y-px hover:shadow-[0_12px_26px_-14px_rgba(255,47,117,0.2)] transition-all duration-200 group min-w-0"
                            >
                              <div className="w-[104px] sm:w-[110px] min-h-[84px] self-stretch rounded-xl overflow-hidden bg-surface ring-1 ring-ink/5 shrink-0 flex items-center justify-center">
                                {art.featuredImage ? (
                                  <img
                                    src={art.featuredImage}
                                    alt={getCardDisplayTitle(art)}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                                  />
                                ) : (
                                  <ImageIcon className="w-4 h-4 text-brand-light" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[11px] font-semibold text-brand truncate">
                                    {art.categoryId?.name || 'Story'}
                                  </span>
                                  {art.pollId && (
                                    <BarChart3 className="w-3.5 h-3.5 text-brand shrink-0" />
                                  )}
                                </div>
                                <p className="font-display text-[13px] xl:text-[13.5px] font-semibold text-ink group-hover:text-brand line-clamp-2 leading-[1.3] transition-colors">
                                  {getCardDisplayTitle(art)}
                                </p>
                                <div className="flex items-center justify-between gap-2 text-[11px] text-caption">
                                  <span>
                                    {new Date(art.createdAt).toLocaleDateString(undefined, {
                                      month: 'short',
                                      day: 'numeric',
                                    })}
                                    {art.pollId?.chartsVisible && art.pollId?.totalVotes != null
                                      ? ` · ${art.pollId.totalVotes} votes`
                                      : art.views > 0
                                        ? ` · ${art.views} views`
                                        : ''}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-brand opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </section>

        {/* ─── NEW POSTS (Left) & POPULAR POSTS (Right) ─── */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* New Posts */}
          <div className="bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl p-5 sm:p-6 shadow-[0_12px_34px_-18px_rgba(0,26,77,0.12),0_2px_8px_-4px_rgba(0,26,77,0.04)] flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/70">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-brand-wash text-brand flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </span>
                <h2 className="font-display font-bold text-lg text-ink">New Posts</h2>
              </div>
              <span className="text-[11px] font-medium text-caption">Freshly published</span>
            </div>

            {loadingBanners ? (
              <div className="divide-y divide-border/70 animate-pulse">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3.5">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-24 aspect-[16/10] rounded-xl bg-[#E4E8F2]/80 shrink-0" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-3.5 w-11/12 rounded bg-[#E4E8F2]/80" />
                        <div className="h-3 w-1/3 rounded bg-[#E4E8F2]/60" />
                      </div>
                    </div>
                    <div className="h-5 w-10 rounded-full bg-[#E4E8F2]/60 shrink-0" />
                  </div>
                ))}
              </div>
            ) : newPosts.length === 0 ? (
              <p className="text-sm text-caption py-4">
                All recent stories are featured in the banner or Popular Posts.
              </p>
            ) : (
              <div className="space-y-1 flex-1">
                {newPosts.map((art) => (
                  <Link
                    key={art._id}
                    to={`/article/${art.slug}`}
                    className="py-2.5 px-2.5 -mx-2.5 rounded-xl flex items-center justify-between gap-3.5 hover:bg-brand-wash/45 transition-colors group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-24 aspect-[16/10] rounded-xl overflow-hidden bg-surface ring-1 ring-ink/5 shrink-0 flex items-center justify-center">
                        {art.featuredImage ? (
                          <img
                            src={art.featuredImage}
                            alt={getCardDisplayTitle(art)}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-brand-light" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink group-hover:text-brand transition-colors line-clamp-2 leading-snug">
                          {getCardDisplayTitle(art)}
                        </p>
                        <p className="text-xs text-caption mt-1">
                          <span className="text-brand font-medium">{art.categoryId?.name}</span> ·{' '}
                          {new Date(art.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>
                    {art.pollId && (
                      <span className="px-2.5 py-0.5 rounded-full bg-brand-wash border border-brand-border/70 text-brand-dark text-[10px] font-semibold shrink-0">
                        Poll
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Popular Posts */}
          <div className="bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl p-5 sm:p-6 shadow-[0_12px_34px_-18px_rgba(0,26,77,0.12),0_2px_8px_-4px_rgba(0,26,77,0.04)] flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/70">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-accent/15 text-accent flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </span>
                <h2 className="font-display font-bold text-lg text-ink">Popular Posts</h2>
              </div>
              <span className="text-[11px] font-medium text-caption">Most read</span>
            </div>

            {loadingBanners ? (
              <div className="divide-y divide-border/70 animate-pulse">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3.5">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-24 aspect-[16/10] rounded-xl bg-[#E4E8F2]/80 shrink-0" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-3.5 w-11/12 rounded bg-[#E4E8F2]/80" />
                        <div className="h-3 w-1/3 rounded bg-[#E4E8F2]/60" />
                      </div>
                    </div>
                    <div className="h-5 w-10 rounded-full bg-[#E4E8F2]/60 shrink-0" />
                  </div>
                ))}
              </div>
            ) : popularPosts.length === 0 ? (
              <p className="text-sm text-caption py-4">
                Top popular stories are featured in the main banner above.
              </p>
            ) : (
              <div className="space-y-1 flex-1">
                {popularPosts.map((art) => (
                  <Link
                    key={art._id}
                    to={`/article/${art.slug}`}
                    className="py-2.5 px-2.5 -mx-2.5 rounded-xl flex items-center justify-between gap-3.5 hover:bg-brand-wash/45 transition-colors group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-24 aspect-[16/10] rounded-xl overflow-hidden bg-surface ring-1 ring-ink/5 shrink-0 flex items-center justify-center">
                        {art.featuredImage ? (
                          <img
                            src={art.featuredImage}
                            alt={getCardDisplayTitle(art)}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-brand-light" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink group-hover:text-brand transition-colors line-clamp-2 leading-snug">
                          {getCardDisplayTitle(art)}
                        </p>
                        <p className="text-xs text-caption mt-1">
                          <span className="text-brand font-medium">{art.categoryId?.name}</span> ·{' '}
                          {art.views || 0} views
                        </p>
                      </div>
                    </div>
                    {art.pollId && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0F5] border border-[#FF2F75]/25 text-[#B8144D] text-[10px] font-semibold shrink-0">
                        Poll
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ─── CATEGORY BLOCKS (4 uniform cards per category) ─── */}
        {loadingBanners ? (
          Array.from({ length: 2 }).map((_, blockIdx) => (
            <section key={blockIdx} className="space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="h-6 w-36 rounded bg-[#E4E8F2]/80" />
                <div className="h-7 w-20 rounded-full bg-[#E4E8F2]/60" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {Array.from({ length: 4 }).map((__, cardIdx) => (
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
            </section>
          ))
        ) : (
          categoryBlocks.map(({ category, lead, others }) => (
            <section key={category._id} className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Link
                  to={`/category/${category.slug}`}
                  className="inline-flex items-center gap-2.5 font-display font-bold text-xl sm:text-2xl text-ink hover:text-brand transition-colors group"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {lead && (
                  <Link
                    to={`/article/${lead.slug}`}
                    className="bg-white/95 border border-border/90 rounded-2xl overflow-hidden shadow-[0_8px_24px_-16px_rgba(0,26,77,0.10)] hover:border-brand/45 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(255,47,117,0.22),0_8px_18px_-10px_rgba(0,26,77,0.10)] transition-all duration-200 flex flex-col group"
                  >
                    <div className="relative bg-surface aspect-[16/10] w-full overflow-hidden">
                      {lead.featuredImage ? (
                        <img
                          src={lead.featuredImage}
                          alt={getCardDisplayTitle(lead)}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-wash/70 to-surface text-brand-light">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm border border-white/60 text-[10px] font-semibold text-brand-dark shadow-sm">
                        Popular
                      </span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <h3 className="font-display font-semibold text-sm text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                        {getCardDisplayTitle(lead)}
                      </h3>
                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-medium text-caption">
                        <span>
                          {lead.pollId?.chartsVisible
                            ? `${lead.pollId.totalVotes ?? 0} votes`
                            : `${lead.views || 0} views`}
                        </span>
                        {lead.pollId && (
                          <span className="inline-flex items-center gap-1 text-brand font-semibold">
                            <BarChart3 className="w-3 h-3" /> Poll
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                )}

                {others.map((art) => (
                  <Link
                    key={art._id}
                    to={`/article/${art.slug}`}
                    className="bg-white/95 border border-border/90 rounded-2xl overflow-hidden shadow-[0_8px_24px_-16px_rgba(0,26,77,0.10)] hover:border-brand/45 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(255,47,117,0.22),0_8px_18px_-10px_rgba(0,26,77,0.10)] transition-all duration-200 flex flex-col group"
                  >
                    <div className="relative bg-surface aspect-[16/10] w-full overflow-hidden">
                      {art.featuredImage ? (
                        <img
                          src={art.featuredImage}
                          alt={getCardDisplayTitle(art)}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-wash/70 to-surface text-brand-light">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <h3 className="font-display font-semibold text-sm text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                        {getCardDisplayTitle(art)}
                      </h3>
                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-medium text-caption">
                        <span>
                          New ·{' '}
                          {art.pollId?.chartsVisible
                            ? `${art.pollId.totalVotes ?? 0} votes`
                            : `${art.views || 0} views`}
                        </span>
                        {art.pollId && (
                          <span className="inline-flex items-center gap-1 text-brand font-semibold">
                            <BarChart3 className="w-3 h-3" /> Poll
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}

        {/* ─── UPCOMING & ONGOING EVENTS (Max 8 events) ─── */}
        {events.length > 0 && (
          <section id="events-section" className="space-y-4">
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
    </PublicLayout>
  );
}
