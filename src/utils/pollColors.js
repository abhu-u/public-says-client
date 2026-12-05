export const POLL_OPTION_COLORS = [
  '#6C63F5',
  '#F28C28',
  '#10B981',
  '#0EA5E9',
  '#EC4899',
  '#8B85FC',
  '#14B8A6',
  '#EAB308',
];

export function getPollOptionColor(index) {
  return POLL_OPTION_COLORS[index % POLL_OPTION_COLORS.length];
}
