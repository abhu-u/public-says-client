import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, TrendingUp } from 'lucide-react';

function dayKey(d) {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export default function VotingTimelineChart({ opinionHistory = [], timelineEvents = [] }) {
  const [hoveredEvent, setHoveredEvent] = useState(null);

  const { points, eventMarkers, maxCount, startLabel, endLabel } = useMemo(() => {
    const now = new Date();
    // 35-day window: 20 days back through 14 days ahead so both past votes and upcoming event start dates plot on the timeline
    const start = new Date(now);
    start.setDate(start.getDate() - 20);
    start.setHours(0, 0, 0, 0);

    const totalDays = 35;
    const voteCountsByDay = new Map();
    for (const v of opinionHistory) {
      const k = dayKey(v.createdAt);
      voteCountsByDay.set(k, (voteCountsByDay.get(k) || 0) + 1);
    }

    const pts = [];
    let maxVal = 1;
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const k = dayKey(d);
      const count = voteCountsByDay.get(k) || 0;
      if (count > maxVal) maxVal = count;
      pts.push({ index: i, date: d, key: k, count });
    }

    const markers = [];
    for (const ev of timelineEvents) {
      if (!ev.eventDate) continue;
      const evDate = new Date(ev.eventDate);
      evDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round((evDate - start) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays < totalDays) {
        const pt = pts[diffDays];
        markers.push({
          ...ev,
          dayIndex: diffDays,
          countAtDay: pt ? pt.count : 0,
        });
      }
    }

    const fmt = (d) =>
      d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return {
      points: pts,
      eventMarkers: markers,
      maxCount: maxVal,
      startLabel: fmt(pts[0].date),
      endLabel: fmt(pts[pts.length - 1].date),
    };
  }, [opinionHistory, timelineEvents]);

  const width = 760;
  const height = 210;
  const padX = 24;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const getX = (idx) => padX + (idx / Math.max(1, points.length - 1)) * innerW;
  const getY = (val) => padY + innerH - (val / Math.max(1, maxCount)) * (innerH - 12);

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.count).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${getX(points.length - 1).toFixed(1)} ${(
    padY + innerH
  ).toFixed(1)} L ${getX(0).toFixed(1)} ${(padY + innerH).toFixed(1)} Z`;

  return (
    <section className="bg-white border border-border rounded-lg p-6 space-y-4 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-brand" />
            Voting Activity &amp; Event Timeline
          </h2>
          <p className="text-xs text-caption mt-0.5">
            Your daily votes alongside event start dates. Hover over orange dots to inspect events.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-brand inline-block" />
            Your Votes
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-accent inline-block" />
            Event Start Date
          </span>
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 overflow-visible"
          role="img"
          aria-label="Voting activity and event start timeline"
        >
          {/* Subtle horizontal grid lines */}
          {[0, 0.5, 1].map((ratio, idx) => {
            const y = padY + innerH * (1 - ratio);
            return (
              <line
                key={idx}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#E8E8F2"
                strokeDasharray="4 4"
              />
            );
          })}

          {/* Area & Line */}
          <path d={areaPath} fill="#F1F0FE" opacity="0.75" />
          <path
            d={linePath}
            fill="none"
            stroke="#6C63F5"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vote data points (non-zero days) */}
          {points.map(
            (p, idx) =>
              p.count > 0 && (
                <circle
                  key={p.key}
                  cx={getX(idx)}
                  cy={getY(p.count)}
                  r="4"
                  fill="#6C63F5"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              )
          )}

          {/* Event Marker Dots */}
          {eventMarkers.map((ev) => {
            const cx = getX(ev.dayIndex);
            const cy = getY(ev.countAtDay);
            const isHovered = hoveredEvent?._id === ev._id;
            return (
              <g
                key={ev._id}
                transform={`translate(${cx}, ${cy})`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredEvent({ ...ev, cx, cy })}
                onMouseLeave={() => setHoveredEvent(null)}
              >
                <circle
                  r={isHovered ? 11 : 8}
                  fill="#F28C28"
                  opacity="0.22"
                  className="transition-all duration-200"
                />
                <circle
                  r={isHovered ? 6.5 : 5}
                  fill="#F28C28"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="transition-all duration-200"
                />
              </g>
            );
          })}
        </svg>

        {/* Smooth Hover Tooltip for Event Marker */}
        {hoveredEvent && (
          <div
            className="absolute z-20 bottom-full mb-2 w-72 bg-white border border-brand-border rounded-lg p-3.5 pointer-events-none transition-all duration-150"
            style={{
              left: `clamp(0px, calc(${(hoveredEvent.cx / width) * 100}% - 144px), calc(100% - 288px))`,
            }}
          >
            <div className="flex items-start gap-3">
              {hoveredEvent.heroImage && (
                <img
                  src={hoveredEvent.heroImage}
                  alt={hoveredEvent.customTitle || hoveredEvent.name}
                  className="w-14 h-12 rounded-sm object-cover border border-border shrink-0"
                />
              )}
              <div className="min-w-0 space-y-1">
                <p className="text-[10px] font-semibold text-accent uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(hoveredEvent.eventDate).toLocaleDateString(undefined, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
                <p className="font-display font-bold text-sm text-ink leading-snug">
                  {hoveredEvent.customTitle || hoveredEvent.name}
                </p>
                {hoveredEvent.description && (
                  <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                    {hoveredEvent.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between text-[11px] text-caption px-4 mt-1">
          <span>{startLabel}</span>
          <span>Today</span>
          <span>{endLabel}</span>
        </div>
      </div>

      {/* Quick clickable chips for timeline events */}
      {eventMarkers.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
          {eventMarkers.map((ev) => (
            <Link
              key={ev._id}
              to={`/event/${ev.slug}`}
              onMouseEnter={() =>
                setHoveredEvent({
                  ...ev,
                  cx: getX(ev.dayIndex),
                  cy: getY(ev.countAtDay),
                })
              }
              onMouseLeave={() => setHoveredEvent(null)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/15 text-ink text-[11px] font-semibold hover:bg-accent/25 transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-accent" />
              {ev.customTitle || ev.name}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

