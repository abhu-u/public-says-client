import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i);

const SIZE_CLASSES = {
  md: 'px-3.5 py-2.5 text-sm',
  sm: 'px-3 py-2 text-sm',
};

const pad = (n) => String(n).padStart(2, '0');

function toDateStr(year, monthIndex, day) {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function parseDateParts(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, monthIndex: m - 1, day: d };
}

function parseTimeParts(timeStr) {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return { hour24: 12, minute: 0 };
  const [h, m] = timeStr.split(':').map(Number);
  return { hour24: h, minute: m };
}

function parseValue(value, mode) {
  if (!value) return { dateStr: '', timeStr: '' };
  if (mode === 'date') return { dateStr: value.slice(0, 10), timeStr: '' };
  if (mode === 'time') return { dateStr: '', timeStr: value.slice(0, 5) };
  const [d = '', t = ''] = value.split('T');
  return { dateStr: d.slice(0, 10), timeStr: t.slice(0, 5) };
}

function formatDisplay(value, mode) {
  if (!value) return '';
  const { dateStr, timeStr } = parseValue(value, mode);

  let dateLabel = '';
  const dp = parseDateParts(dateStr);
  if (dp) {
    dateLabel = `${SHORT_MONTHS[dp.monthIndex]} ${dp.day}, ${dp.year}`;
  }

  let timeLabel = '';
  if (timeStr && /^\d{2}:\d{2}$/.test(timeStr)) {
    const { hour24, minute } = parseTimeParts(timeStr);
    const period = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    timeLabel = `${pad(hour12)}:${pad(minute)} ${period}`;
  }

  if (mode === 'date') return dateLabel;
  if (mode === 'time') return timeLabel;
  if (dateLabel && timeLabel) return `${dateLabel} · ${timeLabel}`;
  return dateLabel || timeLabel;
}

function getTodayStr() {
  const now = new Date();
  return toDateStr(now.getFullYear(), now.getMonth(), now.getDate());
}

