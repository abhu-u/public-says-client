export const POLL_OPTION_COLORS = [
  '#FF2F75', // Primary Pink
  '#001A4D', // Ink Navy
  '#10B981', // Emerald Green
  '#FD4040', // Coral
  '#0EA5E9', // Sky Blue
  '#8B5CF6', // Violet
  '#F59E0B', // Gold Amber
  '#14B8A6', // Teal
];

export function getPollOptionColor(index) {
  return POLL_OPTION_COLORS[index % POLL_OPTION_COLORS.length];
}
