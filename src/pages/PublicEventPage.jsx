import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  BarChart3,
  Lock,
  ChevronDown,
  ChevronUp,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { api } from '../api/client';
import PublicLayout from '../components/PublicLayout';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';

function EventPollCard({ initialPoll, onVoted }) {
  const { user, openAuthModal } = useAuth();
  const { addToast } = useToast();
  const [poll, setPoll] = useState(initialPoll);
  const [selectedId, setSelectedId] = useState(initialPoll.userVoteOptionId || '');
  const [voting, setVoting] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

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
  const linkedArticles =
    poll.linkedArticles?.length > 0
      ? poll.linkedArticles
      : poll.linkedArticle
      ? [poll.linkedArticle]
      : [];

  return (
    <div className="bg-white border border-border rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {poll.category ? (
              <Link
                to={`/category/${poll.category.slug}`}
                className="px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold hover:underline"
              >
                {poll.category.name}
              </Link>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border text-xs font-semibold text-muted">
                General
              </span>
            )}
            <span className="px-2 py-0.5 rounded-full bg-surface text-[11px] font-medium text-caption">
              {poll.status}
            </span>
          </div>
          <BarChart3 className="w-4 h-4 text-brand" />
        </div>

        <h2 className="font-display font-bold text-lg text-ink leading-snug">
          {poll.question}
        </h2>

        {!hasVoted && !isClosed ? (
          <form onSubmit={handleVote} className="space-y-2.5">
            {poll.options?.map((opt) => (
              <label
                key={opt._id}
                className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors ${
                  selectedId === String(opt._id)
                    ? 'bg-brand-wash border-brand'
                    : 'bg-surface border-border hover:border-brand-border'
                }`}
              >
                <input
                  type="radio"
                  name={`ev-poll-${poll._id}`}
                  value={opt._id}
                  checked={selectedId === String(opt._id)}
                  onChange={() => setSelectedId(String(opt._id))}
                  className="accent-brand"
                />
                <span className="text-sm font-medium text-ink">{opt.text}</span>
              </label>
            ))}

            <button
              type="submit"
              disabled={voting || !selectedId}
              className="w-full py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {voting ? 'Submitting…' : 'Submit Vote'}
            </button>
          </form>
        ) : poll.chartsHidden ? (
          <div className="p-3.5 rounded-md bg-surface border border-border flex items-center gap-2 text-xs text-muted">
            <Lock className="w-4 h-4 text-brand shrink-0" />
            <span>
              Results hidden until {poll.votingSettings?.minVotesToShowCharts} votes are reached.
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            {poll.options?.map((opt, idx) => {
              const pct = opt.percentage ?? 0;
              const barColor =
                idx === 0 ? 'bg-brand' : idx === 1 ? 'bg-accent' : 'bg-brand-light';
              return (
                <div key={opt._id} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-ink">
                    <span>{opt.text}</span>
                    <span className="font-semibold">{pct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <p className="text-[11px] text-caption pt-1">
              Total votes: {poll.totalVotes ?? 0} · Non-scientific poll
            </p>
          </div>
        )}
      </div>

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
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    api.events
      .bySlug(slug)
      .then(setEvent)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug, user?._id]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="bg-surface border border-border rounded-lg p-12 text-center text-sm text-caption">
          Loading event…
        </div>
      </PublicLayout>
    );
  }

  if (notFound || !event) {
    return (
      <PublicLayout>
        <div className="bg-surface border border-border rounded-lg p-12 text-center space-y-3">
          <p className="font-display font-bold text-2xl text-ink">Event not found</p>
          <Link
            to="/"
            className="inline-block px-4 py-2 rounded-md bg-brand text-white text-sm font-semibold"
          >
            Back to Home
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const startStr = new Date(event.eventDate).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const endStr = event.endDate
    ? new Date(event.endDate).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;
  const timeStr =
    event.hasTime !== false
      ? new Date(event.eventDate).toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
        })
      : null;

  return (
    <PublicLayout>
      <div className="space-y-8">
        {/* Event Hero (with optional Custom Title & Hero Image) */}
        <section className="bg-brand-wash border border-brand-border rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
          <div
            className={`${
              event.heroImage ? 'lg:col-span-7' : 'lg:col-span-12'
            } p-6 sm:p-8 space-y-4`}
          >
            <div className="flex flex-wrap items-center gap-2">
              {event.categoryIds?.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className="px-3 py-1 rounded-full bg-white text-brand-dark text-xs font-semibold hover:underline"
                >
                  {cat.name}
                </Link>
              ))}
            </div>

            <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink tracking-tight">
              {event.customTitle || event.name}
            </h1>

            {event.description && (
              <p className="text-sm sm:text-base text-muted max-w-3xl leading-relaxed">
                {event.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-ink pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-brand" />
                {startStr}
                {endStr ? ` → ${endStr}` : ''}
              </span>
              {timeStr && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-brand" />
                  {timeStr}
                </span>
              )}
            </div>
          </div>

          {event.heroImage && (
            <div className="lg:col-span-5 h-56 sm:h-72 bg-white/40">
              <img
                src={event.heroImage}
                alt={event.customTitle || event.name}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </section>

        {/* Associated Polls */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-ink">
              Event Polls ({event.polls?.length || 0})
            </h2>
          </div>

          {!event.polls || event.polls.length === 0 ? (
            <div className="bg-surface border border-border rounded-lg p-10 text-center text-sm text-caption">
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
