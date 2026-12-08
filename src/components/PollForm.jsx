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
  BarChart3,
  EyeOff,
  Lock,
} from 'lucide-react';
import { api } from '../api/client';
import CustomSelect from './CustomSelect';
import DateTimePicker from './DateTimePicker';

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
  const [resultsVisibility, setResultsVisibility] = useState('immediate'); // 'immediate' | 'after_close' | 'scheduled'
  const [resultsVisibleAt, setResultsVisibleAt] = useState('');
  const [allowEditVote, setAllowEditVote] = useState(false);
  const [closesAt, setClosesAt] = useState('');

  // Correct answer config
  const [revealMode, setRevealMode] = useState('none');
  const [correctOptionIndex, setCorrectOptionIndex] = useState(0);
  const [revealAt, setRevealAt] = useState('');

  // Event linking (multi-event support) & Event Marker
  const [allEvents, setAllEvents] = useState([]);
  const [markers, setMarkers] = useState([]);
  const [markerId, setMarkerId] = useState('');
  const [eventSearch, setEventSearch] = useState('');
  const [selectedEvents, setSelectedEvents] = useState([]);

  // Chart display / minimum votes threshold
  const [chartMode, setChartMode] = useState('always'); // 'always' | 'threshold' | 'disabled'
  const [minVotesToShowCharts, setMinVotesToShowCharts] = useState('10');

  const [error, setError] = useState('');

  // Load all events & markers for search
  useEffect(() => {
    api.events.list().then(setAllEvents).catch(() => {});
    api.eventMarkers.list().then(setMarkers).catch(() => {});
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

      const vs = initialData.votingSettings || {};
      const visMode =
        vs.resultsVisibility ||
        (vs.showResultsImmediately === false ? 'after_close' : 'immediate');
      setResultsVisibility(visMode);
      setResultsVisibleAt(toLocalInputValue(vs.resultsVisibleAt));
      setAllowEditVote(vs.allowEditVote ?? false);
      setClosesAt(toLocalInputValue(vs.closesAt));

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

      // Pre-populate linked events (supports array linkedEvents / eventIds and legacy single linkedEvent / eventId)
      const initialEventsRaw =
        Array.isArray(initialData.linkedEvents) && initialData.linkedEvents.length > 0
          ? initialData.linkedEvents
          : Array.isArray(initialData.eventIds) && initialData.eventIds.length > 0
            ? initialData.eventIds.filter((e) => e && typeof e === 'object')
            : initialData.linkedEvent
              ? [initialData.linkedEvent]
              : initialData.eventId && typeof initialData.eventId === 'object'
                ? [initialData.eventId]
                : [];
      setSelectedEvents(initialEventsRaw);
      setMarkerId(initialData.markerId?._id || initialData.markerId || '');

      // Pre-populate chart mode & minVotesToShowCharts
      const minV = vs.minVotesToShowCharts;
      if (vs.chartsDisabled) {
        setChartMode('disabled');
        setMinVotesToShowCharts(minV > 0 ? String(minV) : '10');
      } else if (minV !== null && minV !== undefined && Number(minV) > 0) {
        setChartMode('threshold');
        setMinVotesToShowCharts(String(minV));
      } else {
        setChartMode('always');
        setMinVotesToShowCharts('10');
      }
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

    if (resultsVisibility === 'scheduled' && !resultsVisibleAt) {
      setError('Please choose a date and time for scheduled results visibility.');
      return;
    }

    if (revealMode === 'scheduled' && !revealAt) {
      setError('Please choose a date and time to reveal the correct answer.');
      return;
    }

    const parsedMinVotes =
      resultsVisibility !== 'never' && chartMode === 'threshold'
        ? Math.max(1, parseInt(minVotesToShowCharts, 10) || 10)
        : null;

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
        showResultsImmediately: resultsVisibility === 'immediate',
        resultsVisibility,
        resultsVisibleAt:
          resultsVisibility === 'scheduled' && resultsVisibleAt
            ? new Date(resultsVisibleAt).toISOString()
            : null,
        allowEditVote,
        closesAt: closesAt ? new Date(closesAt).toISOString() : null,
        chartsDisabled: resultsVisibility === 'never' || chartMode === 'disabled',
        minVotesToShowCharts: parsedMinVotes,
      },
      correctAnswerConfig: {
        revealMode,
        correctOptionIndex: revealMode !== 'none' ? mappedIndex : null,
        revealAt:
          revealMode === 'scheduled' && revealAt
            ? new Date(revealAt).toISOString()
            : null,
      },
      eventIds: selectedEvents.map((e) => e._id),
      eventId: selectedEvents[0]?._id || null,
      markerId: markerId || null,
    };

    onSubmit(payload);
  };

  const selectedEventIdSet = new Set(selectedEvents.map((e) => String(e._id)));

  const toggleEventSelection = (ev) => {
    setSelectedEvents((prev) =>
      prev.some((e) => String(e._id) === String(ev._id))
        ? prev.filter((e) => String(e._id) !== String(ev._id))
        : [...prev, ev]
    );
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
            <CustomSelect
              value={status}
              onChange={setStatus}
              size="sm"
              variant="surface"
              className="w-32 shrink-0"
              triggerClassName="font-medium"
              ariaLabel="Poll status"
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Draft', label: 'Draft' },
                { value: 'Closed', label: 'Closed' },
              ]}
            />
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

      {/* B. Voting & Results Settings */}
      <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-6">
        <div>
          <h3 className="font-display font-semibold text-lg text-ink">
            B. Voting &amp; Results Settings
          </h3>
          <p className="text-xs text-caption mt-0.5">
            Configure when voters see results, chart visibility thresholds, and closing schedule.
          </p>
        </div>

        {/* 1. When Results Become Visible */}
        <div className="space-y-3">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Eye className="w-4 h-4 text-brand" />
              When should results be shown?
            </label>
            <p className="text-xs text-caption mt-0.5">
              Choose whether readers see live percentages right after voting or later.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                value: 'immediate',
                label: 'Show Immediately',
                desc: 'Live results appear right after voting',
              },
              {
                value: 'after_close',
                label: 'After Closing Date',
                desc: 'Hidden until the poll closes',
              },
              {
                value: 'scheduled',
                label: 'Scheduled Time',
                desc: 'Reveal at a specific date & time',
              },
              {
                value: 'never',
                label: 'Never Show Results',
                desc: 'Keep results private to admins only',
              },
            ].map((opt) => {
              const active = resultsVisibility === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setResultsVisibility(opt.value)}
                  className={`text-left p-3.5 rounded-md border transition-all ${
                    active
                      ? 'border-brand bg-brand-wash ring-1 ring-brand/20'
                      : 'border-border bg-surface hover:border-brand-border'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{opt.label}</span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        active ? 'border-brand bg-brand' : 'border-border bg-white'
                      }`}
                    >
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <p className="text-xs text-caption mt-1">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          {resultsVisibility === 'scheduled' && (
            <div className="p-4 rounded-md bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Results Reveal Date &amp; Time <span className="text-accent">*</span>
                </p>
                <p className="text-[11px] text-caption mt-0.5">
                  Voters will see a confirmation message until this timestamp is reached.
                </p>
              </div>
              <DateTimePicker
                mode="datetime"
                value={resultsVisibleAt}
                onChange={setResultsVisibleAt}
                className="w-full sm:w-64 shrink-0"
                placeholder="Select reveal date & time…"
                ariaLabel="Results Reveal Date and Time"
              />
            </div>
          )}

          {resultsVisibility === 'after_close' && !closesAt && (
            <p className="text-xs text-muted bg-surface border border-border rounded-md px-3.5 py-2.5">
              Set a <strong>Poll Closing Date &amp; Time</strong> below, or manually mark the poll as Closed to reveal results.
            </p>
          )}

          {resultsVisibility === 'never' && (
            <p className="text-xs text-muted bg-surface border border-border rounded-md px-3.5 py-2.5">
              Results, percentages, and charts will never be shown to public readers. Vote totals remain visible only in Admin.
            </p>
          )}
        </div>

        {/* 2. Chart Visibility & Minimum Votes Gate */}
        {resultsVisibility !== 'never' && (
        <div className="pt-5 border-t border-border space-y-3">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <BarChart3 className="w-4 h-4 text-brand" />
              Minimum Votes to Show Charts
            </label>
            <p className="text-xs text-caption mt-0.5">
              Prevent early percentages from skewing opinion, show charts right away, or disable charts completely.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                value: 'always',
                label: 'Show from Start',
                desc: 'Charts visible with 0+ votes',
                icon: BarChart3,
              },
              {
                value: 'threshold',
                label: 'Minimum Vote Gate',
                desc: 'Unlock after enough votes (default 10)',
                icon: Lock,
              },
              {
                value: 'disabled',
                label: 'Disable Charts',
                desc: 'Hide charts & percentages from readers',
                icon: EyeOff,
              },
            ].map((opt) => {
              const active = chartMode === opt.value;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setChartMode(opt.value);
                    if (
                      opt.value === 'threshold' &&
                      (!minVotesToShowCharts || Number(minVotesToShowCharts) < 1)
                    ) {
                      setMinVotesToShowCharts('10');
                    }
                  }}
                  className={`text-left p-3.5 rounded-md border transition-all ${
                    active
                      ? 'border-brand bg-brand-wash ring-1 ring-brand/20'
                      : 'border-border bg-surface hover:border-brand-border'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-brand' : 'text-caption'}`} />
                      {opt.label}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        active ? 'border-brand bg-brand' : 'border-border bg-white'
                      }`}
                    >
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <p className="text-xs text-caption mt-1">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          {chartMode === 'threshold' && (
            <div className="p-4 rounded-md bg-surface border border-border space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-ink">
                    Votes needed before charts appear
                  </p>
                  <p className="text-[11px] text-caption mt-0.5">
                    Charts stay hidden to public readers until{' '}
                    <strong className="text-ink">{minVotesToShowCharts || 10}</strong> votes are recorded.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setMinVotesToShowCharts((v) =>
                        String(Math.max(1, (parseInt(v, 10) || 10) - 5))
                      )
                    }
                    className="w-9 h-9 rounded-md border border-border bg-white text-ink font-semibold hover:border-brand transition-colors"
                    aria-label="Decrease minimum votes"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={minVotesToShowCharts}
                    onChange={(e) => setMinVotesToShowCharts(e.target.value)}
                    className="w-20 h-9 px-2.5 rounded-md border border-border bg-white text-sm font-semibold text-center text-ink focus:outline-none focus:border-brand tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMinVotesToShowCharts((v) =>
                        String((parseInt(v, 10) || 10) + 5)
                      )
                    }
                    className="w-9 h-9 rounded-md border border-border bg-white text-ink font-semibold hover:border-brand transition-colors"
                    aria-label="Increase minimum votes"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-caption mr-1">Quick presets:</span>
                {[5, 10, 25, 50, 100].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMinVotesToShowCharts(String(preset))}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      Number(minVotesToShowCharts) === preset
                        ? 'bg-brand text-white border-brand'
                        : 'bg-white text-muted border-border hover:border-brand hover:text-brand'
                    }`}
                  >
                    {preset} votes
                  </button>
                ))}
              </div>
            </div>
          )}

          {chartMode === 'disabled' && (
            <p className="text-xs text-muted bg-surface border border-border rounded-md px-3.5 py-2.5">
              Graphical charts, percentages, and trend analytics are hidden from readers. Full counts remain visible in Admin.
            </p>
          )}
        </div>
        )}

        {/* 3. Voter Editing & Closing Schedule */}
        <div className="pt-5 border-t border-border grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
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
                Voters can switch their choice before the poll closes (tracked in Switch Flow analytics).
              </span>
            </div>
          </label>

          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-ink mb-2">
              <Clock className="w-4 h-4 text-brand" /> Poll Closing Date &amp; Time
            </label>
            <DateTimePicker
              mode="datetime"
              value={closesAt}
              onChange={setClosesAt}
              className="w-full"
              placeholder="Leave blank to stay open…"
              ariaLabel="Poll Closing Date and Time"
            />
            <p className="text-xs text-caption mt-1">
              Optional deadline after which voting locks.
            </p>
          </div>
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
              <CustomSelect
                value={correctOptionIndex}
                onChange={(val) => setCorrectOptionIndex(Number(val))}
                className="w-full"
                ariaLabel="Select Correct Option"
                options={options.map((opt, idx) => ({
                  value: idx,
                  label: `${idx + 1}. ${opt.text.trim() || `(Option ${idx + 1})`}`,
                }))}
              />
            </div>

            {revealMode === 'scheduled' && (
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">
                  Reveal Date &amp; Time <span className="text-accent">*</span>
                </label>
                <DateTimePicker
                  mode="datetime"
                  value={revealAt}
                  onChange={setRevealAt}
                  className="w-full"
                  placeholder="Select reveal date & time…"
                  ariaLabel="Reveal Date and Time"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* D. Link to Events */}
      {!compact && (
        <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-lg text-ink flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand" />
                D. Link to Events
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Optionally associate this poll with one or more scheduled events (shown as timeline markers in Insights).
              </p>
            </div>
            {selectedEvents.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold shrink-0">
                {selectedEvents.length} linked
              </span>
            )}
          </div>

          {selectedEvents.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedEvents.map((ev) => (
                <div
                  key={ev._id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-brand-border bg-brand-wash/50 text-xs"
                >
                  <Calendar className="w-3.5 h-3.5 text-brand shrink-0" />
                  <span className="font-semibold text-ink">{ev.name}</span>
                  {ev.eventDate && (
                    <span className="text-caption">
                      ({new Date(ev.eventDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })})
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleEventSelection(ev)}
                    className="p-0.5 rounded hover:bg-white text-muted hover:text-ink transition-colors"
                    title={`Unlink ${ev.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Event search & multi-select toggle list */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Search events by name to add or remove…"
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
              <div className="max-h-52 overflow-y-auto border border-border rounded-md divide-y divide-border">
                {filteredEvents.map((ev) => {
                  const isLinked = selectedEventIdSet.has(String(ev._id));
                  return (
                    <button
                      key={ev._id}
                      type="button"
                      onClick={() => toggleEventSelection(ev)}
                      className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                        isLinked ? 'bg-brand-wash/40 hover:bg-brand-wash/60' : 'hover:bg-surface'
                      }`}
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
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                          isLinked
                            ? 'bg-brand text-white'
                            : 'bg-brand-wash text-brand-dark'
                        }`}
                      >
                        {isLinked ? 'Linked ✓' : '+ Link'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Event Marker Override */}
      {!compact && (
        <div className="bg-surface border border-border rounded-lg p-5 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base text-ink">
                Event Marker
              </h3>
              <p className="text-xs text-caption">
                {(() => {
                  const inherited = selectedEvents.find((e) => e.markerId)?.markerId;
                  return inherited && !markerId
                    ? `Inheriting "${inherited.name || 'Event Marker'}" from linked event. Select below to override.`
                    : 'Assign a marker directly to this poll, or leave default to inherit from linked event.';
                })()}
              </p>
            </div>
            <select
              value={markerId}
              onChange={(e) => setMarkerId(e.target.value)}
              className="px-3.5 py-2 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand sm:w-64"
            >
              <option value="">Default (Inherit from Event / None)</option>
              {markers.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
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
