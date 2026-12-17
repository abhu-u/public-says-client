export function isPredictionPoll(poll) {
  if (!poll) return false;
  if (poll.isPredictionPoll) return true;
  const mode = poll.correctAnswerConfig?.revealMode;
  if (mode && mode !== 'none') return true;
  return Boolean(poll.correctAnswerConfig?.correctOptionId);
}

export function formatCloseDateTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function isPollClosed(poll) {
  if (!poll) return false;
  if (poll.status && poll.status !== 'Active') return true;
  if (poll.votingSettings?.closesAt) {
    return new Date() >= new Date(poll.votingSettings.closesAt);
  }
  return false;
}

export function isPollInsightsEnabled(poll) {
  if (!poll) return false;
  return !poll.chartsHidden && poll.resultsVisible !== false;
}
