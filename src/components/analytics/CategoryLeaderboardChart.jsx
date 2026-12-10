import { useState } from 'react';
import { BarChart3, FolderKanban } from 'lucide-react';

const CHART_MODES = [
  { key: 'grouped', label: 'Votes vs Views' },
  { key: 'views_mix', label: 'Views Breakdown' },
  { key: 'conversion', label: 'Engagement Rate' },
];

export default function CategoryLeaderboardChart({
  categories = [],
  selectedCategoryId = '',
  onSelectCategory,
}) {
  const [mode, setMode] = useState('grouped');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 780;
  const height = 250;
  const padL = 48;
  const padR = 16;
  const padT = 20;
  const padB = 46;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxValue = Math.max(
    1,
    ...categories.map((c) => {
      if (mode === 'conversion') return c.votePer100Views || 0;
      if (mode === 'views_mix') return Math.max(c.articleViews, c.pollViews, c.eventViews);
      return Math.max(c.totalViews, c.totalVotes);
    })
  );

  const seriesMeta =
    mode === 'views_mix'
      ? [
          { key: 'articleViews', label: 'Article Views', color: '#001A4D' },
          { key: 'pollViews', label: 'Poll Views', color: '#FF5A00' },
          { key: 'eventViews', label: 'Event Views', color: '#FF2F75' },
        ]
      : mode === 'conversion'
        ? [{ key: 'votePer100Views', label: 'Votes per 100 Article Views', color: '#10B981' }]
        : [
            { key: 'totalViews', label: 'Total Views', color: '#001A4D' },
            { key: 'totalVotes', label: 'Poll Votes', color: '#FF5A00' },
          ];

  const groupW = innerW / Math.max(1, categories.length);
  const barGap = 5;
  const sCount = seriesMeta.length;
  const maxSpan = Math.min(groupW * 0.68, 84);
  const barW = Math.max(10, Math.min(28, (maxSpan - barGap * (sCount - 1)) / sCount));
  const totalBarsW = barW * sCount + barGap * (sCount - 1);

  const hoveredCat = hoveredIdx !== null ? categories[hoveredIdx] : null;

  return (
    <section className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg sm:text-xl text-ink flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-brand" />
            Category Performance: Views &amp; Votes
          </h2>
          <p className="text-xs text-caption mt-0.5">
            Compare which categories drive the highest article views, poll views, and votes under active filters. Click any category to filter.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-surface border border-border self-start lg:self-auto">
          {CHART_MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mode === m.key
                  ? 'bg-[#001A4D] text-white'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {seriesMeta.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      {categories.length === 0 ? (
        <div className="bg-surface border border-border rounded-xl p-8 text-center text-xs text-caption">
          No category data matches the current filters.
        </div>
      ) : (
        <>
          <div className="border border-border rounded-xl bg-surface/40 p-3 sm:p-4">
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full min-w-[480px] h-auto select-none"
                role="img"
                aria-label="Category views and votes comparison chart"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((r) => {
                  const val = Math.round(maxValue * r * 10) / 10;
                  const y = padT + innerH - r * innerH;
                  return (
                    <g key={r}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={width - padR}
                        y2={y}
                        stroke="#DCE3F0"
                        strokeDasharray={r === 0 ? undefined : '3 3'}
                      />
                      <text
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="#5C6D91"
                        fontSize="10"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {mode === 'conversion' ? `${val}%` : val}
                      </text>
                    </g>
                  );
                })}

                {categories.map((cat, cIdx) => {
                  const center = padL + groupW * cIdx + groupW / 2;
                  const startX = center - totalBarsW / 2;
                  const isHovered = hoveredIdx === cIdx;
                  const isSelected = selectedCategoryId === cat._id;

                  return (
                    <g
                      key={cat._id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(cIdx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() =>
                        onSelectCategory?.(isSelected ? '' : cat._id)
                      }
                    >
                      <rect
                        x={padL + groupW * cIdx + 4}
                        y={padT - 4}
                        width={Math.max(groupW - 8, 12)}
                        height={innerH + 8}
                        rx="8"
                        fill="#FF5A00"
                        opacity={isSelected ? 0.1 : isHovered ? 0.06 : 0}
                      />

                      {seriesMeta.map((s, sIdx) => {
                        const val = cat[s.key] || 0;
                        const barH = val > 0 ? Math.max(4, (val / maxValue) * innerH) : 2;
                        const x = startX + sIdx * (barW + barGap);
                        const y = padT + innerH - barH;
                        return (
                          <g key={`${cat._id}-${s.key}`}>
                            <rect
                              x={x}
                              y={y}
                              width={barW}
                              height={barH}
                              rx="4"
                              fill={s.color}
                              opacity={hoveredIdx !== null && !isHovered ? 0.45 : val > 0 ? 1 : 0.2}
                            />
                            {isHovered && val > 0 && (
                              <text
                                x={x + barW / 2}
                                y={y - 4}
                                textAnchor="middle"
                                fill="#001A4D"
                                fontSize="9.5"
                                fontWeight="700"
                                fontFamily="DM Sans, sans-serif"
                              >
                                {mode === 'conversion' ? `${val}%` : val}
                              </text>
                            )}
                          </g>
                        );
                      })}

                      <text
                        x={center}
                        y={height - 22}
                        textAnchor="middle"
                        fill={isSelected ? '#FF5A00' : '#001A4D'}
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {cat.name.length > 14 ? `${cat.name.slice(0, 12)}…` : cat.name}
                      </text>
                      <text
                        x={center}
                        y={height - 8}
                        textAnchor="middle"
                        fill="#5C6D91"
                        fontSize="9.5"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {cat.articlesCount} art · {cat.pollsCount} polls
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="mt-2 pt-2.5 border-t border-border/80 flex flex-wrap items-center justify-between gap-2 text-xs min-h-[28px]">
              {hoveredCat ? (
                <>
                  <span className="font-bold text-ink">
                    {hoveredCat.name}
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-muted">
                    <span>
                      Article Views: <strong className="text-ink">{hoveredCat.articleViews}</strong>
                    </span>
                    <span>
                      Poll Views: <strong className="text-ink">{hoveredCat.pollViews}</strong>
                    </span>
                    <span>
                      Event Views: <strong className="text-ink">{hoveredCat.eventViews}</strong>
                    </span>
                    <span>
                      Votes: <strong className="text-brand-dark">{hoveredCat.totalVotes}</strong>
                    </span>
                    <span>
                      Unique Voters: <strong className="text-ink">{hoveredCat.uniqueVoters}</strong>
                    </span>
                  </div>
                </>
              ) : (
                <span className="text-[11px] text-caption flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-brand" />
                  Hover a category bar group for exact numbers, or click a category to filter the dashboard.
                </span>
              )}
            </div>
          </div>

          {/* Sortable/Readable Category Breakdown Table */}
          <div className="border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-border text-caption uppercase">
                <tr>
                  <th className="py-2.5 px-3.5">Category</th>
                  <th className="py-2.5 px-3.5 text-right">Articles</th>
                  <th className="py-2.5 px-3.5 text-right">Polls</th>
                  <th className="py-2.5 px-3.5 text-right">Events</th>
                  <th className="py-2.5 px-3.5 text-right">Article Views</th>
                  <th className="py-2.5 px-3.5 text-right">Poll Views</th>
                  <th className="py-2.5 px-3.5 text-right">Poll Votes</th>
                  <th className="py-2.5 px-3.5 text-right">Voters</th>
                  <th className="py-2.5 px-3.5 text-right">Comments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {categories.map((cat) => (
                  <tr
                    key={`row-${cat._id}`}
                    onClick={() =>
                      onSelectCategory?.(selectedCategoryId === cat._id ? '' : cat._id)
                    }
                    className={`cursor-pointer transition-colors hover:bg-surface/70 ${
                      selectedCategoryId === cat._id ? 'bg-brand-wash/45' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3.5 font-semibold text-ink">
                      {cat.name}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {cat.articlesCount}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {cat.pollsCount}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {cat.eventsCount}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-semibold text-ink tabular-nums">
                      {cat.articleViews}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-ink tabular-nums">
                      {cat.pollViews}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-bold text-brand-dark tabular-nums">
                      {cat.totalVotes}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {cat.uniqueVoters}
                    </td>
                    <td className="py-2.5 px-3.5 text-right text-muted tabular-nums">
                      {cat.commentsCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
