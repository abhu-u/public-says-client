import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  Check,
  Download,
  Eye,
  FileText,
  Flame,
  FolderKanban,
  LayoutGrid,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import CustomSelect from '../components/CustomSelect';
import PollAnalyticsSection from '../components/PollAnalyticsSection';
import AnalyticsTimeCalendar from '../components/analytics/AnalyticsTimeCalendar';
import CategoryLeaderboardChart from '../components/analytics/CategoryLeaderboardChart';
import AudienceInsightsPanel from '../components/analytics/AudienceInsightsPanel';
import ArticleDeepDivePanel from '../components/analytics/ArticleDeepDivePanel';
import EventDeepDivePanel from '../components/analytics/EventDeepDivePanel';
import UserDirectoryPanel from '../components/analytics/UserDirectoryPanel';

const SUB_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'articles', label: 'Articles', icon: FileText },
  { id: 'polls', label: 'Polls', icon: BarChart3 },
  { id: 'events', label: 'Events & Markers', icon: Calendar },
  { id: 'audience', label: 'Audience', icon: Users },
  { id: 'users', label: 'Users', icon: Users },
];

const TIME_PRESETS = [
  { id: 'all', label: 'All Time' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'custom', label: 'Custom' },
];

const OVERVIEW_WIDGETS = [
  { id: 'inventory', label: 'Platform Inventory Totals' },
  { id: 'kpis', label: 'Executive Pulse (4 KPIs)' },
  { id: 'categories', label: 'Category Winners Chart' },
  { id: 'calendar', label: 'Views & Votes Calendar' },
  { id: 'popular', label: 'What’s Popular Right Now' },
  { id: 'audience', label: 'Audience Segregation' },
];

const DEFAULT_WIDGETS = {
  inventory: true,
  kpis: true,
  categories: true,
  calendar: true,
  popular: true,
  audience: true,
};

