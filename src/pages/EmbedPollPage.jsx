import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import BrandLogo from '../components/BrandLogo';
import BusyLabel from '../components/BusyLabel';
import { getPollOptionColor } from '../utils/pollColors';
import { formatCloseDateTime, isPredictionPoll } from '../utils/pollPresentation';

export default function EmbedPollPage() {
  const { id } = useParams();
  const { user, openAuthModal } = useAuth();
  const { addToast } = useToast();
  const [poll, setPoll] = useState(null);
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [voting, setVoting] = useState(false);

  useEffect(() => {
    api.polls
      .getPublic(id)
      .then((p) => {
        setPoll(p);
        if (p.userVoteOptionId) setSelectedOptionId(p.userVoteOptionId);
      })
      .catch(() => {});
  }, [id, user]);

  const submitVote = async (optionId) => {
    setVoting(true);
    try {
      const updated = await api.polls.vote(poll._id, { optionId });
      setPoll(updated);
      addToast('Vote saved');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setVoting(false);
    }
  };

  const handleVote = (e) => {
    e.preventDefault();
    if (!selectedOptionId) return;
    if (!user) {
      openAuthModal(() => submitVote(selectedOptionId));
      return;
    }
    submitVote(selectedOptionId);
  };

  if (!poll) {
    return <div className="p-6 text-center text-xs text-caption">Loading poll…</div>;
  }

  const predictionPoll = isPredictionPoll(poll);
  const isClosed =
    poll.status !== 'Active' ||
    (poll.votingSettings?.closesAt && new Date() > new Date(poll.votingSettings.closesAt));

  return (
    <div className="p-4 bg-white min-h-screen flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-display font-bold text-ink">
            <BrandLogo variant="icon" compact />
            <span>{predictionPoll ? 'Prediction Poll' : 'Reader Poll'}</span>
          </span>
          <span className="text-caption font-medium">
            {poll.votingSettings?.closesAt
              ? `${isClosed ? 'Closed' : 'Closes'} ${formatCloseDateTime(poll.votingSettings.closesAt)}`
              : poll.status}
          </span>
        </div>

        <h1 className="font-display font-bold text-lg text-ink leading-snug">
          {poll.question}
        </h1>

        {(poll.userVoteOptionId || isClosed) && poll.resultsHidden ? (
          <div className="p-3 rounded-md bg-surface border border-border text-xs text-muted">
            {poll.votingSettings?.resultsVisibility === 'never'
              ? isClosed && !poll.userVoteOptionId
                ? 'This poll is closed. Results are kept private.'
                : 'Thank you for voting! Results for this poll are kept private.'
              : 'Results will be available later.'}
          </div>
        ) : (poll.userVoteOptionId || isClosed) && poll.chartsHidden ? (
          <div className="space-y-2">
            <div className="p-3 rounded-md bg-surface border border-border text-xs text-muted">
              {poll.votingSettings?.chartsDisabled
                ? 'Graphical results are disabled for this poll.'
                : `Results hidden until ${poll.votingSettings?.minVotesToShowCharts} votes are recorded.`}
            </div>
            {poll.isAnswerRevealed &&
              poll.correctAnswerConfig?.correctOptionId &&
              (() => {
                const correctOpt = poll.options.find(
                  (o) => String(o._id) === String(poll.correctAnswerConfig.correctOptionId)
                );
                if (!correctOpt) return null;
                return (
                  <div className="p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                    ✓ Correct Answer: {correctOpt.text}
                  </div>
                );
              })()}
          </div>
        ) : (poll.userVoteOptionId || isClosed) && !poll.chartsHidden ? (
          <div className="space-y-2">
            {poll.options.map((opt, idx) => {
              const votes = opt.votes || 0;
              const pct =
                typeof opt.percentage === 'number'
                  ? opt.percentage
                  : poll.totalVotes > 0
                    ? Math.round((votes / poll.totalVotes) * 100)
                    : 0;
              const isCorrect =
                Boolean(poll.isAnswerRevealed) &&
                String(opt._id) === String(poll.correctAnswerConfig?.correctOptionId);
              const color = getPollOptionColor(idx, { isCorrect });
              return (
                <div
                  key={opt._id}
                  className={`p-2.5 rounded-md border ${
                    isCorrect
                      ? 'border-emerald-400 bg-emerald-50/75'
                      : 'border-border bg-surface'
                  }`}
                >
                  <div className="flex justify-between items-center gap-2 text-xs font-medium text-ink">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className={`truncate ${isCorrect ? 'font-semibold text-emerald-800' : ''}`}>
                        {opt.text}
                      </span>
                      {isCorrect && (
                        <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold shrink-0">
                          ✓ Correct Answer
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-semibold">{pct}%</span>
                  </div>
                  <div className={`w-full h-1.5 rounded-full mt-1 overflow-hidden ${isCorrect ? 'bg-emerald-100' : 'bg-white'}`}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <form onSubmit={handleVote} className="space-y-2">
            {poll.options.map((opt) => (
              <label
                key={opt._id}
                className={`flex items-center gap-2.5 p-2.5 rounded-md border cursor-pointer text-xs ${
                  selectedOptionId === String(opt._id)
                    ? 'bg-brand-wash border-brand'
                    : 'bg-surface border-border'
                }`}
              >
                <input
                  type="radio"
                  name="embedOpt"
                  value={opt._id}
                  checked={selectedOptionId === String(opt._id)}
                  onChange={() => setSelectedOptionId(String(opt._id))}
                  className="accent-brand"
                />
                <span className="font-medium text-ink">{opt.text}</span>
              </label>
            ))}
            <button
              type="submit"
              disabled={voting || !selectedOptionId}
              className="w-full py-2 rounded-md bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-xs font-semibold hover:opacity-95 transition-opacity disabled:opacity-50"
            >
              {voting ? <BusyLabel>Saving…</BusyLabel> : 'Vote'}
            </button>
          </form>
        )}
      </div>

      <div className="pt-3 mt-4 border-t border-border text-center text-[11px] text-caption">
        Powered by{' '}
        <Link to="/" target="_blank" className="text-brand font-semibold hover:underline">
          Public Says
        </Link>
      </div>
    </div>
  );
}

