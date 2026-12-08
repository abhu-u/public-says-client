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
  X,
} from 'lucide-react';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import Pagination from '../components/Pagination';
import SponsoredSpotlight from '../components/SponsoredSpotlight';
import PollAnalyticsSection from '../components/PollAnalyticsSection';
import ModalPortal from '../components/ModalPortal';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import { getCardDisplayTitle } from '../utils/articleDisplay';
import { getPollOptionColor } from '../utils/pollColors';

const LIST_LIMIT = 11;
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
        const popExRes = await api.articles.list({
          status: 'Published',
          categorySlug: slug,
          sort: 'popular',
          excludeIds: ids,
          page: 1,
          limit: 6,
        });

        const cfgPopEntry = (siteCfg?.categoryPopular || []).find(
          (ch) => String(ch.categoryId) === catId
        );
        const pinnedPop = cfgPopEntry?.articles || [];
        const autoPop = [...(popExRes.items || []), ...(popRes.items || [])];
        const mergedPop = new Array(SUB_LIMIT).fill(null);
        const seen = new Set();
        for (let i = 0; i < Math.min(pinnedPop.length, SUB_LIMIT); i++) {
          if (pinnedPop[i] && !seen.has(pinnedPop[i]._id)) {
            mergedPop[i] = pinnedPop[i];
            seen.add(pinnedPop[i]._id);
          }
        }
        let fbIdx = 0;
        for (let i = 0; i < SUB_LIMIT; i++) {
          if (!mergedPop[i]) {
            while (fbIdx < autoPop.length && seen.has(autoPop[fbIdx]._id)) fbIdx++;
            if (fbIdx < autoPop.length) {
              mergedPop[i] = autoPop[fbIdx];
              seen.add(autoPop[fbIdx]._id);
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
    let active = true;
    setLoading(true);
    api.articles
      .list({
        status: 'Published',
        categorySlug: slug,
        page,
        limit: LIST_LIMIT,
      })
      .then((res) => {
        if (!active) return;
        setArticles(res.items || []);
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
  }, [slug, page]);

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
        <div className="bg-surface border border-border rounded-lg p-12 text-center space-y-3">
          <p className="font-display font-bold text-2xl text-ink">Category not found</p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Category Title Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {category?.icon && (
                <div className="w-12 h-12 rounded-2xl bg-brand-wash border border-brand-border text-brand flex items-center justify-center shadow-sm text-2xl overflow-hidden shrink-0">
                  {category.icon.startsWith('http') ||
                    category.icon.startsWith('/') ||
                    category.icon.startsWith('data:') ? (
                    <img
                      src={category.icon}
                      alt={category.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{category.icon}</span>
                  )}
                </div>
              )}
              <div>
                <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink tracking-tight">
                  {category?.name || slug}
                </h1>
                {category?.description && (
                  <p className="text-sm text-muted mt-0.5">{category.description}</p>
                )}
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold shrink-0 border border-brand-border/60">
              {total} published {total === 1 ? 'article' : 'articles'}
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>

          {/* 5.2 Top Row: Hero Card with Voting (lg:col-span-7) + Larger Popular Articles (lg:col-span-5) */}
          {category?._id && (
            <SponsoredSpotlight placement="Category Page" categoryId={category._id} />
          )}
          {loadingHeader ? (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-pulse">
              <div className="lg:col-span-7 bg-white border border-border rounded-lg p-5 sm:p-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  <div className="md:col-span-5 rounded-md bg-slate-200/80 h-52 sm:h-60" />
                  <div className="md:col-span-7 space-y-3">
                    <div className="h-5 w-24 rounded-full bg-slate-200/80" />
                    <div className="h-6 w-full rounded bg-slate-200/80" />
                    <div className="h-6 w-4/5 rounded bg-slate-200/80" />
                    <div className="space-y-2 pt-2">
                      <div className="h-8 w-full rounded bg-slate-200/70" />
                      <div className="h-8 w-full rounded bg-slate-200/70" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5 bg-white border border-border rounded-lg p-5 space-y-4">
                <div className="h-5 w-36 rounded bg-slate-200/80" />
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-4">
                    <div className="w-24 aspect-[16/10] rounded-md bg-slate-200/80 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-full rounded bg-slate-200/80" />
                      <div className="h-3 w-1/3 rounded bg-slate-200/70" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (activeSlide || popularArticles.length > 0) && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {activeSlide && (
                <div className="lg:col-span-7 relative overflow-hidden bg-white border border-brand-border/80 rounded-2xl shadow-md flex flex-col justify-between">
                  <div className="relative z-20 h-1.5 w-full bg-brand-gradient shrink-0" />
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,47,117,0.12),transparent_50%),radial-gradient(circle_at_bottom_right,rgba(255,90,0,0.10),transparent_45%)]" />
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-brand-pattern-dots-warm opacity-40" />

                  <div className="relative flex-1 flex flex-col md:flex-row items-stretch">
                    {activeSlide.featuredImage && (
                      <div className="relative w-full h-48 md:h-auto md:w-[46%] md:absolute md:inset-y-0 md:left-0 overflow-hidden bg-surface shrink-0">
                        <Link
                          to={`/article/${activeSlide.slug}`}
                          className="block w-full h-full"
                        >
                          <img
                            src={activeSlide.featuredImage}
                            alt={activeSlide.pollId?.question || activeSlide.title}
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="hidden md:block pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-r from-transparent via-white/80 to-white" />
                        <div className="md:hidden pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
                        {bannerArticles.length > 1 && (
                          <div className="flex items-center gap-1.5 absolute bottom-3 left-3 z-20 px-2.5 py-1 rounded-full bg-ink/50 backdrop-blur-sm">
                            {bannerArticles.map((b, idx) => (
                              <button
                                key={b._id}
                                type="button"
                                onClick={() => setBannerIdx(idx)}
                                aria-label={`Slide ${idx + 1}`}
                                className={`h-1.5 rounded-full transition-all ${idx === bannerIdx ? 'w-4 bg-accent' : 'w-1.5 bg-white/75 hover:bg-white'
                                  }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      className={`relative z-10 w-full ${activeSlide.featuredImage ? 'md:ml-[40%] md:w-[60%]' : ''
                        } p-4 sm:p-5 flex flex-col justify-between gap-2.5`}
                    >
                      <div className="space-y-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-gradient text-white text-[11px] font-semibold shadow-sm">
                          Top in {category?.name}
                        </span>

                        <Link to={`/article/${activeSlide.slug}`} className="block group">
                          <h2 className="font-display font-bold text-lg sm:text-xl text-ink group-hover:text-brand transition-colors leading-snug">
                            {activeSlide.pollId?.question || activeSlide.title}
                          </h2>
                        </Link>

                        {/* Interactive Voting in Category Hero Card */}
                        {activeSlide.pollId?.options?.length > 0 &&
                          (() => {
                            const votedOptionId =
                              votedPollMap[activeSlide.pollId._id] ||
                              activeSlide.pollId.userVoteOptionId;
                            if (votedOptionId) {
                              const showPct = activeSlide.pollId.chartsVisible;
                              return (
                                <div className="space-y-1.5 pt-1">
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
                                        className={`space-y-1 rounded-md px-2.5 py-1.5 border transition-colors ${isCorrect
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
                                              <Check className="w-3 h-3 text-brand shrink-0" />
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
                                          <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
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
                                    <p className="text-[11px] text-caption font-medium pt-0.5">
                                      {activeSlide.pollId.totalVotes} total votes
                                    </p>
                                  )}
                                </div>
                              );
                            }
                            return (
                              <form
                                onSubmit={(e) => handleHeroVoteSubmit(e, activeSlide.pollId._id)}
                                className="space-y-2 pt-1"
                              >
                                <div className="space-y-1.5">
                                  {activeSlide.pollId.options.slice(0, 4).map((opt) => {
                                    const isChecked =
                                      selectedOptions[activeSlide.pollId._id] === String(opt._id);
                                    return (
                                      <label
                                        key={opt._id}
                                        className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full border cursor-pointer text-xs font-medium transition-all shadow-sm ${isChecked
                                            ? 'bg-brand-wash border-brand text-brand-dark'
                                            : 'bg-white/95 border-border text-ink hover:border-brand-border'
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
                                          className="accent-brand"
                                        />
                                        <span className="truncate">{opt.text}</span>
                                      </label>
                                    );
                                  })}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <button
                                    type="submit"
                                    disabled={
                                      votingPollId === activeSlide.pollId._id ||
                                      !selectedOptions[activeSlide.pollId._id]
                                    }
                                    className="px-5 py-1.5 rounded-full bg-brand-gradient text-white hover:opacity-95 text-xs font-semibold transition-opacity shadow-sm disabled:opacity-50"
                                  >
                                    {votingPollId === activeSlide.pollId._id
                                      ? 'Submitting…'
                                      : 'Submit Vote'}
                                  </button>
                                  <Link
                                    to={`/article/${activeSlide.slug}`}
                                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-white border border-brand-border text-xs font-semibold text-ink hover:bg-brand-wash hover:border-brand transition-colors shadow-sm"
                                  >
                                    View Details <ArrowRight className="w-3.5 h-3.5" />
                                  </Link>
                                </div>
                              </form>
                            );
                          })()}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                        <div className="flex flex-wrap items-center gap-2">
                          {insightsUnlockedHero ? (
                            <button
                              type="button"
                              onClick={() => setInsightsSlide(activeSlide)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-[11px] font-semibold transition-colors"
                            >
                              <TrendingUp className="w-3 h-3" />
                              Insights
                            </button>
                          ) : (
                            pollAllowsInsights && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-wash/60 text-brand-dark text-[11px] font-medium">
                                <TrendingUp className="w-3 h-3" />
                                Insights after vote
                              </span>
                            )
                          )}
                          <Link
                            to={`/article/${activeSlide.slug}`}
                            className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                          >
                            View Details <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                        {bannerArticles.length > 1 && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setBannerIdx(
                                  (i) => (i - 1 + bannerArticles.length) % bannerArticles.length
                                )
                              }
                              className="p-1.5 rounded-full bg-surface text-ink hover:bg-brand hover:text-white"
                              aria-label="Previous article"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setBannerIdx((i) => (i + 1) % bannerArticles.length)}
                              className="p-1.5 rounded-full bg-surface text-ink hover:bg-brand hover:text-white"
                              aria-label="Next article"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Popular Articles */}
              <div
                className={`${activeSlide ? 'lg:col-span-5' : 'lg:col-span-12'
                  } bg-white border border-border/80 rounded-2xl shadow-sm overflow-hidden flex flex-col`}
              >
                <div className="h-1 w-full bg-brand-gradient" />
                <div className="px-5 pt-3.5 pb-3 bg-gradient-to-r from-[#FFF2EB]/80 via-white to-[#FF2F75]/[0.08] bg-brand-pattern-dots-warm border-b border-border/60 flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-ink flex items-center gap-2">
                    <span className="w-1.5 h-4 rounded-full bg-brand-gradient" />
                    Popular Articles
                  </h2>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-gradient text-white">
                    Top Reads
                  </span>
                </div>
                <div className="p-5 space-y-3.5 flex-1">
                {popularArticles.length === 0 ? (
                  <p className="text-sm text-caption">No additional popular articles.</p>
                ) : (
                  <div className="divide-y divide-border flex-1 flex flex-col justify-between">
                    {popularArticles.slice(0, 3).map((art) => (
                      <Link
                        key={art._id}
                        to={`/article/${art.slug}`}
                        className="flex-1 py-3 first:pt-0 last:pb-0 flex items-center gap-4 group"
                      >
                        <div className="w-24 aspect-[16/10] rounded-xl overflow-hidden bg-surface border border-border/60 shrink-0 flex items-center justify-center">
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
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-ink group-hover:text-brand line-clamp-3 leading-snug">
                            {getCardDisplayTitle(art)}
                          </p>
                          <span className="text-xs text-caption mt-1 block">
                            {art.views || 0} views
                          </span>
                        </div>
                        {art.pollId && (
                          <span className="w-6 h-6 rounded-lg bg-brand-gradient text-white flex items-center justify-center shrink-0 shadow-sm">
                            <BarChart3 className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                )}
                </div>
              </div>
            </section>
          )}

          {/* All Articles in Category (3 equal cards per row) */}
          <section className="space-y-4">
            <h2 className="font-display font-bold text-xl text-ink flex items-center gap-2.5">
              <span className="w-1.5 h-5 rounded-full bg-brand-gradient" />
              All {category?.name} Articles
            </h2>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-border rounded-xl overflow-hidden"
                  >
                    <div className="bg-slate-200/80 w-full aspect-[16/10]" />
                    <div className="p-5 space-y-2.5">
                      <div className="h-4 w-12 rounded-full bg-slate-200/70" />
                      <div className="h-4 w-full rounded bg-slate-200/80" />
                      <div className="h-4 w-3/4 rounded bg-slate-200/80" />
                      <div className="h-3 w-5/6 rounded bg-slate-200/70" />
                    </div>
                  </div>
                ))}
              </div>
            ) : articles.length === 0 ? (
              <div className="bg-surface border border-border rounded-lg p-12 text-center text-sm text-caption">
                No published articles in this category yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {articles.map((art) => (
                  <article
                    key={art._id}
                    className="bg-white border border-border rounded-xl overflow-hidden flex flex-col justify-between hover:border-brand/60 hover:shadow-md transition-all"
                  >
                    <div>
                      <div className="h-1 w-full bg-brand-gradient" />
                      <Link
                        to={`/article/${art.slug}`}
                        className="block bg-surface w-full overflow-hidden aspect-[16/10]"
                      >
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
                            <ImageIcon className="w-8 h-8" />
                          </div>
                        )}
                      </Link>

                      <div className="p-5 space-y-2">
                        {art.pollId && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-gradient text-white text-[11px] font-semibold">
                            <BarChart3 className="w-3 h-3" />
                            Poll
                          </span>
                        )}
                        <Link to={`/article/${art.slug}`} className="block group">
                          <h3 className="font-display font-semibold text-base text-ink group-hover:text-brand line-clamp-3">
                            {getCardDisplayTitle(art)}
                          </h3>
                        </Link>
                        {art.excerpt && (
                          <p className="text-xs text-muted line-clamp-3">{art.excerpt}</p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 py-3 border-t border-border flex items-center justify-between text-xs text-caption">
                      <span>{new Date(art.createdAt).toLocaleDateString()}</span>
                      <Link
                        to={`/article/${art.slug}`}
                        className="font-semibold text-brand hover:underline"
                      >
                        {art.pollId ? 'Poll →' : 'Read →'}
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
