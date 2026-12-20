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
  MapPin,
  Pencil,
  Check,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from './ToastContext';
import CustomSelect from './CustomSelect';
import DateTimePicker from './DateTimePicker';
import ModalPortal from './ModalPortal';
import { MARKER_COLOR_OPTIONS, getMarkerColorHex } from '../utils/markerColors';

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
  const { addToast } = useToast();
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

  // Event linking (multi-event support)
  const [allEvents, setAllEvents] = useState([]);
  const [eventSearch, setEventSearch] = useState('');
  const [selectedEvents, setSelectedEvents] = useState([]);

  // Show Insights display / minimum votes threshold
  const [chartMode, setChartMode] = useState('disabled'); // 'threshold' | 'disabled'
  const [minVotesToShowCharts, setMinVotesToShowCharts] = useState('0');

  // Event Markers for this poll
  const [pollMarkers, setPollMarkers] = useState([]);
  const [loadingMarkers, setLoadingMarkers] = useState(false);
  const [markerModalOpen, setMarkerModalOpen] = useState(false);
  const [editingMarker, setEditingMarker] = useState(null);
  const [markerTitle, setMarkerTitle] = useState('');
  const [markerDescription, setMarkerDescription] = useState('');
  const [markerDateTime, setMarkerDateTime] = useState('');
  const [markerColor, setMarkerColor] = useState('red');
  const [markerError, setMarkerError] = useState('');
  const [savingMarker, setSavingMarker] = useState(false);
  const [confirmSavePayload, setConfirmSavePayload] = useState(null);

  const [error, setError] = useState('');

  // Load all events for search
  useEffect(() => {
    api.events.list().then(setAllEvents).catch(() => {});
  }, []);

  // Load existing event markers when editing an existing poll
  useEffect(() => {
    if (!initialData?._id) {
      setPollMarkers([]);
      return;
    }
    let active = true;
    setLoadingMarkers(true);
    api.eventMarkers
      .list({ pollId: initialData._id })
      .then((res) => {
        if (active) setPollMarkers(Array.isArray(res) ? res : []);
      })
      .catch(() => {
        if (active) setPollMarkers([]);
      })
      .finally(() => {
        if (active) setLoadingMarkers(false);
      });
    return () => {
      active = false;
    };
  }, [initialData?._id]);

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

      // Pre-populate Show Insights mode & minVotesToShowCharts
      const minV = vs.minVotesToShowCharts;
      if (vs.chartsDisabled) {
        setChartMode('disabled');
        setMinVotesToShowCharts(
          minV !== null && minV !== undefined ? String(Math.max(0, Number(minV))) : '0'
        );
      } else {
        setChartMode('threshold');
        setMinVotesToShowCharts(
          minV !== null && minV !== undefined ? String(Math.max(0, Number(minV))) : '0'
        );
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

  const submitWithStatus = (targetStatus) => {
    setError('');

    if (!question.trim()) {
      setError('Please enter a poll question.');
      return;
    }

    const filledOptions = options.filter((o) => o.text.trim() !== '');
    if (targetStatus !== 'Draft' && filledOptions.length < 2) {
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
        ? Math.max(0, parseInt(minVotesToShowCharts, 10) || 0)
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
      status: targetStatus,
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
        showInsightsToViewers: resultsVisibility !== 'never' && chartMode !== 'disabled',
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
      ...(!initialData?._id && pollMarkers.length > 0
        ? {
            eventMarkers: pollMarkers.map((m) => ({
              title: m.title,
              description: m.description,
              markerDate: m.markerDate,
              color: m.color,
            })),
          }
        : {}),
    };

    setConfirmSavePayload(payload);
  };

  const confirmAndSubmitPoll = () => {
    if (!confirmSavePayload) return;
    const payload = confirmSavePayload;
    setConfirmSavePayload(null);
    onSubmit(payload);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitWithStatus(status);
  };

  const openAddMarker = () => {
    setEditingMarker(null);
    setMarkerTitle('');
    setMarkerDescription('');
    setMarkerDateTime('');
    setMarkerColor('red');
    setMarkerError('');
    setMarkerModalOpen(true);
  };

  const openEditMarker = (marker) => {
    setEditingMarker(marker);
    setMarkerTitle(marker.title || '');
    setMarkerDescription(marker.description || '');
    setMarkerDateTime(toLocalInputValue(marker.markerDate));
    setMarkerColor(marker.color || 'red');
    setMarkerError('');
    setMarkerModalOpen(true);
  };

  const handleSaveMarker = async () => {
    setMarkerError('');
    if (!markerTitle.trim()) {
      setMarkerError('Marker title is required.');
      return;
    }
    if (!markerDateTime) {
      setMarkerError('Marker date & time is required.');
      return;
    }
    const parsedDate = new Date(markerDateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      setMarkerError('Please select a valid date & time.');
      return;
    }

    const basePayload = {
      title: markerTitle.trim(),
      description: markerDescription.trim(),
      markerDate: parsedDate.toISOString(),
      color: markerColor,
    };

    if (!initialData?._id) {
      if (editingMarker) {
        setPollMarkers((prev) =>
          prev
            .map((m) => (m._localId === editingMarker._localId ? { ...m, ...basePayload } : m))
            .sort((a, b) => new Date(b.markerDate) - new Date(a.markerDate))
        );
      } else {
        setPollMarkers((prev) =>
          [{ _localId: `local-${Date.now()}-${Math.random()}`, ...basePayload }, ...prev].sort(
            (a, b) => new Date(b.markerDate) - new Date(a.markerDate)
          )
        );
      }
      setMarkerModalOpen(false);
      return;
    }

    setSavingMarker(true);
    try {
      if (editingMarker?._id) {
        const updated = await api.eventMarkers.update(editingMarker._id, basePayload);
        setPollMarkers((prev) =>
          prev
            .map((m) => (m._id === updated._id ? updated : m))
            .sort((a, b) => new Date(b.markerDate) - new Date(a.markerDate))
        );
        addToast('Event marker updated');
      } else {
        const created = await api.eventMarkers.create({
          ...basePayload,
          pollIds: [initialData._id],
        });
        setPollMarkers((prev) =>
          [created, ...prev].sort((a, b) => new Date(b.markerDate) - new Date(a.markerDate))
        );
        addToast('Event marker added');
      }
      setMarkerModalOpen(false);
    } catch (err) {
      setMarkerError(err.message);
    } finally {
      setSavingMarker(false);
    }
  };

  const handleRemoveMarker = async (marker) => {
    if (!initialData?._id) {
      setPollMarkers((prev) => prev.filter((m) => m._localId !== marker._localId));
      return;
    }

    const existingPolls =
      marker.polls || marker.pollIds || (marker.pollId ? [marker.pollId] : []);
    const otherPollIds = existingPolls
      .map((p) => String(p._id || p))
      .filter((pid) => pid !== String(initialData._id));
    const existingCats =
      marker.categories || marker.categoryIds || (marker.categoryId ? [marker.categoryId] : []);
    const existingEvents =
      marker.events || marker.eventIds || (marker.eventId ? [marker.eventId] : []);

    try {
      if (otherPollIds.length > 0 || existingCats.length > 0 || existingEvents.length > 0) {
        await api.eventMarkers.update(marker._id, { pollIds: otherPollIds });
        setPollMarkers((prev) => prev.filter((m) => m._id !== marker._id));
        addToast(`Removed marker "${marker.title}" from this poll`);
      } else {
        await api.eventMarkers.remove(marker._id);
        setPollMarkers((prev) => prev.filter((m) => m._id !== marker._id));
        addToast(`Deleted marker "${marker.title}"`);
      }
    } catch (err) {
      addToast(err.message, 'warning');
    }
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

        {/* 2. Show Insights & Minimum Votes Gate */}
        {resultsVisibility !== 'never' && (
        <div className="pt-5 border-t border-border space-y-3">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <BarChart3 className="w-4 h-4 text-brand" />
              Show Insights
            </label>
            <p className="text-xs text-caption mt-0.5">
              Disable insights for readers or set the minimum votes required before charts and insights appear (0+ votes).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                value: 'disabled',
                label: 'Disable Insights',
                desc: 'Hide insights tab, charts & percentages from readers',
                icon: EyeOff,
              },
              {
                value: 'threshold',
                label: 'Minimum Votes to Show Insights',
                desc: 'Show charts & insights once vote threshold is reached (default 0)',
                icon: Lock,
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
                      (minVotesToShowCharts === '' || minVotesToShowCharts === null || minVotesToShowCharts === undefined)
                    ) {
                      setMinVotesToShowCharts('0');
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
                    Votes needed before insights appear
                  </p>
                  <p className="text-[11px] text-caption mt-0.5">
                    {Number(minVotesToShowCharts || 0) === 0 ? (
                      <>Insights &amp; charts are shown right away (0+ votes).</>
                    ) : (
                      <>
                        Insights stay hidden to public readers until{' '}
                        <strong className="text-ink">{minVotesToShowCharts}</strong> votes are recorded.
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setMinVotesToShowCharts((v) =>
                        String(Math.max(0, (parseInt(v, 10) || 0) - 5))
                      )
                    }
                    className="w-9 h-9 rounded-md border border-border bg-white text-ink font-semibold hover:border-brand transition-colors"
                    aria-label="Decrease minimum votes"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={minVotesToShowCharts}
                    onChange={(e) => setMinVotesToShowCharts(e.target.value)}
                    className="w-20 h-9 px-2.5 rounded-md border border-border bg-white text-sm font-semibold text-center text-ink focus:outline-none focus:border-brand tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMinVotesToShowCharts((v) =>
                        String((parseInt(v, 10) || 0) + 5)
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
                {[0, 5, 10, 25, 50, 100].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMinVotesToShowCharts(String(preset))}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      Number(minVotesToShowCharts || 0) === preset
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
              Insights tab, charts, and percentages are hidden from readers. Full counts remain visible in Admin.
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

      {/* E. Event Markers */}
      {!compact && (
        <div className="bg-white border border-border rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-lg text-ink flex items-center gap-2">
                <MapPin className="w-5 h-5 text-brand" />
                E. Event Markers
              </h3>
              <p className="text-xs text-caption mt-0.5">
                Highlight key moments (title, description, date &amp; time) on this poll&apos;s Insights timeline.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddMarker}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white text-xs font-semibold transition-colors shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Event Marker
            </button>
          </div>

          {loadingMarkers ? (
            <p className="text-xs text-caption py-2">Loading event markers…</p>
          ) : pollMarkers.length === 0 ? (
            <p className="text-xs text-caption bg-surface border border-border rounded-md px-3.5 py-3">
              No event markers added for this poll yet. Click &ldquo;Add Event Marker&rdquo; above to add one.
            </p>
          ) : (
            <div className="divide-y divide-border border border-border rounded-md overflow-hidden">
              {pollMarkers.map((m) => {
                const hex = getMarkerColorHex(m.color);
                const dt = new Date(m.markerDate);
                const dateLabel = Number.isNaN(dt.getTime())
                  ? ''
                  : `${dt.toLocaleDateString(undefined, {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })} · ${dt.toLocaleTimeString(undefined, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`;
                return (
                  <div
                    key={m._id || m._localId}
                    className="px-4 py-3 flex items-start justify-between gap-3 bg-white hover:bg-surface/40 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                        <p className="text-sm font-semibold text-ink truncate">{m.title}</p>
                      </div>
                      {m.description && (
                        <p className="text-xs text-muted line-clamp-2 pl-4.5">{m.description}</p>
                      )}
                      {dateLabel && (
                        <p className="text-[11px] text-caption flex items-center gap-1 pl-4.5">
                          <Clock className="w-3 h-3 shrink-0" />
                          {dateLabel}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditMarker(m)}
                        className="p-1.5 rounded-sm text-muted hover:text-brand hover:bg-brand-wash transition-colors"
                        title="Edit marker"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveMarker(m)}
                        className="p-1.5 rounded-sm text-muted hover:text-ink hover:bg-surface transition-colors"
                        title="Remove marker from poll"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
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
          type="button"
          disabled={saving}
          onClick={() => {
            setStatus('Draft');
            submitWithStatus('Draft');
          }}
          className="px-5 py-2.5 rounded-md bg-surface border border-border text-ink hover:bg-brand-wash text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Draft'}
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving...' : status === 'Draft' ? 'Save Draft' : submitLabel}
        </button>
      </div>

      {/* Add / Edit Event Marker Modal */}
      {markerModalOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-lg max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-lg text-ink">
                    {editingMarker ? 'Edit Event Marker' : 'Add Event Marker'}
                  </h3>
                  <p className="text-xs text-caption mt-0.5">
                    This marker will be assigned to this poll&apos;s Insights timeline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMarkerModalOpen(false)}
                  className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {markerError && (
                <div className="p-3 rounded-md bg-brand-wash border border-brand-border text-xs text-ink">
                  {markerError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Title <span className="text-accent">*</span>
                  </label>
                  <input
                    type="text"
                    value={markerTitle}
                    onChange={(e) => setMarkerTitle(e.target.value)}
                    placeholder="e.g., Official Announcement"
                    autoFocus
                    className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Description <span className="text-xs font-normal text-caption">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={markerDescription}
                    onChange={(e) => setMarkerDescription(e.target.value)}
                    placeholder="Context about what happened at this moment…"
                    className="w-full px-4 py-2 rounded-md border border-border text-sm text-ink placeholder:text-caption focus:outline-none focus:border-brand resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Date &amp; Time <span className="text-accent">*</span>
                  </label>
                  <DateTimePicker
                    mode="datetime"
                    value={markerDateTime}
                    onChange={setMarkerDateTime}
                    clearable={false}
                    className="w-full"
                    placeholder="Select marker date & time…"
                    ariaLabel="Marker Date and Time"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Marker Color
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {MARKER_COLOR_OPTIONS.map((opt) => {
                      const selected = markerColor === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setMarkerColor(opt.key)}
                          style={{
                            borderColor: selected ? opt.hex : undefined,
                            backgroundColor: selected ? `${opt.hex}14` : undefined,
                          }}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-xs font-semibold transition-colors ${
                            selected
                              ? 'text-ink ring-1 ring-inset'
                              : 'bg-surface border-border text-muted hover:text-ink'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: opt.hex }}
                          />
                          <span>{opt.label}</span>
                          {selected && <Check className="w-3.5 h-3.5" style={{ color: opt.hex }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMarkerModalOpen(false)}
                  disabled={savingMarker}
                  className="px-4 py-2 rounded-md bg-surface text-muted hover:text-ink text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveMarker}
                  disabled={savingMarker}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  {savingMarker
                    ? 'Saving…'
                    : editingMarker
                      ? 'Save Marker'
                      : 'Add Marker'}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Save Poll Status Confirmation Modal */}
      {confirmSavePayload && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display font-bold text-lg text-ink">
                Confirm Save Status
              </h3>
              <p className="text-sm text-muted">
                You are saving this poll as{' '}
                <strong className="text-brand-dark">{confirmSavePayload.status}</strong>.
                {confirmSavePayload.status === 'Active'
                  ? ' Voters will be able to participate immediately when linked.'
                  : confirmSavePayload.status === 'Draft'
                    ? ' It will remain saved as a draft.'
                    : ' Voting will be closed.'}
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSavePayload(null)}
                  disabled={saving}
                  className="px-4 py-2 rounded-md bg-surface text-sm font-medium text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmAndSubmitPoll}
                  disabled={saving}
                  className="px-5 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : `Save as ${confirmSavePayload.status}`}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </form>
  );
}
