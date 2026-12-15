import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle2,
  TrendingUp,
  Clock,
  X,
} from 'lucide-react';
import BusyLabel from '../components/BusyLabel';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import Pagination from '../components/Pagination';
import SponsoredSpotlight from '../components/SponsoredSpotlight';
import PollAnalyticsSection from '../components/PollAnalyticsSection';
import HeroPollDescription from '../components/HeroPollDescription';
import ModalPortal from '../components/ModalPortal';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import { getCardDisplayTitle } from '../utils/articleDisplay';
import { getPollOptionColor } from '../utils/pollColors';

const LIST_LIMIT = 12;
const SUB_LIMIT = 3;

export default function PublicCategoryPage() {
  const { slug } = useParams();
  const { user, openAuthModal } = useAuth();
  const { addToast } = useToast();

  const [category, setCategory] = useState(null);
  const [bannerArticles, setBannerArticles] = useState([]);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [votingPollId, setVotingPollId] = useState(null);
  const [votedPollMap, setVotedPollMap] = useState({});
  const [insightsSlide, setInsightsSlide] = useState(null);

  // Popular Articles (excluding banner)
  const [popularArticles, setPopularArticles] = useState([]);
  const [categoryEvents, setCategoryEvents] = useState([]);

  // All articles in category (most recent first, paginated)
  const [articles, setArticles] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loadingHeader, setLoadingHeader] = useState(true);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setPage(1);
    setBannerIdx(0);
    setNotFound(false);
    setLoadingHeader(true);
    setCategoryEvents([]);

    Promise.all([
      api.categories.bySlug(slug),
      api.articles.list({
        status: 'Published',
        categorySlug: slug,
        sort: 'popular',
        page: 1,
        limit: 5,
      }),
      api.siteConfig.getHomepage().catch(() => null),
    ])
      .then(async ([cat, popRes, siteCfg]) => {
        setCategory(cat);
        const catId = String(cat._id);

        const cfgHeroEntry = (siteCfg?.categoryHighlights || []).find(
          (ch) => String(ch.categoryId) === catId
        );
        const pinnedHero = (cfgHeroEntry?.articles || []).filter(Boolean);
        const autoHero = (popRes.items || []).filter(
          (a) => !pinnedHero.some((p) => p._id === a._id)
        );
        const top5 = [...pinnedHero, ...autoHero].slice(0, 5);
        setBannerArticles(top5);

        const ids = top5.map((a) => a._id).join(',');
        const [popExRes, evRes] = await Promise.all([
          api.articles.list({
            status: 'Published',
            categorySlug: slug,
            sort: 'popular',
            excludeIds: ids,
            page: 1,
            limit: 6,
          }),
          api.events
            .list({
              categoryId: catId,
              upcoming: 'true',
              sort: 'upcoming',
              page: 1,
              limit: 8,
            })
            .catch(() => ({ items: [] })),
        ]);
        setCategoryEvents(evRes?.items || []);

        const cfgPopEntry = (siteCfg?.categoryPopular || []).find(
          (ch) => String(ch.categoryId) === catId
        );
        const pinnedPop = cfgPopEntry?.articles || [];
        const autoPop = popExRes.items || [];
        const mergedPop = new Array(SUB_LIMIT).fill(null);
        const seen = new Set(top5.map((a) => String(a._id)));
        for (let i = 0; i < Math.min(pinnedPop.length, SUB_LIMIT); i++) {
          if (pinnedPop[i] && !seen.has(String(pinnedPop[i]._id))) {
            mergedPop[i] = pinnedPop[i];
            seen.add(String(pinnedPop[i]._id));
          }
        }
        let fbIdx = 0;
        for (let i = 0; i < SUB_LIMIT; i++) {
          if (!mergedPop[i]) {
            while (fbIdx < autoPop.length && seen.has(String(autoPop[fbIdx]._id))) fbIdx++;
            if (fbIdx < autoPop.length) {
              mergedPop[i] = autoPop[fbIdx];
              seen.add(String(autoPop[fbIdx]._id));
              fbIdx++;
            }
          }
        }
        setPopularArticles(mergedPop.filter(Boolean));
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoadingHeader(false));
  }, [slug, user?._id]);

  useEffect(() => {
    if (loadingHeader) return;
    let active = true;
    setLoading(true);
    const excludeSet = new Set([
      ...bannerArticles.map((a) => String(a._id)),
      ...popularArticles.map((a) => String(a._id)),
    ]);
    api.articles
      .list({
        status: 'Published',
        categorySlug: slug,
        excludeIds: Array.from(excludeSet).join(','),
        page,
        limit: LIST_LIMIT,
      })
      .then((res) => {
        if (!active) return;
        const uniqueItems = (res.items || []).filter((a) => !excludeSet.has(String(a._id)));
        setArticles(uniqueItems);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {
        if (active) setArticles([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, page, loadingHeader, bannerArticles, popularArticles]);

  const activeSlide = bannerArticles[bannerIdx] || null;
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

  const submitHeroVote = async (pollId, optionId) => {
    setVotingPollId(pollId);
    try {
      const updated = await api.polls.vote(pollId, { optionId });
      setVotedPollMap((prev) => ({ ...prev, [pollId]: optionId }));
      setBannerArticles((prev) =>
        prev.map((slide) => {
          if (slide.pollId?._id !== pollId) return slide;
          const totalV = updated.totalVotes ?? 0;
          return {
            ...slide,
            pollId: {
              ...slide.pollId,
              totalVotes: totalV,
              resultsVisible: updated.resultsVisible,
              resultsHidden: updated.resultsHidden,
              chartsVisible: updated.chartsVisible,
              chartsHidden: updated.chartsHidden,
              isAnswerRevealed: updated.isAnswerRevealed,
              correctAnswerConfig: updated.correctAnswerConfig,
              userVoteOptionId: updated.userVoteOptionId || optionId,
              options: (updated.options || []).map((o) => ({
                ...o,
                percentage: totalV > 0 ? Math.round(((o.votes || 0) / totalV) * 100) : 0,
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

  const handleHeroVoteSubmit = (e, pollId) => {
    e.preventDefault();
    const optionId = selectedOptions[pollId];
    if (!optionId) return;
    if (!user) {
      openAuthModal(() => submitHeroVote(pollId, optionId));
      return;
    }
    submitHeroVote(pollId, optionId);
  };

  return (
    <PublicLayout>
      {notFound ? (
        <div className="bg-white/95 border border-border rounded-2xl p-12 text-center space-y-3 shadow-sm">
          <p className="font-display font-bold text-2xl text-ink">Category not found</p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Top Row: Hero Card with Voting (lg:col-span-8) + Category Headline & Popular Articles (lg:col-span-4) */}
          {category?._id && (
            <SponsoredSpotlight placement="Category Page" categoryId={category._id} />
          )}
          {loadingHeader ? (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-pulse">
              <div className="lg:col-span-8 bg-white/95 border border-border/90 rounded-2xl p-4 sm:p-6 md:h-[476px]">
                <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-5 sm:gap-6 items-center h-full">
                  <div className="space-y-3">
                    <div className="w-full aspect-[4/3] rounded-2xl bg-[#E4E8F2]/80" />
                    <div className="flex items-center justify-between px-1">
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
                        <div className="h-10 w-full rounded-xl bg-[#E4E8F2]/60" />
                        <div className="h-10 w-full rounded-xl bg-[#E4E8F2]/60" />
                        <div className="h-10 w-full rounded-xl bg-[#E4E8F2]/60" />
                      </div>
                      <div className="h-9 w-32 rounded-full bg-[#E4E8F2]/80" />
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-brand-border/60">
                      <div className="h-5 w-24 rounded-full bg-[#E4E8F2]/60" />
                      <div className="flex gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#E4E8F2]/60" />
                        <div className="w-8 h-8 rounded-full bg-[#E4E8F2]/60" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-col gap-3.5">
                <div className="px-1 space-y-1.5">
                  <div className="h-8 w-44 rounded bg-[#E4E8F2]/80" />
                  <div className="h-3.5 w-5/6 rounded bg-[#E4E8F2]/60" />
                </div>
                <div className="flex-1 bg-white/95 border border-border/90 rounded-2xl p-5 space-y-4">
                  <div className="h-5 w-36 rounded bg-[#E4E8F2]/80" />
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div key={idx} className="flex items-center gap-3.5">
                      <div className="w-24 aspect-[4/3] rounded-xl bg-[#E4E8F2]/80 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-full rounded bg-[#E4E8F2]/80" />
                        <div className="h-3 w-1/3 rounded bg-[#E4E8F2]/60" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          ) : !activeSlide && popularArticles.length === 0 ? (
            <div className="px-1 space-y-1">
              <div className="flex items-center gap-3">
                <span className="w-1.5 h-7 sm:h-8 rounded-full bg-gradient-to-b from-brand to-accent shrink-0" />
                <h1 className="font-display font-bold text-[28px] sm:text-[32px] lg:text-[34px] text-ink tracking-tight leading-tight">
                  {category?.name || slug}
                </h1>
              </div>
              {category?.description && (
                <p className="text-xs sm:text-sm text-muted leading-relaxed pl-4">
                  {category.description}
                </p>
              )}
            </div>
          ) : (activeSlide || popularArticles.length > 0) && (
            <section className="relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {activeSlide && (
                <div className="lg:col-span-8 flex flex-col relative z-10">
                  <div className="relative z-10 overflow-hidden flex-1 md:flex-none bg-white/95 backdrop-blur-md border border-border/90 rounded-2xl p-4 sm:p-6 shadow-[0_18px_42px_-22px_rgba(0,26,77,0.14),0_4px_14px_-6px_rgba(0,26,77,0.06)] flex flex-col justify-between md:h-[476px]">

                    <div className="relative z-10 grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-5 sm:gap-6 items-stretch flex-1 min-h-0">
                      {/* Left: Clean Landscape Image + Subtle Meta Strip */}
                      <div className="flex flex-col justify-center gap-3">
                        <Link
                          key={activeSlide._id}
                          to={`/article/${activeSlide.slug}`}
                          className="relative group/hero-img block w-full aspect-[4/3] rounded-2xl overflow-hidden bg-white ring-1 ring-brand-border/60 shadow-sm animate-slide-fade"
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
                            Top in {category?.name}
                          </span>
                        </Link>

                        {/* Clean meta & slide dots underneath image */}
                        <div className="flex items-center justify-between gap-2 px-1">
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

                          {bannerArticles.length > 1 && (
                            <div className="flex items-center gap-1.5">
                              {bannerArticles.map((slide, idx) => (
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
                        <div className="flex items-center justify-between gap-2 min-h-[26px] shrink-0">
                          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand">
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
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-brand-dark border border-brand-border hover:bg-brand hover:border-brand hover:text-white text-[11px] font-semibold transition-colors shrink-0"
                            >
                              <TrendingUp className="w-3 h-3" />
                              Insights
                            </button>
                          ) : (
                            pollAllowsInsights && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 border border-brand-border/80 text-caption text-[11px] font-medium shrink-0">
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
                          <div className="my-auto space-y-2.5 py-1">

                            <HeroPollDescription slide={activeSlide} />

                            <Link
                              to={`/article/${activeSlide.slug}`}
                              title={activeSlide.pollId?.question || activeSlide.title}
                              className="block group"
                            >
                              <h2 className="font-display font-bold text-lg sm:text-[21px] text-ink group-hover:text-brand transition-colors leading-[1.28] tracking-[-0.01em] line-clamp-3">
                                {activeSlide.pollId?.question || activeSlide.title}
                              </h2>
                            </Link>

                            {!activeSlide.pollId?.options?.length && (
                              <div className="space-y-4 pt-1">
                                {activeSlide.excerpt && (
                                  <p className="text-sm text-muted leading-relaxed line-clamp-3">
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

                            {/* Interactive Voting in Category Hero Card */}
                            {activeSlide.pollId?.options?.length > 0 &&
                              (() => {
                                const votedOptionId =
                                  votedPollMap[activeSlide.pollId._id] ||
                                  activeSlide.pollId.userVoteOptionId;
                                if (votedOptionId) {
                                  const showPct = activeSlide.pollId.chartsVisible;
                                  return (
                                    <div className="space-y-2 pt-0.5">
                                      {activeSlide.pollId.options.slice(0, 4).map((opt, idx) => {
                                        const color = getPollOptionColor(idx);
                                        const pct = opt.percentage ?? 0;
                                        const isUserChoice =
                                          String(opt._id) === String(votedOptionId);
                                        const isCorrect =
                                          activeSlide.pollId.isAnswerRevealed &&
                                          String(opt._id) ===
                                          String(
                                            activeSlide.pollId.correctAnswerConfig?.correctOptionId
                                          );
                                        return (
                                          <div
                                            key={opt._id || idx}
                                            className={`space-y-1.5 rounded-xl px-3 py-2 border transition-colors ${isCorrect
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
                                    onSubmit={(e) => handleHeroVoteSubmit(e, activeSlide.pollId._id)}
                                    className="space-y-3 pt-0.5"
                                  >
                                    <div className="space-y-1.5">
                                      {activeSlide.pollId.options.slice(0, 4).map((opt) => {
                                        const isChecked =
                                          selectedOptions[activeSlide.pollId._id] === String(opt._id);
                                        return (
                                          <label
                                            key={opt._id}
                                            className={`group/opt flex items-center gap-3 px-3.5 py-2 rounded-xl border cursor-pointer text-[13.5px] font-medium transition-all ${isChecked
                                              ? 'bg-[#FFF0F5] border-brand text-brand-dark shadow-[0_6px_16px_-8px_rgba(255,47,117,0.28)] ring-2 ring-brand/15'
                                              : 'bg-white/90 border-brand-border/70 text-ink hover:bg-white hover:border-brand/55 hover:-translate-y-px hover:shadow-[0_6px_16px_-10px_rgba(0,26,77,0.14)]'
                                              }`}
                                          >
                                            <input
                                              type="radio"
                                              name={`cat-hero-poll-${activeSlide.pollId._id}`}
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
                                        className="px-5 py-2 rounded-full bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-sm font-semibold shadow-[0_6px_18px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 hover:-translate-y-px active:translate-y-0 transition-all disabled:opacity-45 disabled:shadow-none disabled:translate-y-0"
                                      >
                                        {votingPollId === activeSlide.pollId._id ? (
                                          <BusyLabel>Submitting…</BusyLabel>
                                        ) : (
                                          'Submit Vote'
                                        )}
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

                          {bannerArticles.length > 1 && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-xs font-medium text-caption tabular-nums min-w-[2.5rem] text-right mr-0.5">
                                {bannerIdx + 1} / {bannerArticles.length}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setBannerIdx(
                                    (i) => (i - 1 + bannerArticles.length) % bannerArticles.length
                                  )
                                }
                                className="w-8 h-8 rounded-full border border-brand-border/80 bg-white/90 text-ink hover:bg-brand hover:border-brand hover:text-white flex items-center justify-center transition-colors"
                                aria-label="Previous article"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setBannerIdx((i) => (i + 1) % bannerArticles.length)
                                }
                                className="w-8 h-8 rounded-full border border-brand-border/80 bg-white/90 text-ink hover:bg-brand hover:border-brand hover:text-white flex items-center justify-center transition-colors"
                                aria-label="Next article"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* RHS: Category Headline + Popular Articles */}
              <div
                className={`${activeSlide ? 'lg:col-span-4' : 'lg:col-span-12'
                  } flex flex-col gap-3.5 relative z-10`}
              >
                <div className="px-1 space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="w-1.5 h-7 sm:h-8 rounded-full bg-gradient-to-b from-brand to-accent shrink-0" />
                    <h1 className="font-display font-bold text-[28px] sm:text-[32px] lg:text-[34px] text-ink tracking-tight leading-tight">
                      {category?.name || slug}
                    </h1>
                  </div>
                  {category?.description && (
                    <p className="text-xs sm:text-sm text-muted leading-relaxed pl-4">
                      {category.description}
                    </p>
                  )}
                </div>

                <div className="flex-1 bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl p-5 shadow-[0_12px_34px_-18px_rgba(0,26,77,0.12),0_2px_8px_-4px_rgba(0,26,77,0.04)] flex flex-col gap-3.5">
                  <div className="flex items-center justify-between pb-3 border-b border-border/70">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-accent/15 text-accent flex items-center justify-center">
                        <TrendingUp className="w-4 h-4" />
                      </span>
                      <h2 className="font-display font-bold text-lg text-ink">
                        Popular Articles
                      </h2>
                    </div>
                    <span className="text-[11px] font-medium text-caption">Top picks</span>
                  </div>
                  {popularArticles.length === 0 ? (
                    <p className="text-sm text-caption py-4">No additional popular articles.</p>
                  ) : (
                    <div className="space-y-1.5 flex-1 flex flex-col justify-between">
                      {popularArticles.slice(0, 3).map((art) => (
                        <Link
                          key={art._id}
                          to={`/article/${art.slug}`}
                          className="flex-1 py-2.5 px-2.5 -mx-2.5 rounded-xl flex items-center gap-3.5 hover:bg-brand-wash/45 transition-colors group"
                        >
                          <div className="w-24 aspect-[4/3] rounded-xl overflow-hidden bg-surface ring-1 ring-ink/5 shrink-0 flex items-center justify-center">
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
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-caption">
                                {art.views || 0} views
                              </span>
                              {art.pollId && (
                                <BarChart3 className="w-3.5 h-3.5 text-brand shrink-0" />
                              )}
                            </div>
                            <p className="font-display text-[13.5px] font-semibold text-ink group-hover:text-brand line-clamp-3 leading-snug transition-colors">
                              {getCardDisplayTitle(art)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* All Articles in Category */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-brand to-accent shrink-0" />
                <h2 className="font-display font-bold text-2xl sm:text-[26px] tracking-tight text-ink">
                  All {category?.name} Articles
                </h2>
              </div>
              {total > 0 && (
                <span className="text-xs font-medium text-caption">
                  Page {page} of {totalPages}
                </span>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
                {Array.from({ length: LIST_LIMIT }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white/95 border border-border rounded-2xl overflow-hidden"
                  >
                    <div className="bg-[#E4E8F2]/80 w-full aspect-[16/10]" />
                    <div className="p-4 sm:p-5 space-y-2.5">
                      <div className="h-4 w-full rounded bg-[#E4E8F2]/80" />
                      <div className="h-4 w-3/4 rounded bg-[#E4E8F2]/80" />
                    </div>
                  </div>
                ))}
              </div>
            ) : articles.length === 0 ? (
              <div className="bg-white/90 border border-border rounded-2xl p-12 text-center text-sm text-caption">
                No published articles in this category yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {articles.map((art) => (
                  <article
                    key={art._id}
                    className="bg-white/95 border border-border/90 rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_8px_24px_-16px_rgba(0,26,77,0.10)] hover:border-brand/45 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(255,47,117,0.22),0_8px_18px_-10px_rgba(0,26,77,0.10)] transition-all duration-200 group"
                  >
                    <div>
                      <Link
                        to={`/article/${art.slug}`}
                        className="relative block bg-surface w-full overflow-hidden aspect-[16/10]"
                      >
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
                            <ImageIcon className="w-8 h-8" />
                          </div>
                        )}
                        {art.pollId && (
                          <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-sm border border-white/60 text-brand-dark text-[10px] font-semibold shadow-sm">
                            <BarChart3 className="w-3 h-3 text-brand" />
                            Poll
                          </span>
                        )}
                      </Link>

                      <div className="p-4 sm:p-5">
                        <Link to={`/article/${art.slug}`} className="block">
                          <h3 className="font-display font-semibold text-base text-ink group-hover:text-brand transition-colors line-clamp-3 leading-snug">
                            {getCardDisplayTitle(art)}
                          </h3>
                        </Link>
                      </div>
                    </div>

                    <div className="px-4 sm:px-5 py-3 border-t border-border/70 flex items-center justify-between text-xs text-caption">
                      <span>{new Date(art.createdAt).toLocaleDateString()}</span>
                      <Link
                        to={`/article/${art.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-brand hover:text-brand-dark transition-colors"
                      >
                        {art.pollId ? 'Vote now' : 'Read story'}
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              limit={LIST_LIMIT}
              onPageChange={setPage}
              itemLabel="articles"
            />
          </section>

          {/* Upcoming & Ongoing Events for this Category */}
          {categoryEvents.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-accent to-brand shrink-0" />
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-ink">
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
                {categoryEvents.slice(0, 8).map((ev) => {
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
      )}

      {/* Category Hero Poll Insights Modal */}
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
