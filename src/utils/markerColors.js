export const MARKER_COLOR_OPTIONS = [
  { key: 'red', label: 'Red', hex: '#E11D48' },
  { key: 'blue', label: 'Blue', hex: '#2563EB' },
  { key: 'green', label: 'Green', hex: '#16A34A' },
];

const MARKER_COLOR_MAP = Object.fromEntries(
  MARKER_COLOR_OPTIONS.map((c) => [c.key, c.hex])
);

export function getMarkerColorHex(colorKey) {
  return MARKER_COLOR_MAP[colorKey] || MARKER_COLOR_MAP.red;
}
