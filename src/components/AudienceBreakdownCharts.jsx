import { useState } from 'react';
import { BarChart2, PieChart, SlidersHorizontal } from 'lucide-react';

const SEGMENT_PALETTE = ['#001A4D', '#FF5A00', '#10B981', '#FF2F75', '#0EA5E9', '#8B5CF6'];

export const AUDIENCE_CHART_MODES = [
  { key: 'bars', label: 'Stacked Bars', icon: SlidersHorizontal },
  { key: 'columns', label: 'Column Chart', icon: BarChart2 },
  { key: 'rings', label: 'Donut Rings', icon: PieChart },
];

export const DEFAULT_CHART_BY_TAB = {
  locations: 'rings',
  ageGroups: 'rings',
  genders: 'rings',
};

/**
 * Reusable SVG multi-segment donut using circumference stroke-dasharray slices.
 */
function DonutRing({
  segments,
  size = 104,
  strokeWidth = 14,
  centerTop,
  centerBottom,
  onHoverIdx,
  hoveredIdx = null,
}) {
  const cx = size / 2;
  const cy = size / 2;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;

  let offsetAcc = 0;
  const normalized = segments.filter((s) => s.pct > 0);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="#EEF2F8"
        strokeWidth={strokeWidth}
      />
      <g transform={`rotate(-90 ${cx} ${cy})`}>
        {normalized.map((seg, idx) => {
          const dashLen = (seg.pct / 100) * circ;
          const dashOffset = -offsetAcc;
          offsetAcc += dashLen;
          const isHovered = hoveredIdx === idx;
          const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
          return (
            <circle
              key={seg.key || idx}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={isHovered ? strokeWidth + 2.5 : strokeWidth}
              strokeDasharray={`${Math.max(dashLen - 1.2, 0.5)} ${circ}`}
              strokeDashoffset={dashOffset}
              opacity={isDimmed ? 0.35 : 1}
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => onHoverIdx?.(idx)}
              onMouseLeave={() => onHoverIdx?.(null)}
            />
          );
        })}
      </g>
      {centerTop != null && (
        <text
          x={cx}
          y={centerBottom ? cy - 2 : cy + 4}
          textAnchor="middle"
          fill="#001A4D"
          fontSize={size >= 130 ? '18' : '14'}
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
        >
          {centerTop}
        </text>
      )}
      {centerBottom && (
        <text
          x={cx}
          y={cy + 13}
          textAnchor="middle"
          fill="#5C6D91"
          fontSize="10"
          fontWeight="600"
          fontFamily="DM Sans, sans-serif"
        >
          {centerBottom}
        </text>
      )}
    </svg>
  );
}

