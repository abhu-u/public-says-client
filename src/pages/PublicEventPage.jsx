import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  BarChart3,
  Lock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  ArrowRight,
  TrendingUp,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import BusyLabel from '../components/BusyLabel';
import PublicLayout from '../components/PublicLayout';
import LazyImage from '../components/LazyImage';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import PollAnalyticsSection from '../components/PollAnalyticsSection';
import ModalPortal from '../components/ModalPortal';
import { getPollOptionColor } from '../utils/pollColors';
import {
  formatCloseDateTime,
  isPollInsightsEnabled,
  isPredictionPoll,
} from '../utils/pollPresentation';

function EventPollCard({ initialPoll, onVoted }) {
  const { user, openAuthModal } = useAuth();
  const { addToast } = useToast();
  const [poll, setPoll] = useState(initialPoll);
  const [selectedId, setSelectedId] = useState(initialPoll.userVoteOptionId || '');
  const [voting, setVoting] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);

  useEffect(() => {
    setPoll(initialPoll);
    if (initialPoll.userVoteOptionId) setSelectedId(initialPoll.userVoteOptionId);
  }, [initialPoll]);

  const submitVote = async (optionId) => {
    setVoting(true);
    try {
      const updated = await api.polls.vote(poll._id, { optionId });
      const total = updated.totalVotes ?? 0;
      const merged = {
        ...poll,
        totalVotes: total,
        resultsVisible: updated.resultsVisible,
        resultsHidden: updated.resultsHidden,
        chartsVisible: updated.chartsVisible,
        chartsHidden: updated.chartsHidden,
        userVoteOptionId: updated.userVoteOptionId,
        options: (updated.options || []).map((o) => ({
          ...o,
          percentage: total > 0 ? Math.round(((o.votes || 0) / total) * 100) : 0,
        })),
      };
      setPoll(merged);
      if (onVoted) onVoted(merged);
      addToast('Vote saved');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setVoting(false);
    }
  };

  const handleVote = (e) => {
    e.preventDefault();
    if (!selectedId) return;
    if (!user) {
      openAuthModal(() => submitVote(selectedId));
      return;
    }
    submitVote(selectedId);
  };

  const hasVoted = Boolean(poll.userVoteOptionId);
  const isClosed =
    poll.status !== 'Active' ||
    (poll.votingSettings?.closesAt && new Date() > new Date(poll.votingSettings.closesAt));
  const insightsEnabled = isPollInsightsEnabled(poll);
  const canShowInsights = (hasVoted || isClosed) && insightsEnabled;
  const predictionPoll = isPredictionPoll(poll);
  const linkedArticles =
    poll.linkedArticles?.length > 0
      ? poll.linkedArticles
      : poll.linkedArticle
      ? [poll.linkedArticle]
      : [];

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-border/90 rounded-2xl p-5 sm:p-6 shadow-[0_8px_28px_-16px_rgba(0,26,77,0.08)] flex flex-col justify-between gap-4">
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {poll.category ? (
              <Link
                to={`/category/${poll.category.slug}`}
                className="px-2.5 py-0.5 rounded-full bg-brand-wash border border-brand-border/70 text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
              >
                {poll.category.name}
              </Link>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border text-xs font-semibold text-muted">
                General
              </span>
            )}
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                predictionPoll
                  ? 'bg-[#001A4D] text-white'
                  : 'bg-brand-wash border border-brand-border/70 text-brand-dark'
              }`}
            >
              {predictionPoll ? 'Prediction Poll' : 'Reader Poll'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border/70 text-[11px] font-medium text-caption">
              {poll.status}
            </span>
          </div>
          {poll.votingSettings?.closesAt ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-caption">
              <Clock className="w-3 h-3" />
              {isClosed ? 'Closed' : 'Closes'} {formatCloseDateTime(poll.votingSettings.closesAt)}
            </span>
          ) : (
            <BarChart3 className="w-4 h-4 text-brand" />
          )}
        </div>

        <h2 className="font-display font-bold text-lg text-ink leading-snug">
          {poll.question}
        </h2>

        {!hasVoted && !isClosed ? (
          <form onSubmit={handleVote} className="space-y-2.5">
            <div className="space-y-2">
              {poll.options?.map((opt) => {
                const isChecked = selectedId === String(opt._id);
                return (
                  <label
                    key={opt._id}
                    className={`group/opt flex items-center gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all ${
                      isChecked
                        ? 'bg-[#FFF0F5] border-brand text-brand-dark shadow-[0_6px_16px_-8px_rgba(255,47,117,0.28)] ring-2 ring-brand/15'
                        : 'bg-white border-border/80 text-ink hover:bg-white hover:border-brand/55 hover:-translate-y-px hover:shadow-[0_6px_14px_-10px_rgba(0,26,77,0.14)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`ev-poll-${poll._id}`}
                      value={opt._id}
                      checked={isChecked}
                      onChange={() => setSelectedId(String(opt._id))}
                      className="sr-only"
                    />
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'border-brand bg-brand'
                          : 'border-caption/40 bg-white group-hover/opt:border-brand'
                      }`}
                    >
                      {isChecked && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <span className="text-sm font-medium">{opt.text}</span>
                  </label>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={voting || !selectedId}
              className="w-full py-2.5 rounded-full bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-sm font-semibold shadow-[0_6px_18px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 transition-opacity disabled:opacity-45 disabled:shadow-none"
            >
              {voting ? <BusyLabel>Submitting…</BusyLabel> : 'Submit Vote'}
            </button>
          </form>
        ) : poll.resultsHidden ? (
          <div className="p-3.5 rounded-md bg-surface border border-border flex items-center gap-2 text-xs text-muted">
            <Clock className="w-4 h-4 text-brand shrink-0" />
            <span>
              {poll.votingSettings?.resultsVisibility === 'never'
                ? 'Results for this poll are kept private.'
                : poll.votingSettings?.resultsVisibility === 'scheduled' &&
                    poll.votingSettings?.resultsVisibleAt
                  ? `Vote saved! Results will be shown on ${new Date(
                      poll.votingSettings.resultsVisibleAt
                    ).toLocaleString()}.`
                  : 'Vote saved! Results will be displayed once the poll closes.'}
            </span>
          </div>
        ) : poll.chartsHidden ? (
          <div className="space-y-2.5">
            <div className="p-3.5 rounded-md bg-surface border border-border flex items-center gap-2 text-xs text-muted">
              <Lock className="w-4 h-4 text-brand shrink-0" />
              <span>
                {poll.votingSettings?.chartsDisabled
                  ? 'Graphical results are disabled for this poll.'
                  : `Results hidden until ${poll.votingSettings?.minVotesToShowCharts} votes are reached.`}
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
                  <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      Correct Answer: {correctOpt.text}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-bold uppercase shrink-0">
                      Correct Answer
                    </span>
                  </div>
                );
              })()}
          </div>
        ) : (
          <div className="space-y-2.5">
            {poll.options?.map((opt, idx) => {
              const pct = opt.percentage ?? 0;
              const isCorrect =
                Boolean(poll.isAnswerRevealed) &&
                String(opt._id) ===
                  String(poll.correctAnswerConfig?.correctOptionId);
              const color = getPollOptionColor(idx, { isCorrect });
              return (
                <div
                  key={opt._id}
                  className={`space-y-1.5 rounded-lg p-2.5 border ${
                    isCorrect
                      ? 'bg-emerald-50/75 border-emerald-400'
                      : 'bg-white border-border/70'
                  }`}
                >
                  <div className="flex justify-between items-center gap-2 text-xs font-medium text-ink">
                    <span className="inline-flex items-center gap-1.5 flex-wrap min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className={isCorrect ? 'font-semibold text-emerald-800' : ''}>
                        {opt.text}
                      </span>
                      {isCorrect && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-semibold shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          Correct Answer
                        </span>
                      )}
                    </span>
                    <span className={`font-semibold shrink-0 ${isCorrect ? 'text-emerald-800' : ''}`}>
                      {pct}%
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isCorrect ? 'bg-emerald-100' : 'bg-surface'}`}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(pct, 4)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Poll Insights trigger / unlock hint */}
        {canShowInsights ? (
          <button
            type="button"
            onClick={() => setInsightsOpen(true)}
            className="w-full flex items-center justify-between gap-3 p-3 rounded-lg bg-brand-wash/75 border border-brand-border hover:border-brand transition-colors text-left group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-brand text-white flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">View Poll Insights</p>
                <p className="text-[11px] text-muted truncate">
                  Trend lines, switch flow &amp; event timeline
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-brand shrink-0">Open &rarr;</span>
          </button>
        ) : (
          !hasVoted &&
          !isClosed &&
          insightsEnabled && (
            <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-brand-wash/40 border border-brand-border/70">
              <TrendingUp className="w-4 h-4 text-brand shrink-0" />
              <p className="text-[11px] text-muted">
                Vote above to unlock <strong className="text-ink">Poll Insights</strong> (trends, switch flow &amp; event markers)
              </p>
            </div>
          )
        )}
      </div>

      {/* Poll Insights Modal */}
      {insightsOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
            <div className="bg-surface border border-border rounded-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
              <div className="sticky top-0 z-10 bg-white border-b border-border px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                    Poll Insights
                  </p>
                  <h3 className="font-display font-bold text-base sm:text-lg text-ink truncate">
                    {poll.question}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInsightsOpen(false)}
                  className="p-2 rounded-md text-muted hover:text-ink hover:bg-surface transition-colors shrink-0"
                  aria-label="Close insights"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 sm:p-6">
                <PollAnalyticsSection pollId={poll._id} refreshKey={poll.totalVotes ?? 0} />
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Expandable View Details Dropdown for Linked Articles */}
      {linkedArticles.length > 0 && (
        <div className="pt-3 border-t border-border space-y-2.5">
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-semibold text-brand hover:text-brand-dark transition-colors"
          >
            <span>
              View Details ({linkedArticles.length} linked article
              {linkedArticles.length === 1 ? '' : 's'})
            </span>
            {detailsOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {detailsOpen && (
            <div className="bg-surface border border-border rounded-md divide-y divide-border">
              {linkedArticles.map((art) => (
                <Link
                  key={art._id}
                  to={`/article/${art.slug}`}
                  className="p-3 flex items-center justify-between gap-2.5 hover:bg-brand-wash/40 transition-colors group"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-brand shrink-0" />
                    <span className="text-xs font-semibold text-ink group-hover:text-brand truncate">
                      {art.title}
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-caption group-hover:text-brand shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PublicEventPage() {
  const { slug } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const prevUserIdRef = useRef(undefined);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    api.events
      .bySlug(slug)
      .then((data) => {
        if (active) setEvent(data);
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

  useEffect(() => {
    if (authLoading) return;
    const currentId = user?._id || null;
    if (prevUserIdRef.current === undefined) {
      prevUserIdRef.current = currentId;
      return;
    }
    if (prevUserIdRef.current !== currentId) {
      prevUserIdRef.current = currentId;
      let active = true;
      api.events
        .bySlug(slug, { noTrack: true })
        .then((data) => {
          if (active) setEvent(data);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
  }, [authLoading, user?._id, slug]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="space-y-8 animate-pulse">
          <div className="bg-white/95 border border-border/90 rounded-2xl p-5 sm:p-7 shadow-[0_18px_42px_-22px_rgba(0,26,77,0.14)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex gap-2">
                <div className="h-5 w-24 rounded-full bg-white/80" />
                <div className="h-5 w-20 rounded-full bg-white/70" />
              </div>
              <div className="h-9 w-3/4 rounded bg-[#E4E8F2]/80" />
              <div className="h-4 w-full rounded bg-[#E4E8F2]/60" />
              <div className="h-4 w-2/3 rounded bg-[#E4E8F2]/60" />
              <div className="flex gap-2 pt-1">
                <div className="h-7 w-36 rounded-full bg-white/80" />
                <div className="h-7 w-24 rounded-full bg-white/80" />
              </div>
            </div>
            <div className="lg:col-span-5 aspect-[16/10] rounded-2xl bg-[#E4E8F2]/80" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white/95 border border-border/90 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="h-5 w-20 rounded-full bg-[#E4E8F2]/80" />
                <div className="h-6 w-full rounded bg-[#E4E8F2]/80" />
                <div className="space-y-2">
                  <div className="h-10 w-full rounded-xl bg-[#E4E8F2]/60" />
                  <div className="h-10 w-full rounded-xl bg-[#E4E8F2]/60" />
                  <div className="h-10 w-full rounded-xl bg-[#E4E8F2]/60" />
                </div>
                <div className="h-10 w-full rounded-full bg-[#E4E8F2]/80" />
              </div>
            ))}
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (notFound || !event) {
    return (
      <PublicLayout>
        <div className="bg-white/95 border border-border rounded-2xl p-12 text-center space-y-3 shadow-sm">
          <p className="font-display font-bold text-2xl text-ink">Event not found</p>
          <Link
            to="/"
            className="inline-block px-5 py-2 rounded-full bg-brand text-white text-sm font-semibold"
          >
            Back to Home
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const startDateObj = new Date(event.eventDate);
  const endDateObj = event.endDate ? new Date(event.endDate) : null;
  const startStr = startDateObj.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const isSameCalendarDay =
    endDateObj &&
    startDateObj.getFullYear() === endDateObj.getFullYear() &&
    startDateObj.getMonth() === endDateObj.getMonth() &&
    startDateObj.getDate() === endDateObj.getDate();
  const endStr =
    endDateObj && !isSameCalendarDay
      ? endDateObj.toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : null;
  const timeStr =
    event.hasTime !== false
      ? startDateObj.toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
        })
      : null;

  return (
    <PublicLayout>
      <div className="space-y-8">
        {/* Event Hero */}
        <section className="relative overflow-hidden bg-white/95 backdrop-blur-md border border-border/90 rounded-2xl p-5 sm:p-7 shadow-[0_18px_42px_-22px_rgba(0,26,77,0.14),0_4px_14px_-6px_rgba(0,26,77,0.06)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div
              className={`${
                event.heroImage ? 'lg:col-span-7' : 'lg:col-span-12'
              } space-y-4`}
            >
              {event.categoryIds?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {event.categoryIds.map((cat) => (
                    <Link
                      key={cat._id}
                      to={`/category/${cat.slug}`}
                      className="px-3 py-1 rounded-full bg-brand-wash border border-brand-border/80 text-brand-dark text-xs font-semibold hover:bg-brand hover:border-brand hover:text-white transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}

              <h1 className="font-display font-bold text-2xl sm:text-4xl text-ink tracking-tight leading-tight">
                {event.customTitle || event.name}
              </h1>

              {event.description && (
                <p className="text-sm sm:text-base text-muted max-w-3xl leading-relaxed">
                  {event.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-ink pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-brand-border/80 shadow-sm">
                  <Calendar className="w-3.5 h-3.5 text-brand" />
                  {startStr}
                  {endStr ? ` → ${endStr}` : ''}
                </span>
                {timeStr && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-brand-border/80 shadow-sm">
                    <Clock className="w-3.5 h-3.5 text-brand" />
                    {timeStr}
                  </span>
                )}
              </div>
            </div>

            {event.heroImage && (
              <div className="lg:col-span-5">
                <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden bg-white ring-1 ring-brand-border/70 shadow-md">
                  <LazyImage
                    eager
                    src={event.heroImage}
                    alt={event.customTitle || event.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Associated Polls */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-brand to-accent shrink-0" />
              <h2 className="font-display font-bold text-xl sm:text-2xl text-ink">
                Event Polls ({event.polls?.length || 0})
              </h2>
            </div>
          </div>

          {!event.polls || event.polls.length === 0 ? (
            <div className="bg-white/90 border border-border rounded-2xl p-10 text-center text-sm text-caption shadow-sm">
              No polls are linked to this event yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {event.polls.map((poll) => (
                <EventPollCard key={poll._id} initialPoll={poll} />
              ))}
            </div>
          )}
        </section>
      </div>
    </PublicLayout>
  );
}
