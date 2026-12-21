import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  Send,
  User,
  Table2,
  Share2,
  Flag,
  MapPin,
  EyeOff,
  Image as ImageIcon,
  FileText,
  Link2,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Play,
} from 'lucide-react';
import BusyLabel from '../components/BusyLabel';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import LazyImage from '../components/LazyImage';
import ShareEmbedModal from '../components/ShareEmbedModal';
import PollAnalyticsSection from '../components/PollAnalyticsSection';
import ModalPortal from '../components/ModalPortal';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import {
  getCardDisplayTitle,
  getFeaturedImageProps,
  getImageFitClass,
} from '../utils/articleDisplay';
import { getPollOptionColor } from '../utils/pollColors';
import {
  formatCloseDateTime,
  isPollInsightsEnabled,
  isPredictionPoll,
} from '../utils/pollPresentation';

function getYouTubeInfo(url) {
  if (!url) return { embedUrl: '', thumbUrl: '' };
  try {
    const parsed = new URL(url);
    let vid = '';
    if (parsed.hostname.includes('youtu.be')) {
      vid = parsed.pathname.slice(1).split('/')[0];
    } else if (parsed.pathname.includes('/shorts/')) {
      vid = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || '';
    } else if (parsed.pathname.includes('/embed/')) {
      vid = parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
    } else {
      vid = parsed.searchParams.get('v') || '';
    }
    return vid
      ? {
        embedUrl: `https://www.youtube.com/embed/${vid}`,
        thumbUrl: `https://img.youtube.com/vi/${vid}/hqdefault.jpg`,
      }
      : { embedUrl: '', thumbUrl: '' };
  } catch {
    return { embedUrl: '', thumbUrl: '' };
  }
}

