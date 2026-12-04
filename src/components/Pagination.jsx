import { ChevronLeft, ChevronRight } from 'lucide-react';

function getPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < total - 2) pages.push('...');
  pages.push(total);
  return pages;
}

export default function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  compact = false,
  itemLabel = 'items',
}) {
  if (!totalPages || totalPages <= 1) {
    if (total > 0 && !compact) {
      return (
        <div className="flex items-center justify-between pt-3 text-xs text-caption">
          <span>
            Showing {total} {itemLabel}
          </span>
        </div>
      );
    }
    return null;
  }

  const start = (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);
  const pages = getPageNumbers(page, totalPages);

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        compact ? 'pt-3 border-t border-border' : 'pt-4'
      }`}
    >
      <p className="text-xs text-caption">
        Showing <span className="font-semibold text-ink">{start}</span>–
        <span className="font-semibold text-ink">{end}</span> of{' '}
        <span className="font-semibold text-ink">{total}</span> {itemLabel}
      </p>

      <div className="flex items-center gap-1 flex-wrap">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-border bg-white text-xs font-medium text-ink hover:bg-surface disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          {!compact && <span>Prev</span>}
        </button>

        {pages.map((p, idx) =>
          p === '...' ? (
            <span key={`dots-${idx}`} className="px-2 text-xs text-caption">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`min-w-[30px] h-[30px] px-2 rounded-sm text-xs font-semibold transition-colors ${
                p === page
                  ? 'bg-brand text-white'
                  : 'bg-white border border-border text-muted hover:text-ink hover:bg-surface'
              }`}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-border bg-white text-xs font-medium text-ink hover:bg-surface disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          {!compact && <span>Next</span>}
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

