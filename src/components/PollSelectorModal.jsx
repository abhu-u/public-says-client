import { useEffect, useState } from 'react';
import { Search, X, BarChart3, Check, FileText } from 'lucide-react';
import { api } from '../api/client';
import Pagination from './Pagination';
import CustomSelect from './CustomSelect';
import ModalPortal from './ModalPortal';

const LIMIT = 8;

export default function PollSelectorModal({
  open,
  selectedPollId,
  onSelect,
  onClose,
}) {
  const [polls, setPolls] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const effectiveLimit = search.trim() ? 100 : LIMIT;

  // Reset to page 1 when search or status changes
  useEffect(() => {
    setPage(1);
  }, [search, status]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.polls.list({
          page,
          limit: effectiveLimit,
          search: search.trim(),
          status,
        });
        if (!active) return;
        setPolls(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } catch {
        if (active) setPolls([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, page, search, status]);

  if (!open) return null;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-2xl w-full max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-brand" />
              Select Existing Poll
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Search and browse all polls ({total} total). Click a poll to link it to this article.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter bar */}
        <div className="px-5 py-3.5 bg-surface border-b border-border flex flex-col sm:flex-row gap-2.5 shrink-0">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search polls by question, option, article, or event…"
              autoFocus
              className="w-full pl-10 pr-8 py-2 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-caption hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <CustomSelect
            value={status}
            onChange={setStatus}
            size="sm"
            className="sm:w-36"
            ariaLabel="Filter polls by status"
            options={[
              { value: '', label: 'All Status' },
              { value: 'Active', label: 'Active' },
              { value: 'Draft', label: 'Draft' },
              { value: 'Closed', label: 'Closed' },
            ]}
          />
        </div>

        {/* Scrollable Results */}
        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {loading ? (
            <div className="p-10 text-center text-sm text-caption">
              Searching polls…
            </div>
          ) : polls.length === 0 ? (
            <div className="p-10 text-center text-sm text-caption">
              No polls match your search.
            </div>
          ) : (
            polls.map((poll) => {
              const isSelected = String(poll._id) === String(selectedPollId);
              return (
                <button
                  key={poll._id}
                  type="button"
                  onClick={() => {
                    onSelect(poll);
                    onClose();
                  }}
                  className={`w-full text-left px-5 py-3.5 transition-colors flex items-start justify-between gap-4 ${
                    isSelected
                      ? 'bg-brand-wash/60'
                      : 'hover:bg-brand-wash/30'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[11px] font-semibold text-muted">
                        {poll.status}
                      </span>
                      {poll.linkedArticles?.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-caption">
                          <FileText className="w-3 h-3" />
                          {poll.linkedArticles.length} linked article
                          {poll.linkedArticles.length === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-ink leading-snug">
                      {poll.question}
                    </p>
                    <p className="text-xs text-caption truncate">
                      {poll.options?.map((o) => o.text).join(' • ')}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 mt-1 ${
                      isSelected
                        ? 'bg-brand text-white'
                        : 'bg-brand-wash text-brand-dark'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    {isSelected ? 'Selected' : 'Select'}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer with Pagination */}
        <div className="px-5 pb-4 shrink-0 bg-white rounded-b-lg">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={effectiveLimit}
            onPageChange={setPage}
            compact
            itemLabel="polls"
          />
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