/** Stacked horizontal bar cards (ideal for ranked Locations). */
function StackedBarCards({ items, dimensionLabel, optionColorMap }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {items.map((item) => (
        <div
          key={item.label}
          className="p-3.5 rounded-xl bg-surface/65 border border-border/90 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-ink truncate">{item.label}</p>
              <p className="text-[11px] text-caption">
                {item.total} {item.total === 1 ? 'vote' : 'votes'} &middot; {item.sharePct}% of{' '}
                {dimensionLabel} responses
              </p>
            </div>
            {item.topOptionText && (
              <span className="px-2 py-0.5 rounded-full bg-white border border-brand-border text-[10px] font-semibold text-brand-dark shrink-0 max-w-[155px] truncate">
                {item.topOptionPct}% {item.topOptionText}
              </span>
            )}
          </div>

          <div className="w-full h-3 rounded-full bg-white border border-border/70 overflow-hidden flex">
            {item.breakdown
              .filter((b) => b.count > 0)
              .map((b) => (
                <div
                  key={`${item.label}-${b.optionId}`}
                  title={`${item.label} · ${b.text}: ${b.count} (${b.pct}%)`}
                  className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full"
                  style={{
                    width: `${Math.max(b.pct, 3)}%`,
                    backgroundColor: optionColorMap.get(b.optionId) || '#FF5A00',
                  }}
                />
              ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
            {item.breakdown.map((b) => (
              <span key={`${item.label}-pct-${b.optionId}`} className="inline-flex items-center gap-1">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: optionColorMap.get(b.optionId) }}
                />
                <span className="truncate max-w-[100px]">{b.text}:</span>
                <strong className="text-ink tabular-nums">{b.pct}%</strong>
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Interactive SVG grouped vertical column chart (ideal for Age Group cohorts). */
function CohortColumnChart({ items, options, optionColorMap }) {
  const [hoveredSegIdx, setHoveredSegIdx] = useState(null);
  const visibleItems = items.slice(0, 8);

  const width = 760;
  const height = 240;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 46;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const groupW = innerW / Math.max(1, visibleItems.length);
  const barGap = 4;
  const optCount = Math.max(1, options.length);
  const maxGroupSpan = Math.min(groupW * 0.72, 92);
  const barW = Math.max(8, Math.min(26, (maxGroupSpan - barGap * (optCount - 1)) / optCount));
  const totalBarsW = barW * optCount + barGap * (optCount - 1);

  const hoveredItem = hoveredSegIdx !== null ? visibleItems[hoveredSegIdx] : null;

  return (
    <div className="space-y-3">
      <div className="border border-border/90 rounded-xl bg-surface/45 p-3 sm:p-4">
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[480px] h-auto select-none"
            role="img"
            aria-label="Grouped option preference column chart across audience cohorts"
          >
            {[0, 25, 50, 75, 100].map((tick) => {
              const y = padT + innerH - (tick / 100) * innerH;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke="#DCE3F0"
                    strokeDasharray={tick === 0 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fill="#5C6D91"
                    fontSize="10"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {tick}%
                  </text>
                </g>
              );
            })}

            {visibleItems.map((seg, sIdx) => {
              const groupCenter = padL + groupW * sIdx + groupW / 2;
              const startX = groupCenter - totalBarsW / 2;
              const isHovered = hoveredSegIdx === sIdx;

              return (
                <g
                  key={seg.label}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredSegIdx(sIdx)}
                  onMouseLeave={() => setHoveredSegIdx(null)}
                >
                  {/* Subtle hover column highlight */}
                  <rect
                    x={padL + groupW * sIdx + 3}
                    y={padT - 4}
                    width={Math.max(groupW - 6, 10)}
                    height={innerH + 8}
                    rx="8"
                    fill="#FF5A00"
                    opacity={isHovered ? 0.06 : 0}
                  />

                  {options.map((opt, oIdx) => {
                    const entry = seg.breakdown.find((b) => b.optionId === opt._id);
                    const pct = entry?.pct ?? 0;
                    const barH = pct > 0 ? Math.max(4, (pct / 100) * innerH) : 2;
                    const x = startX + oIdx * (barW + barGap);
                    const y = padT + innerH - barH;
                    const color = optionColorMap.get(opt._id) || '#FF5A00';
                    return (
                      <g key={`${seg.label}-${opt._id}`}>
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx="4"
                          fill={color}
                          opacity={hoveredSegIdx !== null && !isHovered ? 0.45 : pct > 0 ? 1 : 0.2}
                          className="transition-all duration-200"
                        />
                        {isHovered && pct >= 8 && (
                          <text
                            x={x + barW / 2}
                            y={y - 4}
                            textAnchor="middle"
                            fill="#001A4D"
                            fontSize="9.5"
                            fontWeight="700"
                            fontFamily="DM Sans, sans-serif"
                          >
                            {pct}%
                          </text>
                        )}
                      </g>
                    );
                  })}

                  <text
                    x={groupCenter}
                    y={height - 22}
                    textAnchor="middle"
                    fill="#001A4D"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {seg.label.length > 14 ? `${seg.label.slice(0, 12)}…` : seg.label}
                  </text>
                  <text
                    x={groupCenter}
                    y={height - 8}
                    textAnchor="middle"
                    fill="#5C6D91"
                    fontSize="9.5"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {seg.total} {seg.total === 1 ? 'vote' : 'votes'} ({seg.sharePct}%)
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Live Cohort Inspection Bar */}
        <div className="mt-2 pt-2.5 border-t border-border/80 flex flex-wrap items-center justify-between gap-2 text-xs min-h-[30px]">
          {hoveredItem ? (
            <>
              <span className="font-semibold text-ink">
                {hoveredItem.label} &middot;{' '}
                <span className="text-caption font-normal">{hoveredItem.total} votes</span>
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {hoveredItem.breakdown.map((b) => (
                  <span key={`tip-${b.optionId}`} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: optionColorMap.get(b.optionId) }}
                    />
                    <span className="text-muted">{b.text}:</span>
                    <strong className="text-ink tabular-nums">
                      {b.pct}% ({b.count})
                    </strong>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <span className="text-[11px] text-caption">
              Hover over any column group to compare exact option shares and vote counts for that segment.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/** Interactive SVG Donut Ring grid (ideal for Gender & small-category proportions). */
function AudienceDonutRings({ items, knownTotal, dimensionLabel, optionColorMap }) {
  const [hoveredShareIdx, setHoveredShareIdx] = useState(null);

  const compositionSegments = items.map((item, idx) => ({
    key: item.label,
    label: item.label,
    pct: item.sharePct,
    count: item.total,
    color: SEGMENT_PALETTE[idx % SEGMENT_PALETTE.length],
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left: Overall Respondent Share Donut */}
      <div className="lg:col-span-4 p-4 rounded-xl bg-surface/65 border border-border/90 flex flex-col justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
            Voter Split
          </p>
          <p className="font-display font-bold text-sm text-ink mt-0.5 capitalize">
            Share by {dimensionLabel}
          </p>
        </div>

        <div className="flex items-center justify-center py-1">
          <DonutRing
            segments={compositionSegments}
            size={146}
            strokeWidth={20}
            hoveredIdx={hoveredShareIdx}
            onHoverIdx={setHoveredShareIdx}
            centerTop={
              hoveredShareIdx !== null && compositionSegments[hoveredShareIdx]
                ? `${compositionSegments[hoveredShareIdx].pct}%`
                : String(knownTotal)
            }
            centerBottom={
              hoveredShareIdx !== null && compositionSegments[hoveredShareIdx]
                ? compositionSegments[hoveredShareIdx].label.slice(0, 12)
                : 'tagged votes'
            }
          />
        </div>

        <div className="space-y-1.5 pt-2 border-t border-border/70">
          {compositionSegments.map((seg, idx) => (
            <div
              key={seg.key}
              onMouseEnter={() => setHoveredShareIdx(idx)}
              onMouseLeave={() => setHoveredShareIdx(null)}
              className={`flex items-center justify-between gap-2 px-2 py-1 rounded-md text-xs transition-colors cursor-default ${
                hoveredShareIdx === idx ? 'bg-white shadow-xs' : ''
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-medium text-ink truncate">{seg.label}</span>
              </span>
              <span className="text-caption tabular-nums shrink-0">
                <strong className="text-ink">{seg.pct}%</strong> ({seg.count})
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Per-Segment Option Preference Rings */}
      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {items.map((item) => {
          const ringSegments = item.breakdown.map((b) => ({
            key: b.optionId,
            label: b.text,
            pct: b.pct,
            color: optionColorMap.get(b.optionId) || '#FF5A00',
          }));

          return (
            <div
              key={`ring-${item.label}`}
              className="p-3.5 rounded-xl bg-surface/65 border border-border/90 flex items-center gap-3.5"
            >
              <DonutRing
                segments={ringSegments}
                size={96}
                strokeWidth={13}
                centerTop={item.topOptionPct != null ? `${item.topOptionPct}%` : '—'}
                centerBottom="top pick"
              />

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="font-display font-bold text-sm text-ink truncate">{item.label}</p>
                  <p className="text-[11px] text-caption">
                    {item.total} {item.total === 1 ? 'vote' : 'votes'} &middot; {item.sharePct}% of group
                  </p>
                </div>

                <div className="space-y-1">
                  {item.breakdown.map((b) => (
                    <div
                      key={`${item.label}-r-${b.optionId}`}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0 text-muted">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: optionColorMap.get(b.optionId) }}
                        />
                        <span className="truncate">{b.text}</span>
                      </span>
                      <strong className="text-ink tabular-nums shrink-0">{b.pct}%</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AudienceBreakdownCharts({
  items,
  options,
  knownTotal,
  dimensionLabel,
  chartMode,
  optionColorMap,
}) {
  if (chartMode === 'columns') {
    return (
      <CohortColumnChart
        items={items}
        options={options}
        optionColorMap={optionColorMap}
      />
    );
  }

  if (chartMode === 'rings') {
    return (
      <AudienceDonutRings
        items={items}
        knownTotal={knownTotal}
        dimensionLabel={dimensionLabel}
        optionColorMap={optionColorMap}
      />
    );
  }

  return (
    <StackedBarCards
      items={items}
      dimensionLabel={dimensionLabel}
      optionColorMap={optionColorMap}
    />
  );
}