function getNowTimeStr() {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/**
 * DateTimePicker — Side-by-side calendar & scrollable time popover matching the PublicSays design system.
 */
export default function DateTimePicker({
  mode = 'datetime',
  value = '',
  onChange,
  min,
  placeholder,
  clearable = true,
  size = 'md',
  className = '',
  triggerClassName = '',
  disabled = false,
  ariaLabel,
  id,
}) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const hourListRef = useRef(null);
  const minuteListRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState(null);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);

  const { dateStr, timeStr } = parseValue(value, mode);
  const todayStr = getTodayStr();

  const initialParts = useMemo(() => {
    return parseDateParts(dateStr) || parseDateParts(todayStr);
  }, [dateStr, todayStr]);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.monthIndex);

  useEffect(() => {
    if (open) {
      const parts = parseDateParts(dateStr) || parseDateParts(todayStr);
      setViewYear(parts.year);
      setViewMonth(parts.monthIndex);
      setYearMenuOpen(false);
    }
  }, [open, dateStr, todayStr]);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    const desiredWidth =
      mode === 'datetime'
        ? Math.max(rect.width, 492)
        : mode === 'time'
          ? Math.max(rect.width, 232)
          : Math.max(rect.width, 292);
    const clampedWidth = Math.min(desiredWidth, viewportWidth - 16);

    const measuredHeight = popoverRef.current?.offsetHeight || (mode === 'time' ? 276 : 336);
    const maxAllowedHeight = Math.max(200, viewportHeight - 16);
    const panelHeight = Math.min(measuredHeight, maxAllowedHeight);

    const spaceBelow = viewportHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;

    let top;
    if (spaceBelow >= panelHeight) {
      top = rect.bottom + 6;
    } else if (spaceAbove >= panelHeight) {
      top = rect.top - panelHeight - 6;
    } else if (spaceBelow >= spaceAbove) {
      top = Math.max(8, viewportHeight - panelHeight - 8);
    } else {
      top = 8;
    }

    let left = rect.left;
    if (left + clampedWidth > viewportWidth - 8) {
      left = Math.max(8, viewportWidth - clampedWidth - 8);
    }

    setPopoverStyle({
      position: 'fixed',
      left,
      top,
      width: clampedWidth,
      maxHeight: maxAllowedHeight,
      zIndex: 110,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(frame);
  }, [open, mode, yearMenuOpen]);

  // Center active hour & minute inside scrollable lists when opened
  useEffect(() => {
    if (!open || mode === 'date') return;
    const scrollToActive = (container) => {
      if (!container) return;
      const active = container.querySelector('[data-active="true"]');
      if (active) {
        container.scrollTop = Math.max(
          0,
          active.offsetTop - container.clientHeight / 2 + active.clientHeight / 2
        );
      }
    };
    const t = requestAnimationFrame(() => {
      scrollToActive(hourListRef.current);
      scrollToActive(minuteListRef.current);
    });
    return () => cancelAnimationFrame(t);
  }, [open, mode]);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleScrollOrResize = (e) => {
      if (popoverRef.current?.contains(e.target)) return;
      updatePosition();
    };

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];
    for (let i = firstDayOfMonth - 1; i >= 0; i -= 1) {
      const day = daysInPrevMonth - i;
      const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({
        day,
        dateStr: toDateStr(prevYear, prevMonth, day),
        inMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        day: d,
        dateStr: toDateStr(viewYear, viewMonth, d),
        inMonth: true,
      });
    }

    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d += 1) {
      const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({
        day: d,
        dateStr: toDateStr(nextYear, nextMonth, d),
        inMonth: false,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const { hour24, minute } = parseTimeParts(timeStr || '12:00');
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  const commitDate = (nextDateStr) => {
    if (min && nextDateStr < min) return;
    if (mode === 'date') {
      onChange?.(nextDateStr);
      setOpen(false);
    } else {
      const nextTime = timeStr || '12:00';
      onChange?.(`${nextDateStr}T${nextTime}`);
    }
  };

  const commitTime = (nextHour24, nextMinute) => {
    const formattedTime = `${pad(nextHour24)}:${pad(nextMinute)}`;
    if (mode === 'time') {
      onChange?.(formattedTime);
    } else {
      const baseDate = dateStr || (min && todayStr < min ? min : todayStr);
      onChange?.(`${baseDate}T${formattedTime}`);
    }
  };

  const setHour12 = (newH12) => {
    let h24 = newH12 % 12;
    if (period === 'PM') h24 += 12;
    commitTime(h24, minute);
  };

  const togglePeriod = (nextPeriod) => {
    if (nextPeriod === period) return;
    const h24 = nextPeriod === 'PM' ? (hour24 % 12) + 12 : hour24 % 12;
    commitTime(h24, minute);
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleTodayOrNow = () => {
    const safeToday = min && todayStr < min ? min : todayStr;
    if (mode === 'date') {
      onChange?.(safeToday);
      setOpen(false);
    } else if (mode === 'time') {
      onChange?.(getNowTimeStr());
    } else {
      onChange?.(`${safeToday}T${getNowTimeStr()}`);
    }
  };

  const defaultPlaceholder =
    placeholder ||
    (mode === 'date'
      ? 'Select date…'
      : mode === 'time'
        ? 'Select time…'
        : 'Select date & time…');

  const displayText = formatDisplay(value, mode);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const TriggerIcon = mode === 'time' ? Clock : Calendar;

  const yearOptions = useMemo(() => {
    const base = new Date().getFullYear();
    const list = [];
    for (let y = base - 10; y <= base + 15; y += 1) list.push(y);
    return list;
  }, []);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 rounded-md border bg-white text-left transition-all focus:outline-none ${sizeClass} ${
          open
            ? 'border-brand ring-2 ring-brand/15'
            : 'border-border hover:border-brand/50 focus:border-brand focus:ring-2 focus:ring-brand/15'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${triggerClassName}`}
      >
        <span className={`truncate ${displayText ? 'text-ink' : 'text-caption'}`}>
          {displayText || defaultPlaceholder}
        </span>

        <span className="flex items-center gap-1.5 shrink-0">
          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear value"
              onClick={(e) => {
                e.stopPropagation();
                onChange?.('');
              }}
              className="p-0.5 rounded-sm text-caption hover:text-ink hover:bg-surface transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <TriggerIcon
            className={`w-4 h-4 transition-colors ${
              open ? 'text-brand' : 'text-caption'
            }`}
          />
        </span>
      </button>

      {open &&
        popoverStyle &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={ariaLabel || defaultPlaceholder}
            style={popoverStyle}
            className="bg-white border border-border rounded-lg shadow-[0_14px_36px_-8px_rgba(15,13,30,0.18)] flex flex-col overflow-hidden"
          >
            {/* Body: side-by-side Calendar + Time when mode === 'datetime' */}
            <div
              className={`flex overflow-y-auto ${
                mode === 'datetime' ? 'flex-col sm:flex-row' : 'flex-col'
              }`}
            >
              {/* Calendar Column */}
              {(mode === 'date' || mode === 'datetime') && (
                <div className="p-3.5 flex-1 min-w-[260px]">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <button
                      type="button"
                      onClick={goPrevMonth}
                      aria-label="Previous month"
                      className="p-1.5 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setYearMenuOpen((v) => !v)}
                      className="px-2.5 py-1 rounded-sm font-display font-semibold text-sm text-ink hover:bg-brand-wash hover:text-brand-dark transition-colors"
                    >
                      {MONTHS[viewMonth]} {viewYear}
                    </button>

                    <button
                      type="button"
                      onClick={goNextMonth}
                      aria-label="Next month"
                      className="p-1.5 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {yearMenuOpen ? (
                    <div className="space-y-2.5 py-1">
                      <div className="grid grid-cols-3 gap-1">
                        {SHORT_MONTHS.map((mName, idx) => (
                          <button
                            key={mName}
                            type="button"
                            onClick={() => {
                              setViewMonth(idx);
                              setYearMenuOpen(false);
                            }}
                            className={`py-1.5 rounded-sm text-xs font-semibold transition-colors ${
                              idx === viewMonth
                                ? 'bg-brand text-white'
                                : 'bg-surface text-ink hover:bg-brand-wash hover:text-brand-dark'
                            }`}
                          >
                            {mName}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-4 gap-1 max-h-28 overflow-y-auto pt-2 border-t border-border">
                        {yearOptions.map((y) => (
                          <button
                            key={y}
                            type="button"
                            onClick={() => {
                              setViewYear(y);
                              setYearMenuOpen(false);
                            }}
                            className={`py-1 rounded-sm text-xs font-medium transition-colors ${
                              y === viewYear
                                ? 'bg-brand-wash text-brand-dark font-semibold'
                                : 'text-muted hover:bg-surface hover:text-ink'
                            }`}
                          >
                            {y}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-7 gap-1 mb-1">
                        {WEEKDAYS.map((wd) => (
                          <div
                            key={wd}
                            className="text-center text-[11px] font-semibold text-caption py-0.5"
                          >
                            {wd}
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-1">
                        {calendarDays.map((cell) => {
                          const isSelected = cell.dateStr === dateStr;
                          const isToday = cell.dateStr === todayStr;
                          const isDisabled = Boolean(min && cell.dateStr < min);

                          return (
                            <button
                              key={cell.dateStr}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => commitDate(cell.dateStr)}
                              className={`h-7 w-full rounded-sm text-xs font-medium flex items-center justify-center transition-colors ${
                                isDisabled
                                  ? 'opacity-25 cursor-not-allowed text-caption'
                                  : isSelected
                                    ? 'bg-brand text-white font-semibold shadow-sm'
                                    : isToday
                                      ? 'ring-1 ring-brand/60 text-brand-dark font-semibold hover:bg-brand-wash'
                                      : cell.inMonth
                                        ? 'text-ink hover:bg-brand-wash hover:text-brand-dark'
                                        : 'text-caption/50 hover:bg-surface hover:text-muted'
                              }`}
                            >
                              {cell.day}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Side-by-Side Time Columns */}
              {(mode === 'time' || mode === 'datetime') && (
                <div
                  className={`p-3 bg-surface/60 flex flex-col justify-between ${
                    mode === 'datetime'
                      ? 'sm:w-[214px] border-t sm:border-t-0 sm:border-l border-border'
                      : 'w-full'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-caption flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-brand" />
                      Time
                    </span>

                    <div className="inline-flex rounded-sm border border-border bg-white p-0.5">
                      {['AM', 'PM'].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => togglePeriod(p)}
                          className={`px-2 py-0.5 rounded-[5px] text-[11px] font-semibold transition-colors ${
                            period === p
                              ? 'bg-brand text-white'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 flex-1">
                    {/* Hour column */}
                    <div className="flex flex-col">
                      <span className="text-[10px] font-semibold text-caption text-center mb-1">
                        Hr
                      </span>
                      <div
                        ref={hourListRef}
                        className="h-44 overflow-y-auto bg-white border border-border rounded-sm p-1 space-y-0.5"
                      >
                        {HOURS_12.map((h) => {
                          const active = hour12 === h;
                          return (
                            <button
                              key={h}
                              type="button"
                              data-active={active}
                              onClick={() => setHour12(h)}
                              className={`w-full py-1 rounded-[5px] text-xs font-medium text-center transition-colors tabular-nums ${
                                active
                                  ? 'bg-brand text-white font-semibold'
                                  : 'text-ink hover:bg-brand-wash hover:text-brand-dark'
                              }`}
                            >
                              {pad(h)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Minute column */}
                    <div className="flex flex-col">
                      <span className="text-[10px] font-semibold text-caption text-center mb-1">
                        Min
                      </span>
                      <div
                        ref={minuteListRef}
                        className="h-44 overflow-y-auto bg-white border border-border rounded-sm p-1 space-y-0.5"
                      >
                        {MINUTES_60.map((m) => {
                          const active = minute === m;
                          return (
                            <button
                              key={m}
                              type="button"
                              data-active={active}
                              onClick={() => commitTime(hour24, m)}
                              className={`w-full py-1 rounded-[5px] text-xs font-medium text-center transition-colors tabular-nums ${
                                active
                                  ? 'bg-brand text-white font-semibold'
                                  : 'text-ink hover:bg-brand-wash hover:text-brand-dark'
                              }`}
                            >
                              {pad(m)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-3.5 py-2 border-t border-border bg-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleTodayOrNow}
                  className="text-xs font-semibold text-brand hover:text-brand-dark transition-colors"
                >
                  {mode === 'date' ? 'Today' : 'Now'}
                </button>
                {clearable && value && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange?.('');
                      setOpen(false);
                    }}
                    className="text-xs font-medium text-muted hover:text-ink transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3 py-1 rounded-sm bg-brand text-white hover:bg-brand-dark text-xs font-semibold transition-colors"
              >
                Done
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