export default function PublicArticlePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();
  const { addToast } = useToast();

  const [article, setArticle] = useState(null);
  const [poll, setPoll] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [galleryIdx, setGalleryIdx] = useState(0);

  // Voting & Change Vote state
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [voting, setVoting] = useState(false);
  const [editingVote, setEditingVote] = useState(false);
  const [showTabular, setShowTabular] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  // Comment state
  const [commentText, setCommentText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [commentBlockedNotice, setCommentBlockedNotice] = useState(false);

  // Report Abuse modal state
  const [reportTarget, setReportTarget] = useState(null); // { targetType, targetId }
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);

  const fetchPollData = async (pollId) => {
    const p = await api.polls.getPublic(pollId, '', { noTrack: true }).catch(() => null);
    if (p) {
      setPoll(p);
      setSelectedOptionId(p.userVoteOptionId || '');
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    api.articles
      .bySlug(slug)
      .then(async (art) => {
        if (!active) return;
        setArticle(art);

        const [cmts, pollData] = await Promise.all([
          api.moderation.listArticleComments(art._id).catch(() => []),
          art.pollId?._id ? api.polls.getPublic(art.pollId._id).catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;
        setComments(cmts);
        if (pollData) {
          setPoll(pollData);
          if (pollData.userVoteOptionId) {
            setSelectedOptionId(pollData.userVoteOptionId);
          }
        }
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  // Refresh poll & comments when user signs in or out
  useEffect(() => {
    if (poll?._id) {
      fetchPollData(poll._id);
    }
    if (article?._id) {
      api.moderation.listArticleComments(article._id).then(setComments).catch(() => { });
    }
  }, [user?._id, poll?._id]);

  const executeVote = async (optionId, reasonText = '') => {
    if (!poll) return;
    setVoting(true);
    try {
      const updated = await api.polls.vote(poll._id, {
        optionId,
        reason: reasonText,
      });
      setPoll(updated);
      setEditingVote(false);
      setChangeReason('');
      addToast('Vote saved');
      // Refresh comments so "now votes: ..." updates immediately
      if (article?._id) {
        api.moderation.listArticleComments(article._id).then(setComments).catch(() => { });
      }
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setVoting(false);
    }
  };

  // Vote first, sign in after
  const handleVoteSubmit = (e) => {
    e.preventDefault();
    if (!selectedOptionId) return;
    if (!user) {
      openAuthModal(() => executeVote(selectedOptionId, changeReason));
      return;
    }
    executeVote(selectedOptionId, changeReason);
  };

  const executePostComment = async (text, anon) => {
    if (!article) return;
    setPostingComment(true);
    setCommentBlockedNotice(false);
    try {
      const res = await api.moderation.postArticleComment(article._id, {
        content: text,
        isAnonymous: anon,
      });
      setCommentText('');
      if (res.filtered) {
        setCommentBlockedNotice(true);
        addToast('Your comment was flagged/blocked by moderation rules', 'warning');
      } else if (res.comment) {
        setComments((prev) => [res.comment, ...prev]);
        addToast('Comment posted');
      }
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setPostingComment(false);
    }
  };

  const handlePostComment = (e) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    if (!user) {
      openAuthModal(() => executePostComment(trimmed, isAnonymous));
      return;
    }
    executePostComment(trimmed, isAnonymous);
  };

  const handleReportArticleAbuse = () => {
    const targetUrl = `/contact?topic=${encodeURIComponent('Report Abuse')}&articleUrl=${encodeURIComponent(window.location.href)}&articleTitle=${encodeURIComponent(article?.title || '')}`;
    if (!user) {
      addToast('Please sign in to report content', 'warning');
      openAuthModal(() => navigate(targetUrl));
      return;
    }
    navigate(targetUrl);
  };

  const openReportModal = (target) => {
    if (!user) {
      addToast('Please sign in to report content', 'warning');
      openAuthModal(() => setReportTarget(target));
      return;
    }
    setReportTarget(target);
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    if (!reportTarget || !reportReason.trim()) return;
    setReporting(true);
    try {
      await api.moderation.reportAbuse({
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        articleId: article._id,
        reason: reportReason.trim(),
      });
      addToast('Report submitted for review');
      setReportTarget(null);
      setReportReason('');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-7xl mx-auto space-y-8 animate-pulse">
          <div className="h-3.5 w-48 rounded bg-slate-200/80" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-6">
              <div className="space-y-3">
                <div className="h-5 w-24 rounded-full bg-slate-200/80" />
                <div className="h-9 w-full rounded bg-slate-200/80" />
                <div className="h-9 w-2/3 rounded bg-slate-200/80" />
                <div className="h-4 w-5/6 rounded bg-slate-200/70" />
              </div>
              <div className="rounded-2xl bg-slate-200/80 aspect-[16/9] max-h-[380px] w-full" />
              <div className="bg-white border border-border rounded-2xl p-6 space-y-3">
                <div className="h-4 w-full rounded bg-slate-200/70" />
                <div className="h-4 w-11/12 rounded bg-slate-200/70" />
                <div className="h-4 w-4/5 rounded bg-slate-200/70" />
                <div className="h-4 w-9/12 rounded bg-slate-200/70" />
              </div>
            </div>
            <div className="lg:col-span-4 bg-white border border-border rounded-2xl p-6 space-y-4">
              <div className="h-5 w-32 rounded-full bg-slate-200/80" />
              <div className="h-5 w-full rounded bg-slate-200/80" />
              <div className="space-y-2.5">
                <div className="h-11 w-full rounded-lg bg-slate-200/70" />
                <div className="h-11 w-full rounded-lg bg-slate-200/70" />
                <div className="h-11 w-full rounded-lg bg-slate-200/70" />
              </div>
              <div className="h-10 w-full rounded-lg bg-slate-200/80" />
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (notFound || !article) {
    return (
      <PublicLayout>
        <div className="bg-surface border border-border rounded-lg p-12 text-center space-y-3">
          <p className="font-display font-bold text-2xl text-ink">Story not found</p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const hasVoted = Boolean(poll?.userVoteOptionId);
  const isPollClosed =
    poll?.status !== 'Active' ||
    (poll?.votingSettings?.closesAt && new Date() > new Date(poll.votingSettings.closesAt));
  const resultsMode =
    poll?.votingSettings?.resultsVisibility ||
    (poll?.votingSettings?.showResultsImmediately === false ? 'after_close' : 'immediate');
  const resultsTimingUnlocked =
    poll?.resultsVisible !== undefined
      ? poll.resultsVisible
      : resultsMode === 'never'
        ? false
        : resultsMode === 'immediate'
          ? true
          : resultsMode === 'scheduled'
            ? Boolean(
              poll?.votingSettings?.resultsVisibleAt &&
              new Date() >= new Date(poll.votingSettings.resultsVisibleAt)
            )
            : isPollClosed;
  const showVoteForm = poll && !isPollClosed && (!hasVoted || editingVote);
  const canShowResults = poll && (hasVoted || isPollClosed) && resultsTimingUnlocked;
  const ytInfo = getYouTubeInfo(article.youtubeUrl);
  const galleryList = Array.isArray(article.galleryImages)
    ? article.galleryImages.filter(Boolean)
    : [];
  const heroMedia = [];
  const seenImages = new Set();
  if (article.featuredImage) {
    seenImages.add(article.featuredImage);
    heroMedia.push({ type: 'image', src: article.featuredImage, alt: article.title });
  }
  for (const imgUrl of galleryList) {
    if (!seenImages.has(imgUrl)) {
      seenImages.add(imgUrl);
      heroMedia.push({ type: 'image', src: imgUrl, alt: `${article.title} gallery` });
    }
  }
  if (ytInfo.embedUrl) {
    heroMedia.push({ type: 'video', src: ytInfo.embedUrl, thumb: ytInfo.thumbUrl });
  }
  const activeHeroIdx = heroMedia.length > 0 ? galleryIdx % heroMedia.length : 0;
  const activeHeroMedia = heroMedia[activeHeroIdx] || null;
  const insightsAllowed = Boolean(poll && isPollInsightsEnabled(poll));
  const predictionPoll = Boolean(poll && isPredictionPoll(poll));

  const sectionAnchorTabs = (
    <div className="flex flex-wrap items-center gap-5 sm:gap-6 border-b border-border pt-1 text-sm font-medium">
      <a
        href="#article-body"
        className="inline-flex items-center gap-1.5 pb-2.5 border-b-2 border-brand text-brand font-semibold"
      >
        <FileText className="w-4 h-4" />
        Article
      </a>
      <a
        href="#article-comments"
        className="inline-flex items-center gap-1.5 pb-2.5 border-b-2 border-transparent text-muted hover:text-ink transition-colors"
      >
        <MessageSquare className="w-4 h-4" />
        Comments ({comments.length})
      </a>
      {canShowResults && insightsAllowed && (
        <a
          href="#poll-insights"
          className="inline-flex items-center gap-1.5 pb-2.5 border-b-2 border-transparent text-muted hover:text-ink transition-colors"
        >
          <TrendingUp className="w-4 h-4" />
          Insights
        </a>
      )}
      {article.suggestedArticles?.length > 0 && (
        <a
          href="#article-related"
          className="inline-flex items-center gap-1.5 pb-2.5 border-b-2 border-transparent text-muted hover:text-ink transition-colors"
        >
          <Link2 className="w-4 h-4" />
          Related Articles
        </a>
      )}
    </div>
  );

  return (
    <PublicLayout>
      <article className="max-w-7xl mx-auto space-y-6">
        {/* Full-Width Article Header so Poll & Media align on the same line below */}
        <header className="space-y-3 pb-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {article.categoryId && (
              <Link
                to={`/category/${article.categoryId.slug}`}
                className="px-3 py-1 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold"
              >
                {article.categoryId.name}
              </Link>
            )}
            <span className="text-xs text-caption">
              &middot;{' '}
              {new Date(article.createdAt).toLocaleDateString(undefined, {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <button
              type="button"
              onClick={handleReportArticleAbuse}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border text-[11px] font-medium text-caption hover:text-ink hover:border-brand/50 transition-colors"
              title="Report Abuse"
            >
              <Flag className="w-3 h-3" /> Report Abuse
            </button>
          </div>

          <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[42px] text-ink tracking-tight leading-[1.12] w-full">
            {article.title || getCardDisplayTitle({ ...article, pollId: poll || article.pollId })}
          </h1>

          {article.excerpt && (
            <p className="text-base sm:text-lg text-muted leading-relaxed w-full">
              {article.excerpt}
            </p>
          )}
        </header>

        {/* Synced Row: LHS (Hero Media / Lead Body + Tabs) aligned on the same top line as RHS (Poll Card) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LHS */}
          <div className={`${poll ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
            {activeHeroMedia ? (
              <div className="space-y-2.5">
                <div className="relative rounded-2xl overflow-hidden border border-border bg-surface shadow-sm aspect-[16/9] max-h-[420px] w-full">
                  {activeHeroMedia.type === 'video' ? (
                    <iframe
                      src={activeHeroMedia.src}
                      title={`${article.title} video`}
                      className="w-full h-full bg-black"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <LazyImage
                      eager
                      src={activeHeroMedia.src}
                      alt={activeHeroMedia.alt}
                      style={
                        activeHeroMedia.src === article.featuredImage &&
                          article.featuredImageFit === 'cover'
                          ? { objectPosition: article.featuredImagePosition || '50% 50%' }
                          : undefined
                      }
                      className={`w-full h-full ${activeHeroMedia.src === article.featuredImage
                          ? getImageFitClass(article.featuredImageFit || 'cover')
                          : 'object-cover'
                        }`}
                    />
                  )}
                  {heroMedia.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryIdx((i) => (i - 1 + heroMedia.length) % heroMedia.length)
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-ink hover:bg-brand hover:text-white flex items-center justify-center shadow transition-colors"
                        aria-label="Previous media"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setGalleryIdx((i) => (i + 1) % heroMedia.length)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-ink hover:bg-brand hover:text-white flex items-center justify-center shadow transition-colors"
                        aria-label="Next media"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-ink/75 text-white text-xs font-semibold">
                        {activeHeroIdx + 1} / {heroMedia.length}
                      </span>
                    </>
                  )}
                </div>

                {heroMedia.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {heroMedia.map((item, idx) => (
                      <button
                        key={`${item.src}-${idx}`}
                        type="button"
                        onClick={() => setGalleryIdx(idx)}
                        className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all bg-surface ${idx === activeHeroIdx
                            ? 'border-brand'
                            : 'border-transparent opacity-65 hover:opacity-100'
                          }`}
                      >
                        {item.type === 'video' ? (
                          <>
                            <LazyImage
                              src={item.thumb}
                              alt="Video thumbnail"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                              <Play className="w-4 h-4 fill-white" />
                            </span>
                          </>
                        ) : (
                          <LazyImage
                            src={item.src}
                            alt={`Slide ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {sectionAnchorTabs}
              </div>
            ) : (
              <div className="space-y-4">
                {sectionAnchorTabs}
                {article.content && (
                  <section
                    id="article-body"
                    className="relative bg-white/[0.92] backdrop-blur-md border border-border/90 rounded-2xl p-6 shadow-[0_16px_40px_-22px_rgba(0,26,77,0.12),0_6px_18px_-12px_rgba(255,47,117,0.10)] space-y-4"
                  >
                    <div
                      className="prose-article text-ink leading-relaxed text-base"
                      dangerouslySetInnerHTML={{ __html: article.content }}
                    />
                  </section>
                )}
              </div>
            )}
          </div>

          {/* RHS: Reader / Prediction Poll */}
          {poll && (
            <div className="lg:col-span-5 relative lg:sticky lg:top-24">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1.5 rounded-[22px] bg-gradient-to-br from-[#FF2F75]/12 via-[#FD4040]/8 to-[#FF5A00]/12 blur-lg opacity-85"
              />
              <section className="relative bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl p-5 sm:p-6 shadow-[0_18px_42px_-20px_rgba(0,26,77,0.14),0_6px_18px_-10px_rgba(255,47,117,0.08)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  {predictionPoll ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-white text-xs font-semibold bg-[#001A4D]">
                      <BarChart3 className="w-3.5 h-3.5" />
                      Prediction Poll
                    </span>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    {poll.votingSettings?.closesAt && (
                      <span className="inline-flex items-center gap-1 text-xs text-caption">
                        <Clock className="w-3.5 h-3.5" />
                        {isPollClosed ? 'Closed' : 'Closes'}{' '}
                        {formatCloseDateTime(poll.votingSettings.closesAt)}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowShareModal(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-border text-xs font-semibold text-ink hover:border-brand transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5 text-brand" /> Share
                    </button>
                  </div>
                </div>

                <h2 className="font-display font-bold text-lg sm:text-xl text-ink leading-snug">
                  {poll.question}
                </h2>

                {showVoteForm ? (
                  <form onSubmit={handleVoteSubmit} className="space-y-3">
                    <div className="space-y-2">
                      {poll.options.map((opt) => (
                        <label
                          key={opt._id}
                          className={`flex items-center gap-3 px-4 py-3 rounded-full border cursor-pointer transition-all ${selectedOptionId === String(opt._id)
                              ? 'bg-[#FFF0F5] border-brand text-brand-dark shadow-[0_6px_16px_-8px_rgba(255,47,117,0.28)] ring-2 ring-brand/15'
                              : 'bg-white border-border hover:border-brand/50 hover:-translate-y-px hover:shadow-[0_6px_14px_-10px_rgba(0,26,77,0.14)]'
                            }`}
                        >
                          <input
                            type="radio"
                            name="pollOption"
                            value={opt._id}
                            checked={selectedOptionId === String(opt._id)}
                            onChange={() => setSelectedOptionId(String(opt._id))}
                            className="accent-brand w-4 h-4 shrink-0"
                          />
                          <span className="text-sm font-medium text-ink">{opt.text}</span>
                        </label>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={voting || !selectedOptionId}
                        className="px-6 py-2.5 rounded-full bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white shadow-[0_6px_18px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 text-sm font-semibold transition-opacity disabled:opacity-50 disabled:shadow-none"
                      >
                        {voting ? (
                          <BusyLabel>Saving…</BusyLabel>
                        ) : editingVote ? (
                          'Save Updated Vote'
                        ) : (
                          'Submit Vote'
                        )}
                      </button>
                      {editingVote && (
                        <button
                          type="button"
                          onClick={() => { setEditingVote(false); setChangeReason(''); }}
                          className="px-4 py-2.5 rounded-full bg-white border border-border text-sm font-medium text-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3">
                    {canShowResults ? (
                      poll.chartsHidden ? (
                        <div className="space-y-3">
                          <div className="p-4 rounded-md bg-white border border-border flex items-center gap-3 text-sm text-muted">
                            <Lock className="w-4 h-4 text-brand shrink-0" />
                            <span>
                              {poll.votingSettings?.chartsDisabled ? (
                                'Graphical charts are disabled for this poll.'
                              ) : (
                                <>
                                  Graphical results are hidden until at least{' '}
                                  <strong className="text-ink">
                                    {poll.votingSettings?.minVotesToShowCharts}
                                  </strong>{' '}
                                  votes are recorded.
                                </>
                              )}
                            </span>
                          </div>
                          {poll.isAnswerRevealed &&
                            poll.correctAnswerConfig?.correctOptionId &&
                            (() => {
                              const correctOpt = poll.options?.find(
                                (o) =>
                                  String(o._id) ===
                                  String(poll.correctAnswerConfig.correctOptionId)
                              );
                              if (!correctOpt) return null;
                              return (
                                <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-sm">
                                  <span className="inline-flex items-center gap-2 font-semibold text-emerald-900">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    Correct Answer: {correctOpt.text}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase shrink-0">
                                    Verified
                                  </span>
                                </div>
                              );
                            })()}
                        </div>
                      ) : (
                        <>
                          {/* Toggle Graphical vs Tabular Results */}
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setShowTabular((v) => !v)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                            >
                              <Table2 className="w-3.5 h-3.5" />
                              {showTabular ? 'View Graphical Results' : 'View Tabular Results'}
                            </button>
                          </div>

                          {showTabular ? (
                            <div className="bg-white border border-border rounded-md overflow-hidden">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-surface border-b border-border text-caption uppercase">
                                  <tr>
                                    <th className="py-2.5 px-4">Option</th>
                                    <th className="py-2.5 px-4 text-right">Share</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {poll.options.map((opt, idx) => {
                                    const votes = opt.votes || 0;
                                    const pct =
                                      poll.totalVotes > 0
                                        ? Math.round((votes / poll.totalVotes) * 100)
                                        : 0;
                                    const isUserChoice = String(opt._id) === poll.userVoteOptionId;
                                    const isCorrect =
                                      Boolean(poll.isAnswerRevealed) &&
                                      String(opt._id) ===
                                      String(poll.correctAnswerConfig?.correctOptionId);
                                    const color = getPollOptionColor(idx, { isCorrect });
                                    return (
                                      <tr key={opt._id} className={isCorrect ? 'bg-emerald-50/70' : ''}>
                                        <td className="py-2.5 px-4 font-medium text-ink">
                                          <span className="inline-flex items-center gap-2 flex-wrap">
                                            <span
                                              className="w-2.5 h-2.5 rounded-full shrink-0"
                                              style={{ backgroundColor: color }}
                                            />
                                            <span className={isCorrect ? 'font-semibold text-emerald-800' : ''}>
                                              {opt.text}
                                            </span>
                                            {isUserChoice && (
                                              <span className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-semibold">
                                                Your Vote
                                              </span>
                                            )}
                                            {isCorrect && (
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-semibold">
                                                <CheckCircle2 className="w-3 h-3" /> Correct Answer
                                              </span>
                                            )}
                                          </span>
                                        </td>
                                        <td className="py-2.5 px-4 text-right font-semibold text-ink">
                                          {pct}%
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {poll.options.map((opt, idx) => {
                                const votes = opt.votes || 0;
                                const pct =
                                  poll.totalVotes > 0
                                    ? Math.round((votes / poll.totalVotes) * 100)
                                    : 0;
                                const isUserChoice = String(opt._id) === poll.userVoteOptionId;
                                const isCorrect =
                                  Boolean(poll.isAnswerRevealed) &&
                                  String(opt._id) === String(poll.correctAnswerConfig?.correctOptionId);
                                const color = getPollOptionColor(idx, { isCorrect });
                                return (
                                  <div
                                    key={opt._id}
                                    className={`p-3 rounded-md border ${isCorrect
                                        ? 'border-emerald-400 bg-emerald-50/75'
                                        : isUserChoice
                                          ? 'border-brand-border bg-white'
                                          : 'border-border bg-white'
                                      }`}
                                  >
                                    <div className="flex items-center justify-between text-sm mb-1.5">
                                      <span className="font-medium text-ink flex items-center gap-2 flex-wrap">
                                        <span
                                          className="w-2.5 h-2.5 rounded-full shrink-0"
                                          style={{ backgroundColor: color }}
                                        />
                                        <span className={isCorrect ? 'font-semibold text-emerald-800' : ''}>
                                          {opt.text}
                                        </span>
                                        {isUserChoice && (
                                          <span className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-semibold">
                                            Your Vote
                                          </span>
                                        )}
                                        {isCorrect && (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-semibold">
                                            <CheckCircle2 className="w-3 h-3" /> Correct Answer
                                          </span>
                                        )}
                                      </span>
                                      <span className={`text-xs font-semibold ${isCorrect ? 'text-emerald-800' : 'text-ink'}`}>
                                        {pct}%
                                      </span>
                                    </div>
                                    <div className={`w-full h-2 rounded-full overflow-hidden ${isCorrect ? 'bg-emerald-100' : 'bg-surface'}`}>
                                      <div
                                        className="h-full rounded-full transition-all"
                                        style={{
                                          width: `${pct}%`,
                                          backgroundColor: color,
                                        }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )
                    ) : (
                      <div className="p-4 rounded-md bg-white border border-border flex items-center gap-3 text-sm text-muted">
                        <Clock className="w-4 h-4 text-brand shrink-0" />
                        <span>
                          {resultsMode === 'never'
                            ? hasVoted
                              ? 'Thank you for voting! Results for this poll are kept private.'
                              : 'This poll is closed. Results are kept private.'
                            : resultsMode === 'scheduled' && poll.votingSettings?.resultsVisibleAt
                              ? `Thank you for voting! Results will be shown on ${new Date(
                                poll.votingSettings.resultsVisibleAt
                              ).toLocaleString()}.`
                              : poll.votingSettings?.closesAt
                                ? `Thank you for voting! Results will be displayed after the poll closes on ${new Date(
                                  poll.votingSettings.closesAt
                                ).toLocaleString()}.`
                                : 'Thank you for voting! Results will be displayed once the poll closes.'}
                        </span>
                      </div>
                    )}

                    {hasVoted && poll.votingSettings?.allowEditVote && !isPollClosed && (
                      <button
                        type="button"
                        onClick={() => setEditingVote(true)}
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        Change my vote
                      </button>
                    )}
                  </div>
                )}

                {insightsAllowed && (
                  canShowResults ? (
                    <a
                      href="#poll-insights"
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-brand-wash/70 border border-brand-border hover:border-brand transition-colors group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-brand text-white flex items-center justify-center shrink-0">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink">
                            Poll Insights Available
                          </p>
                          <p className="text-[11px] text-muted truncate">
                            View trend lines, switch flow &amp; event timeline below
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-brand group-hover:translate-y-0.5 transition-transform shrink-0">
                        View ↓
                      </span>
                    </a>
                  ) : (
                    resultsTimingUnlocked &&
                    !poll?.chartsHidden && (
                      <div className="flex items-center gap-2.5 p-3 rounded-xl bg-brand-wash/40 border border-brand-border/70">
                        <div className="w-8 h-8 rounded-lg bg-brand-wash text-brand flex items-center justify-center shrink-0">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink">
                            Vote to unlock Poll Insights
                          </p>
                          <p className="text-[11px] text-muted truncate">
                            Trend lines, switch flow &amp; event timeline appear after voting
                          </p>
                        </div>
                      </div>
                    )
                  )
                )}
              </section>
            </div>
          )}
        </div>

        {/* Article Body & Comments with soft ambient background glares */}
        <div className="relative space-y-8">
          <div aria-hidden="true" className="pointer-events-none absolute -inset-x-12 -inset-y-8 z-0 overflow-visible">
            <div className="absolute -top-8 -left-16 w-80 sm:w-[420px] h-72 sm:h-[340px] rounded-full bg-[#FF2F75]/[0.11] blur-3xl" />
            <div className="absolute top-1/3 -right-16 w-80 sm:w-[440px] h-72 sm:h-[360px] rounded-full bg-gradient-to-br from-[#FD4040]/[0.10] to-[#FF5A00]/[0.08] blur-3xl" />
            <div className="absolute -bottom-10 left-1/4 w-72 sm:w-[400px] h-64 sm:h-[300px] rounded-full bg-gradient-to-r from-[#FF2F75]/[0.08] via-[#001A4D]/[0.045] to-[#FD4040]/[0.08] blur-3xl" />
          </div>

          {/* Article Body (when media carousel is present above) */}
          {activeHeroMedia && article.content && (
            <div className="relative z-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-[20px] bg-gradient-to-r from-[#FF2F75]/10 via-transparent to-[#FD4040]/10 blur-lg opacity-75"
              />
              <section
                id="article-body"
                className="relative bg-white/[0.92] backdrop-blur-md border border-border/90 rounded-2xl p-6 shadow-[0_16px_40px_-22px_rgba(0,26,77,0.12),0_6px_18px_-12px_rgba(255,47,117,0.10)] space-y-4"
              >
                <div
                  className="prose-article text-ink leading-relaxed text-base"
                  dangerouslySetInnerHTML={{ __html: article.content }}
                />
              </section>
            </div>
          )}

          {/* 5.6 Comments (below poll option) */}
          <div className="relative z-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-[20px] bg-gradient-to-br from-[#FD4040]/10 via-transparent to-[#FF2F75]/10 blur-lg opacity-75"
            />
            <section
              id="article-comments"
              className="relative bg-white/[0.92] backdrop-blur-md border border-border/90 rounded-2xl p-4 sm:p-6 shadow-[0_16px_40px_-22px_rgba(0,26,77,0.12),0_6px_18px_-12px_rgba(255,47,117,0.10)] space-y-5"
            >
              <h2 className="font-display font-semibold text-xl text-ink flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-brand" />
                Comments ({comments.length})
              </h2>

              {commentBlockedNotice && (
                <div className="p-4 rounded-md bg-accent/15 border border-accent/40 text-sm text-ink">
                  <strong className="font-semibold">Comment Blocked:</strong> Your comment was flagged and blocked because it contains prohibited words under our community moderation rules.
                </div>
              )}

              <form onSubmit={handlePostComment} className="bg-surface border border-border rounded-md p-3.5 sm:p-4 space-y-3">
                <textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    user
                      ? 'Share your perspective…'
                      : 'Write your comment (you will be asked to sign in to post)…'
                  }
                  className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm sm:text-base text-ink placeholder:text-caption focus:outline-none focus:border-brand resize-y"
                />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="accent-brand"
                    />
                    <EyeOff className="w-3.5 h-3.5" />
                    Post anonymously (hides your name, keeps your vote badge)
                  </label>

                  <button
                    type="submit"
                    disabled={postingComment || !commentText.trim()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-sm sm:text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {postingComment ? (
                      <BusyLabel>Posting…</BusyLabel>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        {user ? 'Post Comment' : 'Sign In & Post'}
                      </>
                    )}
                  </button>
                </div>
              </form>

              {comments.length === 0 ? (
                <p className="text-sm text-caption text-center py-4">
                  Be the first to comment on this story.
                </p>
              ) : (
                <div className="divide-y divide-border border border-border rounded-md">
                  {comments.map((c) => (
                    <div key={c._id} className="p-4 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold text-ink">
                            <User className="w-3.5 h-3.5 text-brand" />
                            {c.authorName}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[10px] font-semibold">
                            {c.votedOptionTextAtPost || 'Not voted'}
                          </span>
                          {c.currentVotedOptionText && (
                            <span className="text-[11px] text-caption italic">
                              (now votes: {c.currentVotedOptionText})
                            </span>
                          )}
                          <span className="text-caption">
                            {new Date(c.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        {!c.isOwnComment && (
                          <button
                            type="button"
                            onClick={() => openReportModal({ targetType: 'comment', targetId: c._id })}
                            className="inline-flex items-center gap-1 text-[11px] text-caption hover:text-ink"
                          >
                            <Flag className="w-3 h-3" /> Report
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-ink leading-relaxed">{c.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Poll Analytics & Insights (only shown when insights enabled & after voting/close) */}
        {canShowResults && insightsAllowed && (
          <PollAnalyticsSection pollId={poll._id} refreshKey={poll.totalVotes ?? 0} />
        )}

        {/* Tags */}
        {article.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {article.tags.map((t) => (
              <span
                key={t}
                className="px-3 py-1 rounded-full bg-surface border border-border text-xs font-medium text-muted"
              >
                #{t}
              </span>
            ))}
          </div>
        )}

        {/* 5.3 Suggested Articles based on tags */}
        {article.suggestedArticles?.length > 0 && (
          <section id="article-related" className="space-y-3 pt-4 border-t border-border">
            <h2 className="font-display font-bold text-lg text-ink">Suggested Articles</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {article.suggestedArticles.map((sug) => (
                <Link
                  key={sug._id}
                  to={`/article/${sug.slug}`}
                  className="rounded-xl bg-white border border-border hover:border-brand transition-colors overflow-hidden flex flex-col justify-between group"
                >
                  <div className="h-36 bg-surface overflow-hidden">
                    {sug.featuredImage ? (
                      <LazyImage
                        src={sug.featuredImage}
                        alt={sug.title}
                        style={{ objectPosition: getFeaturedImageProps(sug).objectPosition }}
                        className={`w-full h-full ${getFeaturedImageProps(sug).fitClass} group-hover:scale-105 transition-transform duration-300`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-brand-light">
                        <ImageIcon className="w-7 h-7" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex flex-col justify-between gap-2 flex-1">
                    <div>
                      {sug.categoryId && (
                        <span className="text-[11px] font-semibold text-brand">
                          {sug.categoryId.name}
                        </span>
                      )}
                      <h3 className="font-display font-semibold text-sm text-ink mt-0.5 line-clamp-3 group-hover:text-brand transition-colors">
                        {sug.title}
                      </h3>
                    </div>
                    <span className="text-xs text-caption">
                      {new Date(sug.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>

      {/* Share & Embed Modal */}
      <ShareEmbedModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        poll={poll}
        articleUrl={window.location.href}
        articleTitle={article.title}
        bannerImage={article.shareImage || article.featuredImage || article.heroImage || ''}
        availableImages={[
          article.shareImage ? { label: 'Share Image', url: article.shareImage } : null,
          article.featuredImage
            ? { label: 'Featured Image', url: article.featuredImage }
            : article.heroImage
              ? { label: 'Featured Image', url: article.heroImage }
              : null,
          ...(article.galleryImages || []).map((url, idx) => ({
            label: `Gallery ${idx + 1}`,
            url,
          })),
        ].filter(Boolean)}
      />

      {/* Report Abuse Modal */}
      {reportTarget && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-lg max-w-md w-full p-6 space-y-4">
              <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <Flag className="w-4 h-4 text-accent" />
                Report Abuse
              </h3>
              <form onSubmit={handleReportSubmit} className="space-y-3">
                <textarea
                  rows={3}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe why you are reporting this content…"
                  required
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand resize-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => { setReportTarget(null); setReportReason(''); }}
                    className="px-4 py-2 rounded-md bg-surface text-xs font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reporting || !reportReason.trim()}
                    className="px-4 py-2 rounded-md bg-brand text-white text-xs font-semibold hover:bg-brand-dark disabled:opacity-50"
                  >
                    {reporting ? <BusyLabel>Submitting…</BusyLabel> : 'Submit Report'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </PublicLayout>
  );
}
