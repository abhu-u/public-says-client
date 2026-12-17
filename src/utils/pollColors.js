export const CORRECT_OPTION_COLOR = '#10B981';

// Regular poll option palette deliberately excludes green so green signals the verified correct answer
export const POLL_OPTION_COLORS = [
  '#FF2F75', // Primary Pink
  '#001A4D', // Ink Navy
  '#FF5A00', // Brand Orange
  '#0EA5E9', // Sky Blue
  '#8B5CF6', // Violet
  '#F59E0B', // Gold Amber
  '#6366F1', // Indigo
  '#FD4040', // Coral Red
];

export function getPollOptionColor(index, { isCorrect = false } = {}) {
  if (isCorrect) return CORRECT_OPTION_COLOR;
  return POLL_OPTION_COLORS[index % POLL_OPTION_COLORS.length];
}
