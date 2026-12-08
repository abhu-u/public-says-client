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
      api.events.list({ hasPolls: 'true', upcoming: 'true', sort: 'upcoming', page: 1, limit: 8 }),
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
        const initialRhs = fillSlots(configuredRhs, rhsFallback, 4, heroIdSet);
        // If total articles are scarce, backfill RHS up to 4 from available articles so it never looks empty
        const topLat = backfillUnique(initialRhs, rhsFallback, 4);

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
      <div className="space-y-8">
        <SponsoredSpotlight placement="Homepage" />

        {/* ─── HERO ROW: Main Banner (LHS) + Side Banner · 4 latest (RHS) ─── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Main banner */}
          <div className="lg:col-span-8 flex flex-col">
            <div
              onMouseEnter={() => setIsHoveringHero(true)}
              onMouseLeave={() => setIsHoveringHero(false)}
              className="flex-1 relative overflow-hidden bg-white border border-brand-border/80 rounded-2xl shadow-md flex flex-col justify-between min-h-[260px]"
            >
              {/* Top Brand Gradient Strip + Ambient Pattern & Glow */}
              <div className="relative z-20 h-1.5 w-full bg-brand-gradient shrink-0" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,47,117,0.12),transparent_50%),radial-gradient(circle_at_bottom_right,rgba(255,90,0,0.10),transparent_45%)]" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-brand-pattern-dots-warm opacity-45" />
              {loadingBanners ? (
                <div className="p-6 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center h-full animate-pulse">
                  <div className="md:col-span-5 rounded-2xl bg-slate-200/80 h-60 sm:h-72" />
                  <div className="md:col-span-7 space-y-4 py-1">
                    <div className="h-6 w-28 rounded-full bg-slate-200/80" />
                    <div className="space-y-2">
                      <div className="h-6 w-full rounded bg-slate-200/80" />
                      <div className="h-6 w-3/4 rounded bg-slate-200/80" />
                    </div>
                    <div className="space-y-2 pt-1">
                      <div className="h-10 w-full rounded-full bg-slate-200/70" />
                      <div className="h-10 w-full rounded-full bg-slate-200/70" />
                      <div className="h-10 w-full rounded-full bg-slate-200/70" />
                    </div>
                    <div className="flex gap-3 pt-1">
                      <div className="h-10 w-32 rounded-full bg-slate-200/80" />
                      <div className="h-10 w-32 rounded-full bg-slate-200/70" />
                    </div>
                  </div>
                </div>
              ) : !activeSlide ? (
                <div className="p-10 text-sm text-caption">No published articles yet.</div>
              ) : (
                <div
                  key={activeSlide._id}
                  className="relative flex-1 flex flex-col md:flex-row items-stretch animate-slide-fade"
                >
                  {/* Full-bleed Left Image fading into Right Content */}
                  <Link
                    to={`/article/${activeSlide.slug}`}
                    className="relative block w-full h-44 md:h-auto md:w-[54%] md:absolute md:inset-y-0 md:left-0 overflow-hidden bg-surface shrink-0"
                  >
                    {activeSlide.featuredImage ? (
                      <img
                        src={activeSlide.featuredImage}
                        alt={activeSlide.pollId?.question || activeSlide.title}
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-brand-light">
                        <ImageIcon className="w-10 h-10" />
                      </div>
                    )}
                    {/* Smooth fade into white card on desktop */}
                    <div className="hidden md:block absolute inset-y-0 right-0 w-32 bg-gradient-to-r from-transparent via-white/85 to-white" />
                    <div className="md:hidden absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white to-transparent" />
                  </Link>

                  {/* Carousel dots bottom-left */}
                  {mainBanner.length > 1 && (
                    <div className="hidden md:flex items-center gap-1.5 absolute bottom-4 left-5 z-20 px-2.5 py-1.5 rounded-full bg-ink/40 backdrop-blur-sm">
                      {mainBanner.map((s, idx) => (
                        <button
                          key={s._id}
                          type="button"
                          onClick={() => setBannerIdx(idx)}
                          aria-label={`Slide ${idx + 1}`}
                          className={`h-2 rounded-full transition-all ${idx === bannerIdx ? 'w-5 bg-accent' : 'w-2 bg-white/75 hover:bg-white'
                            }`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="relative z-10 w-full md:ml-[44%] md:w-[56%] p-4 sm:p-5 flex flex-col justify-between gap-2.5">
                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-gradient text-white text-[11px] font-semibold shadow-sm">
                        Top in {activeSlide.categoryId?.name || 'Featured'}
                      </span>

                      <Link to={`/article/${activeSlide.slug}`} className="block group">
                        <h1 className="font-display font-bold text-lg sm:text-xl text-ink group-hover:text-brand transition-colors leading-snug">
                          {activeSlide.pollId?.question || activeSlide.title}
                        </h1>
                      </Link>

                      {/* Interactive Radio Voting or Results */}
                      {activeSlide.pollId?.options?.length > 0 &&
                        (() => {
                          const votedOptionId =
                            votedPollMap[activeSlide.pollId._id] ||
                            activeSlide.pollId.userVoteOptionId;
                          if (votedOptionId) {
                            const showPct = activeSlide.pollId.chartsVisible;
                            return (
                              <div className="space-y-1.5 pt-0.5">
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
                                      className={`space-y-1 rounded-xl px-2.5 py-1.5 border transition-colors ${isCorrect
                                          ? 'bg-brand-wash/75 border-brand'
                                          : isUserChoice
                                            ? 'bg-brand-wash/60 border-brand-border'
                                            : 'bg-surface/50 border-transparent'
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
                                          <span className="text-caption font-semibold shrink-0">
                                            {pct}%
                                          </span>
                                        )}
                                      </div>
                                      {showPct && (
                                        <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                                          <div
                                            className="h-full rounded-full transition-all"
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
                              className="space-y-2 pt-0.5"
                            >
                              <div className="space-y-1.5">
                                {activeSlide.pollId.options.slice(0, 4).map((opt) => {
                                  const isChecked =
                                    selectedOptions[activeSlide.pollId._id] === String(opt._id);
                                  return (
                                    <label
                                      key={opt._id}
                                      className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border cursor-pointer text-xs sm:text-sm font-medium transition-all shadow-sm ${isChecked
                                          ? 'bg-brand-wash border-brand text-brand-dark'
                                          : 'bg-white/95 border-border text-ink hover:border-brand-border'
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
                                        className="accent-brand w-4 h-4 shrink-0"
                                      />
                                      <span className="truncate">{opt.text}</span>
                                    </label>
                                  );
                                })}
                              </div>

                              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                                <button
                                  type="submit"
                                  disabled={
                                    votingPollId === activeSlide.pollId._id ||
                                    !selectedOptions[activeSlide.pollId._id]
                                  }
                                  className="px-5 py-1.5 rounded-full bg-brand-gradient text-white hover:opacity-95 text-xs sm:text-sm font-semibold transition-opacity shadow-sm disabled:opacity-50"
                                >
                                  {votingPollId === activeSlide.pollId._id
                                    ? 'Submitting…'
                                    : 'Submit Vote'}
                                </button>

                                <Link
                                  to={`/article/${activeSlide.slug}`}
                                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-brand-border text-ink text-xs sm:text-sm font-semibold hover:bg-brand-wash hover:border-brand transition-colors shadow-sm"
                                >
                                  View Details <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            </form>
                          );
                        })()}
                    </div>

                    {/* Bottom Actions (Insights if allowed + View Details) + Slide Arrows */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {insightsUnlockedHero ? (
                          <button
                            type="button"
                            onClick={() => setInsightsSlide(activeSlide)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors"
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            Insights
                          </button>
                        ) : (
                          pollAllowsInsights && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-wash/60 text-brand-dark text-[11px] font-medium">
                              <TrendingUp className="w-3 h-3" />
                              Insights after vote
                            </span>
                          )
                        )}
                        <Link
                          to={`/article/${activeSlide.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                        >
                          View Details <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>

                      {mainBanner.length > 1 && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setBannerIdx((i) => (i - 1 + mainBanner.length) % mainBanner.length)
                            }
                            className="w-8 h-8 rounded-full bg-surface text-ink hover:bg-brand hover:text-white flex items-center justify-center transition-colors"
                            aria-label="Previous story"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setBannerIdx((i) => (i + 1) % mainBanner.length)}
                            className="w-8 h-8 rounded-full bg-surface text-ink hover:bg-brand hover:text-white flex items-center justify-center transition-colors"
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

          {/* Right: Side banner · 4 latest */}
          <div className="lg:col-span-4 flex flex-col">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-4 gap-3">
              {loadingBanners ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-md bg-surface border border-border animate-pulse"
                  >
                    <div className="w-16 h-14 rounded-sm bg-slate-200/80 shrink-0" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-3.5 w-full rounded bg-slate-200/80" />
                      <div className="h-3.5 w-4/5 rounded bg-slate-200/80" />
                      <div className="h-2.5 w-24 rounded bg-slate-200/70" />
                    </div>
                  </div>
                ))
              ) : sideBanner.length === 0 ? (
                <div className="p-4 rounded-md bg-brand-wash border border-brand-border text-xs text-brand-dark">
                  No recent stories yet.
                </div>
              ) : (
                sideBanner.slice(0, 4).map((art, idx) => (
                  <Link
                    key={art._id}
                    to={`/article/${art.slug}`}
                    className="relative overflow-hidden flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-br from-white via-white to-[#FFF2EB]/70 border border-border/80 shadow-sm hover:shadow-md hover:border-brand/60 transition-all group min-w-0"
                  >
                    <span
                      className={`absolute left-0 inset-y-2.5 w-1 rounded-r-full ${idx % 3 === 0 ? 'bg-[#FF5A00]' : idx % 3 === 1 ? 'bg-[#FD4040]' : 'bg-[#FF2F75]'
                        }`}
                    />
                    <div className="w-20 h-14 ml-1 rounded-xl overflow-hidden bg-surface border border-border/60 shrink-0 flex items-center justify-center">
                      {art.featuredImage ? (
                        <img
                          src={art.featuredImage}
                          alt={getCardDisplayTitle(art)}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-brand-light" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-ink group-hover:text-brand line-clamp-2 leading-snug">
                          {getCardDisplayTitle(art)}
                        </p>
                        {art.pollId && (
                          <span className="w-6 h-6 rounded-lg bg-brand-gradient text-white flex items-center justify-center shrink-0 shadow-sm">
                            <BarChart3 className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-caption truncate">
                        {art.categoryId?.name || 'Story'} ·{' '}
                        {new Date(art.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </section>

        {/* ─── NEW POSTS (Left) & POPULAR POSTS (Right) ─── */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* New Posts */}
          <div className="bg-white border border-border/80 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="h-1 w-full bg-brand-gradient" />
            <div className="px-5 sm:px-6 pt-4 pb-3 bg-gradient-to-r from-[#FFF2EB]/80 via-white to-[#FF2F75]/[0.06] bg-brand-pattern-dots-warm border-b border-border/60 flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2.5">
                <span className="w-1.5 h-5 rounded-full bg-brand-gradient" />
                New Posts
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark border border-brand-border">
                Fresh
              </span>
            </div>
            <div className="p-5 sm:p-6">

              {loadingBanners ? (
                <div className="divide-y divide-border animate-pulse">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3.5">
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="w-24 aspect-[16/10] rounded-md bg-slate-200/80 shrink-0" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="h-3.5 w-11/12 rounded bg-slate-200/80" />
                          <div className="h-3 w-1/3 rounded bg-slate-200/70" />
                        </div>
                      </div>
                      <div className="h-5 w-10 rounded-full bg-slate-200/70 shrink-0" />
                    </div>
                  ))}
                </div>
              ) : newPosts.length === 0 ? (
                <p className="text-sm text-caption py-4">
                  All recent stories are featured in the banner or Popular Posts.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {newPosts.map((art) => (
                    <Link
                      key={art._id}
                      to={`/article/${art.slug}`}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3.5 group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-24 aspect-[16/10] rounded-md overflow-hidden bg-surface border border-border shrink-0 flex items-center justify-center">
                          {art.featuredImage ? (
                            <img
                              src={art.featuredImage}
                              alt={getCardDisplayTitle(art)}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-brand-light" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                            {getCardDisplayTitle(art)}
                          </p>
                          <p className="text-xs text-caption mt-1">
                            {art.categoryId?.name} ·{' '}
                            {new Date(art.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>
                      {art.pollId && (
                        <span className="px-2.5 py-0.5 rounded-full bg-brand-gradient text-white text-[10px] font-semibold shrink-0 shadow-sm">
                          Poll
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Popular Posts */}
          <div className="bg-white border border-border/80 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="h-1 w-full bg-brand-gradient" />
            <div className="px-5 sm:px-6 pt-4 pb-3 bg-gradient-to-r from-[#FFF2EB]/80 via-white to-[#FF2F75]/[0.08] bg-brand-pattern-dots-warm border-b border-border/60 flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2.5">
                <span className="w-1.5 h-5 rounded-full bg-brand-gradient" />
                Popular Posts
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand-gradient text-white shadow-sm">
                Trending
              </span>
            </div>
            <div className="p-5 sm:p-6">

              {loadingBanners ? (
                <div className="divide-y divide-border animate-pulse">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3.5">
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="w-24 aspect-[16/10] rounded-md bg-slate-200/80 shrink-0" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="h-3.5 w-11/12 rounded bg-slate-200/80" />
                          <div className="h-3 w-1/3 rounded bg-slate-200/70" />
                        </div>
                      </div>
                      <div className="h-5 w-10 rounded-full bg-slate-200/70 shrink-0" />
                    </div>
                  ))}
                </div>
              ) : popularPosts.length === 0 ? (
                <p className="text-sm text-caption py-4">
                  Top popular stories are featured in the main banner above.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {popularPosts.map((art) => (
                    <Link
                      key={art._id}
                      to={`/article/${art.slug}`}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3.5 group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-24 aspect-[16/10] rounded-md overflow-hidden bg-surface border border-border shrink-0 flex items-center justify-center">
                          {art.featuredImage ? (
                            <img
                              src={art.featuredImage}
                              alt={getCardDisplayTitle(art)}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-brand-light" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                            {getCardDisplayTitle(art)}
                          </p>
                          <p className="text-xs text-caption mt-1">
                            {art.categoryId?.name} · {art.views || 0} views
                          </p>
                        </div>
                      </div>
                      {art.pollId && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FF2F75]/10 text-[#FF2F75] border border-[#FF2F75]/25 text-[10px] font-semibold shrink-0">
                          Poll
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ─── CATEGORY BLOCKS (4 uniform cards per category) ─── */}
        {loadingBanners ? (
          Array.from({ length: 2 }).map((_, blockIdx) => (
            <section key={blockIdx} className="space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="h-6 w-36 rounded bg-slate-200/80" />
                <div className="h-4 w-14 rounded bg-slate-200/70" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((__, cardIdx) => (
                  <div
                    key={cardIdx}
                    className="bg-white border border-border rounded-lg overflow-hidden"
                  >
                    <div className="bg-slate-200/80 aspect-[16/10] w-full" />
                    <div className="p-3.5 space-y-2">
                      <div className="h-3 w-20 rounded bg-slate-200/70" />
                      <div className="h-4 w-full rounded bg-slate-200/80" />
                      <div className="h-4 w-3/4 rounded bg-slate-200/80" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))
        ) : (
          categoryBlocks.map(({ category, lead, others }) => (
            <section key={category._id} className="space-y-4">
              <div className="flex items-center justify-between">
                <Link
                  to={`/category/${category.slug}`}
                  className="font-display font-bold text-xl sm:text-2xl text-ink hover:text-brand transition-colors inline-flex items-center gap-2.5"
                >
                  <span className="w-1.5 h-6 rounded-full bg-brand-gradient" />
                  {category.name}
                </Link>
                <Link
                  to={`/category/${category.slug}`}
                  className="px-3 py-1 rounded-full bg-brand-wash text-brand-dark hover:bg-brand-gradient hover:text-white text-xs font-semibold transition-all"
                >
                  View all
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[lead, ...others].filter(Boolean).map((art, idx) => (
                  <Link
                    key={art._id}
                    to={`/article/${art.slug}`}
                    className="bg-white border border-border rounded-xl overflow-hidden hover:border-brand/60 hover:shadow-md transition-all flex flex-col group"
                  >
                    <div className="h-1 w-full bg-brand-gradient shrink-0" />
                    <div className="bg-surface aspect-[16/10] w-full overflow-hidden">
                      {art.featuredImage ? (
                        <img
                          src={art.featuredImage}
                          alt={getCardDisplayTitle(art)}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-brand-pattern-dots flex items-center justify-center text-brand-light">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="p-3.5 space-y-1.5 flex-1 flex flex-col">
                      <span
                        className={`inline-flex items-center self-start px-2 py-0.5 rounded-full text-[10px] font-semibold ${idx === 0
                            ? 'bg-brand-gradient text-white'
                            : 'bg-brand-wash text-brand-dark border border-brand-border'
                          }`}
                      >
                        {idx === 0 ? 'Popular' : 'New'} &middot;{' '}
                        {art.pollId?.chartsVisible
                          ? `${art.pollId.totalVotes ?? 0} votes`
                          : `${art.views || 0} views`}
                      </span>
                      <h3 className="font-display font-semibold text-sm text-ink group-hover:text-brand transition-colors line-clamp-4 leading-snug">
                        {getCardDisplayTitle(art)}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}

        {/* ─── UPCOMING EVENTS ─── */}
        {events.length > 0 && (
          <section id="events-section" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2.5">
                <span className="w-1.5 h-5 rounded-full bg-brand-gradient" />
                Upcoming Events
              </h2>
              <Link
                to="/events"
                className="px-3 py-1 rounded-full bg-brand-wash text-brand-dark hover:bg-brand-gradient hover:text-white text-xs font-semibold transition-all"
              >
                View all
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {events.slice(0, 8).map((ev) => (
                <Link
                  key={ev._id}
                  to={`/event/${ev.slug}`}
                  className="relative overflow-hidden bg-gradient-to-br from-white via-white to-[#FFF2EB]/85 border border-brand-border/80 text-ink rounded-xl p-4 flex items-start gap-3.5 shadow-sm hover:border-brand hover:shadow-md hover:-translate-y-0.5 transition-all group"
                >
                  <div className="absolute top-0 inset-x-0 h-1 bg-brand-gradient" />
                  <div className="pointer-events-none absolute inset-0 bg-brand-pattern-dots-warm opacity-45" />
                  <div className="relative shrink-0 w-12 text-center rounded-lg bg-brand-gradient px-2 py-1.5 shadow-sm">
                    <p className="text-[10px] font-bold uppercase text-white/95">
                      {new Date(ev.eventDate).toLocaleDateString(undefined, { month: 'short' })}
                    </p>
                    <p className="text-lg font-display font-bold text-white leading-none mt-0.5">
                      {new Date(ev.eventDate).getDate()}
                    </p>
                  </div>
                  <div className="relative min-w-0">
                    <h3 className="font-display font-semibold text-sm text-ink group-hover:text-brand transition-colors line-clamp-3">
                      {ev.customTitle || ev.name}
                    </h3>
                    <p className="text-[11px] text-brand font-semibold mt-1">
                      {ev.polls?.length || 1} poll{(ev.polls?.length || 1) === 1 ? '' : 's'}
                    </p>
                    {ev.hasTime !== false && (
                      <p className="text-[11px] text-caption mt-0.5 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-coral" />
                        {new Date(ev.eventDate).toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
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
