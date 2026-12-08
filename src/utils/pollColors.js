export const POLL_OPTION_COLORS = [
  '#FF5A00',
  '#FD4040',
  '#FF2F75',
  '#001A4D',
  '#FF8540',
  '#10B981',
  '#0EA5E9',
  '#D94C00',
];

export function getPollOptionColor(index) {
  return POLL_OPTION_COLORS[index % POLL_OPTION_COLORS.length];
}
