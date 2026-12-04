import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import Pagination from '../components/Pagination';
import SponsoredSpotlight from '../components/SponsoredSpotlight';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';

const LIST_LIMIT = 9;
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

  // Popular Articles (excluding banner)
  const [popularArticles, setPopularArticles] = useState([]);

  // All articles in category (most recent first, paginated)
  const [articles, setArticles] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setPage(1);
    setBannerIdx(0);
    setNotFound(false);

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
        const autoPop = popExRes.items || [];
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
      .catch(() => setNotFound(true));
  }, [slug]);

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
              chartsVisible: updated.chartsVisible,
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
          {/* Category Title */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink tracking-tight">
                {category?.name || slug}
              </h1>
              {category?.description && (
                <p className="text-sm text-muted mt-1">{category.description}</p>
              )}
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold shrink-0">
              {total} published {total === 1 ? 'article' : 'articles'}
            </span>
          </div>

          {/* 5.2 Top Row: Hero Card with Voting (lg:col-span-7) + Larger Popular Articles (lg:col-span-5) */}
          {category?._id && (
            <SponsoredSpotlight placement="Category Page" categoryId={category._id} />
          )}
          {(activeSlide || popularArticles.length > 0) && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {activeSlide && (
                <div className="lg:col-span-7 bg-white border border-border rounded-lg p-5 sm:p-6 flex flex-col justify-between">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center h-full">
                    {activeSlide.featuredImage && (
                      <Link
                        to={`/article/${activeSlide.slug}`}
                        className="md:col-span-5 block rounded-md overflow-hidden bg-surface h-52 sm:h-60"
                      >
                        <img
                          src={activeSlide.featuredImage}
                          alt={activeSlide.pollId?.question || activeSlide.title}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                    )}

                    <div
                      className={`${
                        activeSlide.featuredImage ? 'md:col-span-7' : 'md:col-span-12'
                      } flex flex-col justify-between gap-3 h-full`}
                    >
                      <div className="space-y-2.5">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold">
                          Top in {category?.name}
                        </span>

                        <Link to={`/article/${activeSlide.slug}`} className="block group">
                          <h2 className="font-display font-bold text-xl sm:text-2xl text-ink group-hover:text-brand transition-colors leading-snug">
                            {activeSlide.pollId?.question || activeSlide.title}
                          </h2>
                        </Link>

                        {/* Interactive Voting in Category Hero Card */}
                        {activeSlide.pollId?.options?.length > 0 &&
                          (votedPollMap[activeSlide.pollId._id] ? (
                            <div className="space-y-2 pt-1">
                              {activeSlide.pollId.options.slice(0, 4).map((opt, idx) => {
                                const barColor =
                                  idx === 0
                                    ? 'bg-brand'
                                    : idx === 1
                                    ? 'bg-accent'
                                    : 'bg-brand-light';
                                const pct = opt.percentage ?? 0;
                                const showPct = activeSlide.pollId.chartsVisible;
                                return (
                                  <div key={opt._id || idx} className="space-y-1">
                                    <div className="flex justify-between text-xs font-medium text-ink">
                                      <span className="truncate pr-2">{opt.text}</span>
                                      {showPct && (
                                        <span className="text-caption font-semibold">{pct}%</span>
                                      )}
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                                      <div
                                        className={`h-full rounded-full ${barColor}`}
                                        style={{
                                          width: showPct ? `${Math.max(pct, 6)}%` : '35%',
                                        }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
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
                                      className={`flex items-center gap-2.5 px-3 py-1.5 rounded-md border cursor-pointer text-xs font-medium transition-colors ${
                                        isChecked
                                          ? 'bg-brand-wash border-brand text-brand-dark'
                                          : 'bg-surface border-border text-ink hover:border-brand-border'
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
                                  className="px-4 py-1.5 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold disabled:opacity-50"
                                >
                                  {votingPollId === activeSlide.pollId._id
                                    ? 'Submitting…'
                                    : 'Submit Vote'}
                                </button>
                                <Link
                                  to={`/article/${activeSlide.slug}`}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                                >
                                  View Details <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            </form>
                          ))}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border">
                        <Link
                          to={`/article/${activeSlide.slug}`}
                          className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                        >
                          View More <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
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

              {/* Popular Articles (larger for improved readability & visibility) */}
              <div
                className={`${
                  activeSlide ? 'lg:col-span-5' : 'lg:col-span-12'
                } bg-white border border-border rounded-lg p-5 space-y-3.5 flex flex-col`}
              >
                <h2 className="font-display font-bold text-lg text-ink">
                  Popular Articles
                </h2>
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
                        <div className="w-20 h-16 rounded-md overflow-hidden bg-surface border border-border shrink-0 flex items-center justify-center">
                          {art.featuredImage ? (
                            <img
                              src={art.featuredImage}
                              alt={art.pollId?.question || art.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-brand-light" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-ink group-hover:text-brand line-clamp-2 leading-snug">
                            {art.pollId?.question || art.title}
                          </p>
                          <span className="text-xs text-caption mt-1 block">
                            {art.views || 0} views
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* All Articles in Category (first card slightly wider than remaining cards) */}
          <section className="space-y-4">
            <h2 className="font-display font-bold text-xl text-ink">
              All {category?.name} Articles
            </h2>

            {loading ? (
              <div className="bg-surface border border-border rounded-lg p-12 text-center text-sm text-caption">
                Loading articles…
              </div>
            ) : articles.length === 0 ? (
              <div className="bg-surface border border-border rounded-lg p-12 text-center text-sm text-caption">
                No published articles in this category yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {articles.map((art, idx) => {
                  const isFirstLead = page === 1 && idx === 0;
                  return (
                    <article
                      key={art._id}
                      className={`bg-white border border-border rounded-lg overflow-hidden flex flex-col justify-between hover:border-brand-border transition-colors ${
                        isFirstLead ? 'sm:col-span-2 lg:col-span-2' : ''
                      }`}
                    >
                      <div>
                        <Link
                          to={`/article/${art.slug}`}
                          className={`block bg-surface ${isFirstLead ? 'h-52' : 'h-44'}`}
                        >
                          {art.featuredImage ? (
                            <img
                              src={art.featuredImage}
                              alt={art.pollId?.question || art.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-brand-light">
                              <ImageIcon className="w-8 h-8" />
                            </div>
                          )}
                        </Link>

                        <div className="p-5 space-y-2">
                          {art.pollId && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/15 text-ink text-[11px] font-semibold">
                              <BarChart3 className="w-3 h-3 text-accent" />
                              Poll
                            </span>
                          )}
                          <Link to={`/article/${art.slug}`} className="block group">
                            <h3
                              className={`font-display font-semibold text-ink group-hover:text-brand line-clamp-2 ${
                                isFirstLead ? 'text-xl' : 'text-base'
                              }`}
                            >
                              {art.pollId?.question || art.title}
                            </h3>
                          </Link>
                          {art.excerpt && (
                            <p className="text-xs text-muted line-clamp-2">{art.excerpt}</p>
                          )}
                        </div>
                      </div>

                      <div className="px-5 py-3 border-t border-border flex items-center justify-between text-xs text-caption">
                        <span>{new Date(art.createdAt).toLocaleDateString()}</span>
                        <Link
                          to={`/article/${art.slug}`}
                          className="font-semibold text-brand hover:underline"
                        >
                          Read →
                        </Link>
                      </div>
                    </article>
                  );
                })}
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
    </PublicLayout>
  );
}
