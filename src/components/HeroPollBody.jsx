import { Check, CheckCircle2, Lock } from 'lucide-react';
import BusyLabel from './BusyLabel';
import { getPollOptionColor } from '../utils/pollColors';
import { formatCloseDateTime, isPollClosed } from '../utils/pollPresentation';

/**
 * Interactive radio poll form or closed/voted result breakdown inside Hero cards.
 */
export default function HeroPollBody({
  poll,
  inputPrefix = 'hero-poll',
  votedOptionId,
  selectedOptionId,
  votingPollId,
  onSelectOption,
  onSubmitVote,
}) {
  if (!poll?.options?.length) return null;

  const closed = isPollClosed(poll);

  if (votedOptionId || closed) {
    if (!votedOptionId && poll.resultsVisible === false) {
      const mode = poll.votingSettings?.resultsVisibility;
      const visibleAt = poll.votingSettings?.resultsVisibleAt;
      return (
        <div className="p-3.5 rounded-xl bg-surface border border-border flex items-start gap-2.5 text-xs text-muted leading-relaxed">
          <Lock className="w-4 h-4 text-brand shrink-0 mt-0.5" />
          <span>
            {mode === 'scheduled' && visibleAt
              ? `Voting is closed. Results will be shown on ${formatCloseDateTime(visibleAt)}.`
              : 'Voting is closed. Results for this poll are kept private.'}
          </span>
        </div>
      );
    }

    const showPct = Boolean(poll.chartsVisible);

    return (
      <div className="space-y-2.5 pt-0.5">
        {closed && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-border text-[11px] font-semibold text-caption">
            <Lock className="w-3 h-3 text-brand shrink-0" />
            <span>{showPct ? 'Voting closed · Final results' : 'Voting closed'}</span>
          </div>
        )}

        {poll.options.slice(0, 4).map((opt, idx) => {
          const isUserChoice =
            Boolean(votedOptionId) && String(opt._id) === String(votedOptionId);
          const isCorrect =
            Boolean(poll.isAnswerRevealed) &&
            String(opt._id) === String(poll.correctAnswerConfig?.correctOptionId);
          const color = getPollOptionColor(idx, { isCorrect });
          const pct = opt.percentage ?? 0;

          return (
            <div
              key={opt._id || idx}
              className={`space-y-1.5 rounded-xl px-3.5 py-2.5 border transition-colors ${
                isCorrect
                  ? 'bg-emerald-50/85 border-emerald-400 shadow-sm'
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
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isCorrect ? 'text-emerald-600' : 'text-brand'
                      }`}
                    />
                  )}
                  <span
                    className={`truncate ${
                      isCorrect
                        ? 'font-semibold text-emerald-800'
                        : isUserChoice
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
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-semibold shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      Correct Answer
                    </span>
                  )}
                </span>
                {showPct && (
                  <span
                    className={`font-semibold tabular-nums shrink-0 ${
                      isCorrect ? 'text-emerald-800' : 'text-caption'
                    }`}
                  >
                    {pct}%
                  </span>
                )}
              </div>
              {showPct && (
                <div
                  className={`w-full h-1.5 rounded-full overflow-hidden ${
                    isCorrect ? 'bg-emerald-100' : 'bg-brand-wash'
                  }`}
                >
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
      </div>
    );
  }

  return (
    <form onSubmit={(e) => onSubmitVote(e, poll._id)} className="space-y-3.5 pt-0.5">
      <div className="space-y-2">
        {poll.options.slice(0, 4).map((opt) => {
          const isChecked = selectedOptionId === String(opt._id);
          return (
            <label
              key={opt._id}
              className={`group/opt flex items-center gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer text-[13.5px] font-medium transition-all ${
                isChecked
                  ? 'bg-[#FFF0F5] border-brand text-brand-dark shadow-[0_6px_16px_-8px_rgba(255,47,117,0.28)] ring-2 ring-brand/15'
                  : 'bg-white/90 border-brand-border/70 text-ink hover:bg-white hover:border-brand/55 hover:-translate-y-px hover:shadow-[0_6px_16px_-10px_rgba(0,26,77,0.14)]'
              }`}
            >
              <input
                type="radio"
                name={`${inputPrefix}-${poll._id}`}
                value={opt._id}
                checked={isChecked}
                onChange={() => onSelectOption(poll._id, String(opt._id))}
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
              <span className="truncate">{opt.text}</span>
            </label>
          );
        })}
      </div>

      <div>
        <button
          type="submit"
          disabled={votingPollId === poll._id || !selectedOptionId}
          className="px-5 py-2.5 rounded-full bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-sm font-semibold shadow-[0_6px_18px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 hover:-translate-y-px active:translate-y-0 transition-all disabled:opacity-45 disabled:shadow-none disabled:translate-y-0"
        >
          {votingPollId === poll._id ? (
            <BusyLabel>Submitting…</BusyLabel>
          ) : (
            'Submit Vote'
          )}
        </button>
      </div>
    </form>
  );
}
