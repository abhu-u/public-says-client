import { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Eye,
  Edit3,
  Calendar,
  Search,
  X,
  Unlink,
  Info,
} from 'lucide-react';
import { api } from '../api/client';

function toLocalInputValue(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function PollForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitLabel = 'Save Poll',
  saving = false,
  compact = false,
}) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState([{ text: '' }, { text: '' }]);
  const [status, setStatus] = useState('Active');

  // Voting settings
  const [showResultsImmediately, setShowResultsImmediately] = useState(true);
  const [allowEditVote, setAllowEditVote] = useState(false);
  const [closesAt, setClosesAt] = useState('');

  // Correct answer config
  const [revealMode, setRevealMode] = useState('none');
  const [correctOptionIndex, setCorrectOptionIndex] = useState(0);
  const [revealAt, setRevealAt] = useState('');

  // Event linking
  const [allEvents, setAllEvents] = useState([]);
  const [eventSearch, setEventSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Minimum votes threshold
  const [minVotesToShowCharts, setMinVotesToShowCharts] = useState('');

  const [error, setError] = useState('');

  // Load all events for search
  useEffect(() => {
    api.events.list().then(setAllEvents).catch(() => {});
  }, []);

  useEffect(() => {
    if (initialData) {
      setQuestion(initialData.question || '');
      const opts =
        initialData.options?.length >= 2
          ? initialData.options.map((o) => ({ _id: o._id, text: o.text }))
          : [{ text: '' }, { text: '' }];
      setOptions(opts);
      setStatus(initialData.status || 'Active');

      setShowResultsImmediately(
        initialData.votingSettings?.showResultsImmediately ?? true
      );
      setAllowEditVote(initialData.votingSettings?.allowEditVote ?? false);
      setClosesAt(toLocalInputValue(initialData.votingSettings?.closesAt));

      const mode = initialData.correctAnswerConfig?.revealMode || 'none';
      setRevealMode(mode);
      setRevealAt(toLocalInputValue(initialData.correctAnswerConfig?.revealAt));

      if (initialData.correctAnswerConfig?.correctOptionId) {
        const idx = opts.findIndex(
          (o) => String(o._id) === String(initialData.correctAnswerConfig.correctOptionId)
        );
        setCorrectOptionIndex(idx >= 0 ? idx : 0);
      } else {
        setCorrectOptionIndex(0);
      }

      // Pre-populate linked event
      if (initialData.linkedEvent) {
        setSelectedEvent(initialData.linkedEvent);
      } else if (initialData.eventId && typeof initialData.eventId === 'object') {
        setSelectedEvent(initialData.eventId);
      } else {
        setSelectedEvent(null);
      }

      // Pre-populate minVotesToShowCharts
      const minV = initialData.votingSettings?.minVotesToShowCharts;
      setMinVotesToShowCharts(minV !== null && minV !== undefined ? String(minV) : '');
    }
  }, [initialData]);

  const handleOptionChange = (idx, value) => {
    setOptions((prev) => prev.map((o, i) => (i === idx ? { ...o, text: value } : o)));
  };

  const addOption = () => {
    if (options.length >= 10) return;
    setOptions((prev) => [...prev, { text: '' }]);
  };

  const removeOption = (idx) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
    if (correctOptionIndex === idx) {
      setCorrectOptionIndex(0);
    } else if (correctOptionIndex > idx) {
      setCorrectOptionIndex((c) => c - 1);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!question.trim()) {
      setError('Please enter a poll question.');
      return;
    }

    const filledOptions = options.filter((o) => o.text.trim() !== '');
    if (filledOptions.length < 2) {
      setError('Please provide at least 2 answer options.');
      return;
    }

    if (revealMode === 'scheduled' && !revealAt) {
      setError('Please choose a date and time to reveal the correct answer.');
      return;
    }

    const selectedOpt = options[correctOptionIndex];
    const mappedIndex =
      revealMode !== 'none' && selectedOpt
        ? filledOptions.findIndex((o) => o === selectedOpt)
        : -1;

    if (revealMode !== 'none' && mappedIndex < 0) {
      setError('Please select a non-empty option as the correct answer.');
      return;
    }

    const payload = {
      question: question.trim(),
      options: filledOptions.map((o) => ({
        ...(o._id ? { _id: o._id } : {}),
        text: o.text.trim(),
      })),
      status,
      votingSettings: {
        showResultsImmediately,
        allowEditVote,
        closesAt: closesAt ? new Date(closesAt).toISOString() : null,
        minVotesToShowCharts:
          minVotesToShowCharts !== '' && minVotesToShowCharts !== null
            ? parseInt(minVotesToShowCharts, 10)
            : null,
      },
      correctAnswerConfig: {
        revealMode,
        correctOptionIndex: revealMode !== 'none' ? mappedIndex : null,
        revealAt:
          revealMode === 'scheduled' && revealAt
            ? new Date(revealAt).toISOString()
            : null,
      },
      eventId: selectedEvent?._id || null,
    };

    onSubmit(payload);
  };

  // Filtered event list for search dropdown
  const filteredEvents = eventSearch.trim()
    ? allEvents.filter((e) =>
        e.name.toLowerCase().includes(eventSearch.trim().toLowerCase())
      )
    : allEvents;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-md bg-brand-wash border border-brand-border text-sm text-ink">
          {error}
        </div>
      )}

      {/* A. Basic Information */}
      <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-semibold text-lg text-ink">
              A. Basic Information
            </h3>
            <p className="text-xs text-caption mt-0.5">
              Define the poll question and answer choices.
            </p>
          </div>
          {!compact && (
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-2 rounded-md border border-border bg-surface text-sm font-medium text-ink focus:outline-none focus:border-brand"
            >
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Closed">Closed</option>
            </select>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink mb-2">
            Poll Question <span className="text-accent">*</span>
          </label>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Who will win the World Cup?"
            className="w-full px-4 py-3 rounded-md border border-border bg-white text-ink placeholder:text-caption text-sm focus:outline-none focus:border-brand"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-ink">
              Answer Options <span className="text-caption font-normal">(min 2)</span>
            </label>
            <button
              type="button"
              onClick={addOption}
              disabled={options.length >= 10}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Add Option
            </button>
          </div>

          <div className="space-y-2.5">
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-sm bg-brand-wash text-brand-dark text-xs font-semibold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Option ${idx + 1}`}
                  className="flex-1 px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    className="p-2 rounded-sm text-caption hover:text-ink hover:bg-surface transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* B. Voting Settings */}
      <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display font-semibold text-lg text-ink">
            B. Voting &amp; Results Settings
          </h3>
          <p className="text-xs text-caption mt-0.5">
            Controls voting behaviour and when percentages are shown to users.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex items-start gap-3 p-3.5 rounded-md border border-border bg-surface cursor-pointer hover:border-brand-border transition-colors">
            <input
              type="checkbox"
              checked={showResultsImmediately}
              onChange={(e) => setShowResultsImmediately(e.target.checked)}
              className="mt-1 h-4 w-4 accent-brand rounded"
            />
            <div>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Eye className="w-4 h-4 text-brand" /> Show results immediately
              </span>
              <span className="block text-xs text-caption mt-0.5">
                Display live vote percentages right after a user votes.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3.5 rounded-md border border-border bg-surface cursor-pointer hover:border-brand-border transition-colors">
            <input
              type="checkbox"
              checked={allowEditVote}
              onChange={(e) => setAllowEditVote(e.target.checked)}
              className="mt-1 h-4 w-4 accent-brand rounded"
            />
            <div>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Edit3 className="w-4 h-4 text-brand" /> Allow users to edit answers
              </span>
              <span className="block text-xs text-caption mt-0.5">
                Voters can change their choice before the poll closes.
              </span>
            </div>
          </label>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-2">
            <Clock className="w-4 h-4 text-brand" /> Poll Closing Date &amp; Time
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="datetime-local"
              value={closesAt}
              onChange={(e) => setClosesAt(e.target.value)}
              className="px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
            />
            {closesAt && (
              <button
                type="button"
                onClick={() => setClosesAt('')}
                className="px-3 py-2 text-xs font-medium text-muted hover:text-ink bg-surface rounded-sm"
              >
                Clear
              </button>
            )}
          </div>
          <p className="text-xs text-caption mt-1">
            Leave blank if the poll stays open indefinitely.
          </p>
        </div>

        {/* Minimum Votes to Show Charts */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <label className="text-sm font-semibold text-ink">
              Minimum Votes to Show Charts
            </label>
            <div className="relative group">
              <Info className="w-4 h-4 text-caption cursor-help" />
              <div className="hidden group-hover:block absolute left-0 bottom-full mb-2 w-72 p-3 rounded-md bg-ink text-white text-xs leading-relaxed z-50">
                Set the minimum number of votes required before displaying poll charts and graphical results to registered, logged-in users. Leave empty or set to 0 to display charts from the beginning.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min="0"
              value={minVotesToShowCharts}
              onChange={(e) => setMinVotesToShowCharts(e.target.value)}
              placeholder="Leave empty to show charts from the beginning"
              className="w-72 px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
            />
            {minVotesToShowCharts !== '' && (
              <button
                type="button"
                onClick={() => setMinVotesToShowCharts('')}
                className="px-3 py-2 text-xs font-medium text-muted hover:text-ink bg-surface rounded-sm"
              >
                Clear
              </button>
            )}
          </div>
          <p className="text-xs text-caption mt-1">
            Leave empty to show charts from the beginning.
          </p>
        </div>
      </div>

      {/* C. Correct Answer Configuration */}
      <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display font-semibold text-lg text-ink flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-accent" />
            C. Correct Answer Configuration
          </h3>
          <p className="text-xs text-caption mt-0.5">
            Independent from voting results. Choose if and when the factual correct answer is revealed.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { value: 'none', label: 'No Correct Answer', desc: 'Opinion poll only' },
            { value: 'immediate', label: 'Reveal Immediately', desc: 'Show right after voting' },
            { value: 'scheduled', label: 'Schedule Reveal', desc: 'Reveal at a set time' },
          ].map((mode) => (
            <button
              key={mode.value}
              type="button"
              onClick={() => setRevealMode(mode.value)}
              className={`text-left p-3.5 rounded-md border transition-colors ${
                revealMode === mode.value
                  ? 'border-brand bg-brand-wash'
                  : 'border-border bg-surface hover:border-brand-border'
              }`}
            >
              <div className="text-sm font-semibold text-ink">{mode.label}</div>
              <div className="text-xs text-caption mt-0.5">{mode.desc}</div>
            </button>
          ))}
        </div>

        {revealMode !== 'none' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-sm font-semibold text-ink mb-2">
                Select Correct Option
              </label>
              <select
                value={correctOptionIndex}
                onChange={(e) => setCorrectOptionIndex(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                {options.map((opt, idx) => (
                  <option key={idx} value={idx}>
                    {idx + 1}. {opt.text.trim() || `(Option ${idx + 1})`}
                  </option>
                ))}
              </select>
            </div>

            {revealMode === 'scheduled' && (
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">
                  Reveal Date &amp; Time <span className="text-accent">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={revealAt}
                  onChange={(e) => setRevealAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* D. Link to Event */}
      {!compact && (
        <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display font-semibold text-lg text-ink flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand" />
              D. Link to Event
            </h3>
            <p className="text-xs text-caption mt-0.5">
              Optionally associate this poll with a scheduled event.
            </p>
          </div>

          {selectedEvent ? (
            /* Linked event card */
            <div className="flex items-center justify-between gap-4 p-4 rounded-md border border-brand-border bg-brand-wash/40">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-sm bg-brand-wash flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-brand" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-semibold text-base text-ink truncate">
                    {selectedEvent.name}
                  </p>
                  {selectedEvent.eventDate && (
                    <p className="text-xs text-caption mt-0.5">
                      {new Date(selectedEvent.eventDate).toLocaleDateString(undefined, {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      &bull;{' '}
                      {new Date(selectedEvent.eventDate).toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setSelectedEvent(null); setEventSearch(''); }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white border border-border text-xs font-semibold text-muted hover:text-ink shrink-0"
              >
                <Unlink className="w-3.5 h-3.5" /> Unlink
              </button>
            </div>
          ) : (
            /* Event search */
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  placeholder="Search events by name…"
                  className="w-full pl-10 pr-9 py-2.5 rounded-md border border-border bg-surface text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand focus:bg-white"
                />
                {eventSearch && (
                  <button
                    type="button"
                    onClick={() => setEventSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-caption hover:text-ink"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {allEvents.length === 0 ? (
                <p className="text-xs text-caption px-1 py-2">
                  No events found. Create events in the Events tab first.
                </p>
              ) : filteredEvents.length === 0 ? (
                <p className="text-xs text-caption px-1 py-2">
                  No events match &ldquo;{eventSearch}&rdquo;.
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto border border-border rounded-md divide-y divide-border">
                  {filteredEvents.map((ev) => (
                    <button
                      key={ev._id}
                      type="button"
                      onClick={() => { setSelectedEvent(ev); setEventSearch(''); }}
                      className="w-full text-left px-4 py-3 hover:bg-brand-wash/40 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">
                          {ev.name}
                        </p>
                        <p className="text-xs text-caption mt-0.5">
                          {new Date(ev.eventDate).toLocaleDateString(undefined, {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          &bull;{' '}
                          {new Date(ev.eventDate).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold shrink-0">
                        Link
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="px-5 py-2.5 rounded-md bg-surface text-muted hover:text-ink text-sm font-medium transition-colors"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