function computePresetDates(preset) {
  if (preset === 'all' || preset === 'custom') return { startDate: '', endDate: '' };
  const days = preset === '7d' ? 6 : preset === '30d' ? 29 : 89;
  const end = new Date();
  const start = new Date();
  start.setUTCDate(end.getUTCDate() - days);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export default function AnalyticsPage() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  // Clean 5-Filter State (all 5 work reliably across every section)
  const [timePreset, setTimePreset] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [gender, setGender] = useState('');

  // Deep-dive sub-tab selections
  const [inspectArticleId, setInspectArticleId] = useState('');
  const [inspectPollId, setInspectPollId] = useState('');
  const [inspectEventId, setInspectEventId] = useState('');
  const [popularTab, setPopularTab] = useState('articles');
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Compact "Customize" popover
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const customizeRef = useRef(null);
  const [widgets, setWidgets] = useState(() => {
    try {
      const saved = localStorage.getItem('ps_analytics_widgets_v2');
      if (saved) return { ...DEFAULT_WIDGETS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_WIDGETS;
  });

  useEffect(() => {
    if (!customizeOpen) return;
    const onOutside = (e) => {
      if (customizeRef.current && !customizeRef.current.contains(e.target)) {
        setCustomizeOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [customizeOpen]);

  const toggleWidget = (id) => {
    setWidgets((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem('ps_analytics_widgets_v2', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const resolvedDates = useMemo(() => {
    if (timePreset === 'custom') {
      return { startDate: customStart, endDate: customEnd };
    }
    return computePresetDates(timePreset);
  }, [timePreset, customStart, customEnd]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.analytics
      .overview({
        startDate: resolvedDates.startDate,
        endDate: resolvedDates.endDate,
        categoryId,
        location,
        ageGroup,
        gender,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) addToast(err.message || 'Failed to load analytics', 'warning');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resolvedDates.startDate, resolvedDates.endDate, categoryId, location, ageGroup, gender]);

  useEffect(() => {
    if (activeTab !== 'users' && usersList.length > 0) return;
    let active = true;
    setLoadingUsers(true);
    api.analytics
      .users()
      .then((res) => {
        if (active) setUsersList(res?.items || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const resetFilters = () => {
    setTimePreset('all');
    setCustomStart('');
    setCustomEnd('');
    setCategoryId('');
    setLocation('');
    setAgeGroup('');
    setGender('');
  };

  const activeChips = useMemo(() => {
    const chips = [];
    if (timePreset !== 'all') {
      const label =
        timePreset === 'custom'
          ? `${customStart || '…'} → ${customEnd || '…'}`
          : `Last ${timePreset.replace('d', ' Days')}`;
      chips.push({
        key: 'time',
        label,
        clear: () => {
          setTimePreset('all');
          setCustomStart('');
          setCustomEnd('');
        },
      });
    }
    if (categoryId) {
      const catName =
        data?.filterOptions?.categories?.find((c) => c._id === categoryId)?.name || 'Category';
      chips.push({ key: 'category', label: catName, clear: () => setCategoryId('') });
    }
    if (location) {
      chips.push({ key: 'location', label: location, clear: () => setLocation('') });
    }
    if (ageGroup) {
      chips.push({ key: 'ageGroup', label: `Age ${ageGroup}`, clear: () => setAgeGroup('') });
    }
    if (gender) {
      chips.push({ key: 'gender', label: gender, clear: () => setGender('') });
    }
    return chips;
  }, [timePreset, customStart, customEnd, categoryId, location, ageGroup, gender, data]);

  const handleExportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const row = (cols) => cols.map(esc).join(',');
    const today = new Date().toISOString().slice(0, 10);
    let lines = [];
    const filename = `publicsays-${activeTab}-analytics-${today}.csv`;

    if (activeTab === 'users') {
      lines = [
        row([
          'Name',
          'Username',
          'Email',
          'Phone',
          'Auth Provider',
          'Age',
          'Age Group',
          'Gender',
          'Country',
          'State',
          'City',
          'Votes Cast',
          'Vote Switches',
          'Comments',
          'Views',
          'Streak',
          'Badges Count',
          'Verified',
          'Status',
          'Last Voted',
          'Joined',
        ]),
        ...usersList.map((u) =>
          row([
            u.name || '',
            u.username || '',
            u.email || '',
            u.phone || '',
            u.authProvider || '',
            u.age ?? '',
            u.ageGroup || '',
            u.gender || '',
            u.country || '',
            u.location || '',
            u.city || '',
            u.votesCount ?? 0,
            u.voteChangesCount ?? 0,
            u.commentsCount ?? 0,
            u.viewsCount ?? 0,
            u.streakCount ?? 0,
            u.badges?.length ?? 0,
            u.isVerified ? 'Yes' : 'No',
            u.isActive === false ? 'Deactivated' : 'Active',
            u.lastVotedAt ? new Date(u.lastVotedAt).toISOString().slice(0, 10) : '',
            u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 10) : '',
          ])
        ),
      ];
    } else if (data) {
      if (activeTab === 'articles') {
        const list = categoryId
          ? (filterOpts.articles || []).filter((a) => a.categoryId === categoryId)
          : filterOpts.articles || [];
        const popMap = new Map((data.popular?.articles || []).map((a) => [String(a._id), a]));
        lines = [
          row(['Metric', 'Value']),
          row(['Total Articles', data.totals?.articles ?? 0]),
          row(['Published Articles', data.totals?.publishedArticles ?? 0]),
          row(['Article Views (Filtered)', data.engagement?.articleViews ?? 0]),
          row(['Cumulative Views', data.engagement?.cumulativeArticleViews ?? 0]),
          '',
          row(['Title', 'Slug', 'Category', 'Status', 'Views', 'Poll Votes', 'Comments', 'Published']),
          ...list.map((a) => {
            const pop = popMap.get(String(a._id));
            return row([
              a.title,
              a.slug || '',
              a.categoryName || pop?.category?.name || '',
              a.status || '',
              pop?.views ?? a.views ?? 0,
              pop?.pollVotes ?? 0,
              pop?.commentsCount ?? 0,
              a.createdAt ? new Date(a.createdAt).toISOString().slice(0, 10) : '',
            ]);
          }),
        ];
      } else if (activeTab === 'polls') {
        lines = [
          row(['Metric', 'Value']),
          row(['Total Polls', data.totals?.polls ?? 0]),
          row(['Active Polls', data.totals?.activePolls ?? 0]),
          row(['Closed Polls', data.totals?.closedPolls ?? 0]),
          row(['Votes (Filtered)', data.engagement?.totalVotes ?? 0]),
          row(['New Votes', data.engagement?.newVotes ?? 0]),
          row(['Option Switches', data.engagement?.optionSwitches ?? 0]),
          row(['Voter Conviction %', data.engagement?.convictionRatePct ?? 100]),
          '',
          row(['Poll Question', 'Status', 'Views', 'Total Votes', 'Switches', 'Leading Option', 'Leading %']),
          ...(data.popular?.polls || []).map((p) =>
            row([
              p.question,
              p.status,
              p.views ?? 0,
              p.totalVotes ?? 0,
              p.switches ?? 0,
              p.topOption?.text || '',
              p.topOption ? `${p.topOption.pct}%` : '',
            ])
          ),
        ];
      } else if (activeTab === 'events') {
        lines = [
          row(['Metric', 'Value']),
          row(['Total Events', data.totals?.events ?? 0]),
          row(['Event Markers', data.totals?.eventMarkers ?? 0]),
          row(['Event Views (Filtered)', data.engagement?.eventViews ?? 0]),
          '',
          row(['Event Name', 'Slug', 'Event Date', 'Views', 'Linked Polls', 'Total Votes']),
          ...(data.popular?.events || []).map((ev) =>
            row([
              ev.customTitle || ev.name,
              ev.slug || '',
              ev.eventDate ? new Date(ev.eventDate).toISOString().slice(0, 10) : '',
              ev.views ?? 0,
              ev.pollsCount ?? 0,
              ev.totalVotes ?? 0,
            ])
          ),
        ];
      } else if (activeTab === 'audience') {
        const aud = data.audience || {};
        const addDim = (label, dim) => {
          lines.push(row([label, 'Total', 'Share %']));
          for (const item of dim?.items || []) {
            lines.push(row([item.label, item.count ?? item.total ?? 0, `${item.sharePct ?? item.percentage ?? 0}%`]));
          }
          lines.push('');
        };
        addDim('State / Location', aud.locations);
        addDim('City', aud.cities);
        addDim('Age Group', aud.ageGroups);
        addDim('Gender', aud.genders);
        addDim('Auth Provider', aud.authProviders);
      } else {
        lines = [
          row(['Section', 'Metric', 'Value']),
          row(['Totals', 'Categories', data.totals?.categories ?? 0]),
          row(['Totals', 'Articles', data.totals?.articles ?? 0]),
          row(['Totals', 'Polls', data.totals?.polls ?? 0]),
          row(['Totals', 'Events', data.totals?.events ?? 0]),
          row(['Totals', 'Event Markers', data.totals?.eventMarkers ?? 0]),
          row(['Totals', 'Users', data.totals?.users ?? 0]),
          row(['Engagement', 'Active Users', data.engagement?.activeUsers ?? 0]),
          row(['Engagement', 'Article Views', data.engagement?.articleViews ?? 0]),
          row(['Engagement', 'Poll Views', data.engagement?.pollViews ?? 0]),
          row(['Engagement', 'Event Views', data.engagement?.eventViews ?? 0]),
          row(['Engagement', 'Total Poll Votes', data.engagement?.totalVotes ?? 0]),
          row(['Engagement', 'New Votes', data.engagement?.newVotes ?? 0]),
          row(['Engagement', 'Option Switches', data.engagement?.optionSwitches ?? 0]),
          '',
          row(['Category', 'Articles', 'Polls', 'Events', 'Article Views', 'Poll Views', 'Poll Votes', 'Unique Voters', 'Comments']),
          ...(data.categoryPerformance || []).map((c) =>
            row([
              c.name,
              c.articlesCount,
              c.pollsCount,
              c.eventsCount,
              c.articleViews,
              c.pollViews,
              c.totalVotes,
              c.uniqueVoters,
              c.commentsCount,
            ])
          ),
          '',
          row(['Date', 'Article Views', 'Poll Views', 'Event Views', 'Votes', 'New Votes', 'Switches']),
          ...(data.timeline || []).map((t) =>
            row([
              t.date,
              t.articleViews ?? 0,
              t.pollViews ?? 0,
              t.eventViews ?? 0,
              t.votes ?? 0,
              t.newVotes ?? 0,
              t.switches ?? 0,
            ])
          ),
        ];
      }
    }

    if (lines.length === 0) return;
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    addToast(`${SUB_TABS.find((t) => t.id === activeTab)?.label || 'Analytics'} CSV exported`);
  };

  const totals = data?.totals || {};
  const engagement = data?.engagement || {};
  const filterOpts = data?.filterOptions || {};
  const popularPolls = data?.popular?.polls || [];
  const allPolls = filterOpts.polls || [];
  const activePollForTab = inspectPollId || popularPolls[0]?._id || allPolls[0]?._id || '';

  const activeUserPct =
    totals.users > 0 ? Math.round(((engagement.activeUsers || 0) / totals.users) * 100) : 0;

  const handleDemographicClick = (key, value) => {
    if (key === 'location') setLocation((prev) => (prev === value ? '' : value));
    if (key === 'ageGroup') setAgeGroup((prev) => (prev === value ? '' : value));
    if (key === 'gender') setGender((prev) => (prev === value ? '' : value));
  };

  return (
    <div className="space-y-5">
      {/* Header + Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            Owner Insights
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-ink">
            Platform Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'overview' && (
            <div className="relative" ref={customizeRef}>
              <button
                type="button"
                onClick={() => setCustomizeOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                  customizeOpen
                    ? 'bg-[#001A4D] border-[#001A4D] text-white'
                    : 'bg-white border-border text-ink hover:border-brand'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Customize
              </button>
              {customizeOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white border border-border shadow-[0_14px_34px_-10px_rgba(0,26,77,0.18)] p-3 z-40 space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-ink">Show on Overview</span>
                    <button
                      type="button"
                      onClick={() => {
                        setWidgets(DEFAULT_WIDGETS);
                        try {
                          localStorage.setItem(
                            'ps_analytics_widgets_v2',
                            JSON.stringify(DEFAULT_WIDGETS)
                          );
                        } catch {
                          // ignore
                        }
                      }}
                      className="text-[11px] font-semibold text-brand hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="space-y-1">
                    {OVERVIEW_WIDGETS.map((w) => {
                      const checked = Boolean(widgets[w.id]);
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => toggleWidget(w.id)}
                          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-surface text-left text-xs font-medium text-ink"
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                              checked
                                ? 'bg-brand border-brand text-white'
                                : 'bg-white border-border'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span>{w.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={activeTab === 'users' ? loadingUsers : !data}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-border text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export {SUB_TABS.find((t) => t.id === activeTab)?.label || ''} CSV
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="bg-white border border-border rounded-xl p-1.5 flex flex-wrap gap-1">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white shadow-[0_6px_16px_-6px_rgba(255,47,117,0.45)]'
                  : 'text-muted hover:text-ink hover:bg-surface'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Clean 5-Filter Bar (Time Pills + Category + Location + Age + Gender) */}
      <div className="bg-white border border-border rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center gap-3">
          {/* Quick Time Pills */}
          <div className="inline-flex p-1 rounded-lg bg-surface border border-border shrink-0 self-start">
            {TIME_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setTimePreset(p.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  timePreset === p.id
                    ? 'bg-[#001A4D] text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* 4 Universal Dropdowns */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
            <CustomSelect
              size="xs"
              value={categoryId}
              onChange={setCategoryId}
              ariaLabel="Filter by category"
              options={[
                { value: '', label: 'All Categories' },
                ...(filterOpts.categories || []).map((c) => ({ value: c._id, label: c.name })),
              ]}
            />

            <CustomSelect
              size="xs"
              value={location}
              onChange={setLocation}
              ariaLabel="Filter by location"
              options={[
                { value: '', label: 'All Locations' },
                ...(filterOpts.locations || []).map((loc) => ({ value: loc, label: loc })),
              ]}
            />

            <CustomSelect
              size="xs"
              value={ageGroup}
              onChange={setAgeGroup}
              ariaLabel="Filter by age group"
              options={[
                { value: '', label: 'All Ages' },
                ...(filterOpts.ageGroups || ['18-24', '25-34', '35-44', '45+']).map((ag) => ({
                  value: ag,
                  label: `Age ${ag}`,
                })),
              ]}
            />

            <CustomSelect
              size="xs"
              value={gender}
              onChange={setGender}
              ariaLabel="Filter by gender"
              options={[
                { value: '', label: 'All Genders' },
                ...(filterOpts.genders || ['Female', 'Male', 'Other']).map((g) => ({
                  value: g,
                  label: g,
                })),
              ]}
            />
          </div>

          {loading && (
            <span className="text-[11px] font-semibold text-brand shrink-0">Updating…</span>
          )}
        </div>

        {/* Custom Date Pickers (only when Custom is selected) */}
        {timePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-caption w-12">From</span>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-caption w-12">To</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/70">
            <span className="text-[11px] font-semibold text-caption">Active:</span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-wash border border-brand-border text-brand-dark text-[11px] font-semibold hover:bg-brand hover:text-white transition-colors"
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-brand ml-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset all
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      {!data && loading ? (
        <div className="bg-white border border-border rounded-2xl p-12 text-center text-sm text-caption">
          Loading platform analytics…
        </div>
      ) : !data ? null : activeTab === 'overview' ? (
        <div className="space-y-6">
          {/* 1. Slim Platform Inventory Strip */}
          {widgets.inventory && (
            <div className="bg-white border border-border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
              {[
                { label: 'Categories', val: totals.categories ?? 0, sub: `${totals.activeCategories ?? 0} active`, icon: FolderKanban },
                { label: 'Articles', val: totals.articles ?? 0, sub: `${totals.publishedArticles ?? 0} live`, icon: FileText },
                { label: 'Polls', val: totals.polls ?? 0, sub: `${totals.activePolls ?? 0} active`, icon: BarChart3 },
                { label: 'Events', val: totals.events ?? 0, sub: `${totals.upcomingEvents ?? 0} upcoming`, icon: Calendar },
                { label: 'Event Markers', val: totals.eventMarkers ?? 0, sub: 'milestones', icon: MapPin },
                { label: 'Users', val: totals.users ?? 0, sub: `${totals.verifiedUsers ?? 0} verified`, icon: Users },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-brand">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display font-bold text-base text-ink tabular-nums">
                          {item.val}
                        </span>
                        <span className="text-xs font-semibold text-ink">{item.label}</span>
                      </div>
                      <p className="text-[10px] text-caption leading-none">{item.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 2. Executive Owner Pulse (4 High-Signal KPI Cards) */}
          {widgets.kpis && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-border rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-caption uppercase tracking-wider">
                  <span>Active Audience</span>
                  <Activity className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display font-bold text-3xl text-ink tabular-nums">
                    {engagement.activeUsers ?? 0}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    {activeUserPct}% of {totals.users ?? 0}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {engagement.uniqueVoters ?? 0} voters · {engagement.activeViewers ?? 0} readers ·{' '}
                  {engagement.activeCommenters ?? 0} commenters
                </p>
              </div>

              <div className="bg-white border border-border rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-caption uppercase tracking-wider">
                  <span>Platform Views</span>
                  <Eye className="w-4 h-4 text-[#001A4D]" />
                </div>
                <p className="font-display font-bold text-3xl text-ink tabular-nums">
                  {engagement.totalViews ?? 0}
                </p>
                <p className="text-xs text-muted">
                  <strong className="text-ink">{engagement.articleViews ?? 0}</strong> articles ·{' '}
                  <strong className="text-ink">{engagement.pollViews ?? 0}</strong> polls ·{' '}
                  <strong className="text-ink">{engagement.eventViews ?? 0}</strong> events
                </p>
              </div>

              <div className="bg-white border border-brand-border rounded-2xl p-5 space-y-2 bg-gradient-to-br from-white to-[#FFF0F5]">
                <div className="flex items-center justify-between text-xs font-semibold text-brand-dark uppercase tracking-wider">
                  <span>Voting Pulse</span>
                  <Flame className="w-4 h-4 text-brand" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display font-bold text-3xl text-ink tabular-nums">
                    {engagement.totalVotes ?? 0}
                  </span>
                  <span className="text-xs font-semibold text-brand-dark">
                    {engagement.convictionRatePct ?? 100}% locked-in
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {engagement.newVotes ?? 0} new picks · {engagement.optionSwitches ?? 0} option switches
                </p>
              </div>

              <div className="bg-white border border-border rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-caption uppercase tracking-wider">
                  <span>Top Category</span>
                  <Award className="w-4 h-4 text-[#FF2F75]" />
                </div>
                <p className="font-display font-bold text-2xl text-ink truncate">
                  {data.topCategory?.name || '—'}
                </p>
                <p className="text-xs text-muted">
                  {data.topCategory
                    ? `${data.topCategory.totalVotes} votes · ${data.topCategory.totalViews} views`
                    : 'No category activity yet'}
                </p>
              </div>
            </div>
          )}

          {/* 3. Category Performance */}
          {widgets.categories && (
            <CategoryLeaderboardChart
              categories={data.categoryPerformance || []}
              selectedCategoryId={categoryId}
              onSelectCategory={setCategoryId}
            />
          )}

          {/* 4. Views & Votes Over Time + Monthly Calendar */}
          {widgets.calendar && (
            <AnalyticsTimeCalendar
              timeline={data.timeline || []}
              trendSummary={data.trendSummary || {}}
              calendar={data.calendar || null}
              availableMonths={data.availableMonths || []}
              globalFilters={{
                startDate: resolvedDates.startDate,
                endDate: resolvedDates.endDate,
                categoryId,
                location,
                ageGroup,
                gender,
              }}
              articles={filterOpts.articles || []}
              polls={filterOpts.polls || []}
              enableScopePicker
            />
          )}

          {/* 5. What's Popular Right Now */}
          {widgets.popular && (
            <section className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg sm:text-xl text-ink flex items-center gap-2">
                    <Flame className="w-5 h-5 text-brand" />
                    What’s Popular Right Now
                  </h2>
                  <p className="text-xs text-caption mt-0.5">
                    Top performing content under your current filters. Click any item to inspect its deep-dive analytics.
                  </p>
                </div>

                <div className="inline-flex p-1 rounded-lg bg-surface border border-border self-start sm:self-auto">
                  {[
                    { id: 'articles', label: 'Top Articles' },
                    { id: 'polls', label: 'Top Polls' },
                    { id: 'events', label: 'Top Events' },
                  ].map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setPopularTab(pt.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        popularTab === pt.id
                          ? 'bg-[#001A4D] text-white'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </div>

              {popularTab === 'articles' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(data.popular?.articles || []).slice(0, 6).map((art, i) => (
                    <button
                      key={art._id}
                      type="button"
                      onClick={() => {
                        setInspectArticleId(art._id);
                        setActiveTab('articles');
                      }}
                      className="text-left p-4 rounded-xl bg-surface/65 hover:bg-brand-wash/40 border border-border hover:border-brand/50 transition-all flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-white border border-border text-[10px] font-bold text-ink">
                            #{i + 1}
                          </span>
                          <span className="text-[11px] font-semibold text-brand-dark">
                            {art.categoryName}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-ink line-clamp-1">{art.title}</p>
                        <p className="text-[11px] text-caption">
                          {art.commentsCount} comments · {art.pollVotes} linked poll votes
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display font-bold text-lg text-ink tabular-nums">
                          {art.views}
                        </p>
                        <p className="text-[10px] text-caption uppercase">views</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {popularTab === 'polls' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(data.popular?.polls || []).slice(0, 6).map((p, i) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => {
                        setInspectPollId(p._id);
                        setActiveTab('polls');
                      }}
                      className="text-left p-4 rounded-xl bg-surface/65 hover:bg-brand-wash/40 border border-border hover:border-brand/50 transition-all flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-white border border-border text-[10px] font-bold text-ink">
                            #{i + 1}
                          </span>
                          <span className="text-[11px] font-semibold text-brand-dark">
                            {p.categories?.[0] || 'General'}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-ink line-clamp-1">{p.question}</p>
                        <p className="text-[11px] text-caption">
                          {p.views} views · {p.switches} switches ·{' '}
                          {p.topOption ? `Leader: ${p.topOption.text} (${p.topOption.pct}%)` : 'No votes'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display font-bold text-lg text-brand-dark tabular-nums">
                          {p.votes}
                        </p>
                        <p className="text-[10px] text-caption uppercase">votes</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {popularTab === 'events' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(data.popular?.events || []).slice(0, 6).map((ev, i) => (
                    <button
                      key={ev._id}
                      type="button"
                      onClick={() => {
                        setInspectEventId(ev._id);
                        setActiveTab('events');
                      }}
                      className="text-left p-4 rounded-xl bg-surface/65 hover:bg-brand-wash/40 border border-border hover:border-brand/50 transition-all flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-white border border-border text-[10px] font-bold text-ink">
                            #{i + 1}
                          </span>
                          <span className="text-[11px] font-semibold text-brand-dark">
                            {ev.isUpcoming ? 'Upcoming' : 'Past'}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-ink line-clamp-1">
                          {ev.customTitle}
                        </p>
                        <p className="text-[11px] text-caption">
                          {ev.pollsCount} polls · {ev.markersCount} markers · {ev.linkedPollVotes} poll votes
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display font-bold text-lg text-ink tabular-nums">
                          {ev.views}
                        </p>
                        <p className="text-[10px] text-caption uppercase">views</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 6. Audience Snapshot */}
          {widgets.audience && (
            <AudienceInsightsPanel
              totals={totals}
              engagement={engagement}
              audience={data.audience || {}}
              onFilterDemographic={handleDemographicClick}
            />
          )}
        </div>
      ) : activeTab === 'articles' ? (
        <ArticleDeepDivePanel
          totals={totals}
          engagement={engagement}
          popularArticles={data.popular?.articles || []}
          allArticles={
            categoryId
              ? (filterOpts.articles || []).filter((a) => a.categoryId === categoryId)
              : filterOpts.articles || []
          }
          filters={resolvedDates}
          selectedArticleId={inspectArticleId}
          onSelectArticle={setInspectArticleId}
        />
      ) : activeTab === 'polls' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-border rounded-xl p-4 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-caption">
                Total Polls
              </p>
              <p className="font-display font-bold text-3xl text-ink tabular-nums">
                {totals.polls ?? 0}
              </p>
              <p className="text-xs text-muted">
                {totals.activePolls ?? 0} active · {totals.closedPolls ?? 0} closed
              </p>
            </div>
            <div className="bg-white border border-brand-border rounded-xl p-4 space-y-1 bg-gradient-to-br from-white to-[#FFF0F5]">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-dark">
                Votes (Filtered)
              </p>
              <p className="font-display font-bold text-3xl text-ink tabular-nums">
                {engagement.totalVotes ?? 0}
              </p>
              <p className="text-xs text-muted">
                {engagement.newVotes ?? 0} new · {engagement.optionSwitches ?? 0} switches
              </p>
            </div>
            <div className="bg-white border border-border rounded-xl p-4 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-caption">
                Poll Views (Filtered)
              </p>
              <p className="font-display font-bold text-3xl text-ink tabular-nums">
                {engagement.pollViews ?? 0}
              </p>
              <p className="text-xs text-muted">
                {engagement.cumulativePollViews ?? 0} cumulative views
              </p>
            </div>
            <div className="bg-white border border-border rounded-xl p-4 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-caption">
                Voter Conviction
              </p>
              <p className="font-display font-bold text-3xl text-ink tabular-nums">
                {engagement.convictionRatePct ?? 100}%
              </p>
              <p className="text-xs text-muted">
                Avg {engagement.avgVotesPerPoll ?? 0} votes per poll
              </p>
            </div>
          </div>

          <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-brand" />
                Popular Polls
              </h2>
              <p className="text-xs text-caption mt-0.5">
                Click any poll below to open its full trend line, event markers, switch flow, and audience breakdown.
              </p>
            </div>

            {popularPolls.length === 0 ? (
              <div className="p-8 text-center text-xs text-caption bg-surface rounded-xl border border-border">
                No polls match the selected filters.
              </div>
            ) : (
              <div className="border border-border rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface border-b border-border text-caption uppercase">
                    <tr>
                      <th className="py-2.5 px-3.5">#</th>
                      <th className="py-2.5 px-3.5">Poll Question</th>
                      <th className="py-2.5 px-3.5">Status</th>
                      <th className="py-2.5 px-3.5 text-right">Views</th>
                      <th className="py-2.5 px-3.5 text-right">Votes</th>
                      <th className="py-2.5 px-3.5 text-right">Switches</th>
                      <th className="py-2.5 px-3.5">Leading Option</th>
                      <th className="py-2.5 px-3.5 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {popularPolls.map((p, idx) => {
                      const isSelected = activePollForTab === p._id;
                      return (
                        <tr
                          key={p._id}
                          onClick={() => setInspectPollId(p._id)}
                          className={`cursor-pointer transition-colors hover:bg-surface/75 ${
                            isSelected ? 'bg-brand-wash/50' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3.5 font-bold text-caption">{idx + 1}</td>
                          <td className="py-2.5 px-3.5 max-w-[280px]">
                            <p className="font-semibold text-ink truncate">{p.question}</p>
                            {p.categories?.length > 0 && (
                              <p className="text-[11px] text-caption truncate">
                                {p.categories.join(', ')}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5">{p.status}</td>
                          <td className="py-2.5 px-3.5 text-right tabular-nums">{p.views}</td>
                          <td className="py-2.5 px-3.5 text-right font-bold text-brand-dark tabular-nums">
                            {p.votes}
                          </td>
                          <td className="py-2.5 px-3.5 text-right tabular-nums">{p.switches}</td>
                          <td className="py-2.5 px-3.5 text-muted">
                            {p.topOption ? `${p.topOption.text} (${p.topOption.pct}%)` : '—'}
                          </td>
                          <td className="py-2.5 px-3.5 text-right">
                            <span className="font-semibold text-brand">
                              {isSelected ? 'Viewing' : 'Inspect →'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="bg-white border border-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                  Poll Insights (Admin View)
                </p>
                <p className="text-xs text-muted">
                  Full trend lines, event markers, switch flow, official answer accuracy, and demographic charts.
                </p>
              </div>
              <div className="w-full sm:w-80 shrink-0">
                <CustomSelect
                  size="xs"
                  value={activePollForTab}
                  onChange={setInspectPollId}
                  ariaLabel="Select poll to inspect"
                  options={allPolls.map((p) => ({ value: p._id, label: p.question }))}
                />
              </div>
            </div>

            {activePollForTab && <PollAnalyticsSection pollId={activePollForTab} isAdmin />}
          </div>
        </div>
      ) : activeTab === 'events' ? (
        <EventDeepDivePanel
          totals={totals}
          engagement={engagement}
          popularEvents={data.popular?.events || []}
          allEvents={filterOpts.events || []}
          filters={resolvedDates}
          selectedEventId={inspectEventId}
          onSelectEvent={setInspectEventId}
          onInspectPoll={(pid) => {
            setInspectPollId(pid);
            setActiveTab('polls');
          }}
        />
      ) : activeTab === 'users' ? (
        <UserDirectoryPanel users={usersList} loading={loadingUsers} />
      ) : (
        <AudienceInsightsPanel
          totals={totals}
          engagement={engagement}
          audience={data.audience || {}}
          onFilterDemographic={handleDemographicClick}
        />
      )}
    </div>
  );
}
