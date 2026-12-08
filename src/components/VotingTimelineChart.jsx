import { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

function dayKey(d) {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function getTileClasses(count, isFuture) {
  if (count >= 5) return 'bg-[#FF2F75] border-[#D91B5C]';
  if (count >= 3) return 'bg-[#FF5A00] border-[#D94400]';
  if (count === 2) return 'bg-[#FFA770] border-[#FF8533]';
  if (count === 1) return 'bg-[#FFE3D1] border-[#FFC7A3]';
  if (isFuture) return 'bg-[#FAFBFD] border-dashed border-[#E4E8F2]';
  return 'bg-[#F3F5FA] border-[#E4E8F2]';
}

export default function VotingTimelineChart({ opinionHistory = [] }) {
  const [hoveredDay, setHoveredDay] = useState(null);

  const {
    weeks,
    monthLabels,
    totalWindowVotes,
    activeDaysCount,
    todayKey,
  } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tKey = dayKey(today);

    // End on the Saturday of the current week
    const end = new Date(today);
    const daysToSat = 6 - end.getDay();
    end.setDate(end.getDate() + daysToSat);

    // 36-week grid (Sunday -> Saturday)
    const totalWeeks = 36;
    const start = new Date(end);
    start.setDate(end.getDate() - (totalWeeks * 7 - 1));

    const voteCountsByDay = new Map();
    for (const v of opinionHistory) {
      if (!v.createdAt) continue;
      const k = dayKey(v.createdAt);
      voteCountsByDay.set(k, (voteCountsByDay.get(k) || 0) + 1);
    }

    const weekCols = [];
    const mLabels = [];
    let lastMonth = -1;
    let votesSum = 0;
    let activeDays = 0;

    for (let w = 0; w < totalWeeks; w += 1) {
      const col = [];
      for (let d = 0; d < 7; d += 1) {
        const cellDate = new Date(start);
        cellDate.setDate(start.getDate() + w * 7 + d);
        const k = dayKey(cellDate);
        const count = voteCountsByDay.get(k) || 0;
        const isFuture = cellDate > today;

        votesSum += count;
        if (count > 0) activeDays += 1;

        col.push({
          key: k,
          date: cellDate,
          count,
          isToday: k === tKey,
          isFuture,
        });
      }

      // Place month label above the week where a month starts (or first column)
      const firstInMonth = col.find((c) => c.date.getDate() === 1);
      const labelDate = firstInMonth ? firstInMonth.date : col[0].date;
      const monthIdx = labelDate.getMonth();
      if (w === 0 || (firstInMonth && monthIdx !== lastMonth)) {
        mLabels.push({ weekIdx: w, label: SHORT_MONTHS[monthIdx] });
        lastMonth = monthIdx;
      }

      weekCols.push(col);
    }

    return {
      weeks: weekCols,
      monthLabels: mLabels,
      totalWindowVotes: votesSum,
      activeDaysCount: activeDays,
      todayKey: tKey,
    };
  }, [opinionHistory]);

  const monthByWeek = useMemo(
    () => new Map(monthLabels.map((m) => [m.weekIdx, m.label])),
    [monthLabels]
  );

  return (
    <section className="bg-white border border-border rounded-lg p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
            <Flame className="w-4 h-4 text-brand" />
            Voting Activity Heatmap
          </h2>
          <p className="text-xs text-caption mt-0.5">
            Each square is a day—richer color intensity indicates more votes cast.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted shrink-0">
          <span className="font-semibold text-ink">
            {totalWindowVotes} {totalWindowVotes === 1 ? 'vote' : 'votes'}
          </span>
          <span className="text-caption">·</span>
          <span>
            {activeDaysCount} active {activeDaysCount === 1 ? 'day' : 'days'}
          </span>
        </div>
      </div>

      {/* GitHub-style Contribution Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-block min-w-max">
          {/* Month Headers */}
          <div className="flex items-center gap-[3px] pl-8 mb-1.5">
            {weeks.map((_, wIdx) => (
              <div
                key={wIdx}
                className="w-[14px] text-[10px] font-medium text-caption leading-none select-none overflow-visible whitespace-nowrap"
              >
                {monthByWeek.get(wIdx) || ''}
              </div>
            ))}
          </div>

          {/* Weekday Labels + Tile Columns */}
          <div className="flex items-start gap-2">
            <div className="grid grid-rows-7 gap-[3px] w-6 shrink-0">
              {WEEKDAY_LABELS.map((lbl, i) => (
                <div
                  key={i}
                  className="h-[14px] text-[10px] text-caption flex items-center justify-end pr-1 select-none"
                >
                  {lbl}
                </div>
              ))}
            </div>

            <div className="flex gap-[3px]">
              {weeks.map((col, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {col.map((cell) => {
                    const isHovered = hoveredDay?.key === cell.key;
                    const formattedDate = cell.date.toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    });

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onMouseEnter={() => setHoveredDay(cell)}
                        onFocus={() => setHoveredDay(cell)}
                        onClick={() => setHoveredDay(cell)}
                        aria-label={`${formattedDate}: ${cell.count} votes`}
                        className={`relative w-[14px] h-[14px] rounded-[3px] border transition-transform ${getTileClasses(
                          cell.count,
                          cell.isFuture
                        )} ${
                          cell.isToday ? 'ring-1 ring-ink/50 ring-offset-1' : ''
                        } ${isHovered ? 'scale-125 z-10' : 'hover:scale-110'}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend & Live Day Inspector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="text-xs text-muted min-h-[20px]">
          {hoveredDay ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">
                {hoveredDay.date.toLocaleDateString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
                {hoveredDay.key === todayKey ? ' (Today)' : ''}
              </span>
              <span className="text-caption">·</span>
              <span>
                {hoveredDay.count > 0
                  ? `${hoveredDay.count} ${hoveredDay.count === 1 ? 'vote' : 'votes'} cast`
                  : hoveredDay.isFuture
                    ? 'Upcoming day'
                    : 'No votes'}
              </span>
            </div>
          ) : (
            <span className="text-caption">
              Hover or tap any day tile to see votes cast on that day.
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-caption shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span>Less</span>
            <span className="w-3 h-3 rounded-[3px] bg-[#F3F5FA] border border-[#E4E8F2] inline-block" />
            <span className="w-3 h-3 rounded-[3px] bg-[#FFE3D1] border border-[#FFC7A3] inline-block" />
            <span className="w-3 h-3 rounded-[3px] bg-[#FFA770] border border-[#FF8533] inline-block" />
            <span className="w-3 h-3 rounded-[3px] bg-[#FF5A00] border border-[#D94400] inline-block" />
            <span className="w-3 h-3 rounded-[3px] bg-[#FF2F75] border border-[#D91B5C] inline-block" />
            <span>More</span>
          </span>
        </div>
      </div>
    </section>
  );
}
