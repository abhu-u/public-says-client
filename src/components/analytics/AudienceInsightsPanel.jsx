import { useState } from 'react';
import {
  Activity,
  BarChart2,
  Globe,
  PieChart,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
} from 'lucide-react';

const PALETTE = ['#001A4D', '#FF5A00', '#10B981', '#FF2F75', '#0EA5E9', '#8B5CF6', '#F59E0B'];

function SimpleDonut({ items = [], total = 0, centerLabel = 'users' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const size = 160;
  const strokeWidth = 22;
  const cx = size / 2;
  const cy = size / 2;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;

  let acc = 0;
  const topItems = items.slice(0, 7);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#EEF2F8" strokeWidth={strokeWidth} />
        <g transform={`rotate(-90 ${cx} ${cy})`}>
          {topItems
            .filter((it) => it.pct > 0)
            .map((it, idx) => {
              const len = (it.pct / 100) * circ;
              const offset = -acc;
              acc += len;
              const isHover = hoverIdx === idx;
              const isDim = hoverIdx !== null && hoverIdx !== idx;
              return (
                <circle
                  key={it.label}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={PALETTE[idx % PALETTE.length]}
                  strokeWidth={isHover ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={`${Math.max(len - 1.2, 0.5)} ${circ}`}
                  strokeDashoffset={offset}
                  opacity={isDim ? 0.35 : 1}
                  className="transition-all duration-150 cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              );
            })}
        </g>
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          fill="#001A4D"
          fontSize="18"
          fontWeight="700"
          fontFamily="Outfit, sans-serif"
        >
          {hoverIdx !== null && topItems[hoverIdx] ? `${topItems[hoverIdx].pct}%` : total}
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          fill="#5C6D91"
          fontSize="10"
          fontWeight="600"
          fontFamily="DM Sans, sans-serif"
        >
          {hoverIdx !== null && topItems[hoverIdx]
            ? topItems[hoverIdx].label.slice(0, 14)
            : centerLabel}
        </text>
      </svg>

      <div className="flex-1 w-full space-y-1.5">
        {topItems.map((it, idx) => (
          <div
            key={it.label}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
              hoverIdx === idx ? 'bg-surface' : ''
            }`}
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
              />
              <span className="font-medium text-ink truncate">{it.label}</span>
            </span>
            <span className="text-caption tabular-nums shrink-0">
              <strong className="text-ink">{it.pct}%</strong> ({it.count})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HorizontalBars({ items = [], onPickValue }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="space-y-2.5">
      {items.slice(0, 10).map((it, idx) => {
        const w = Math.max(4, Math.round((it.count / max) * 100));
        const color = PALETTE[idx % PALETTE.length];
        return (
          <button
            key={it.label}
            type="button"
            onClick={() => onPickValue?.(it.label)}
            className="w-full text-left p-2.5 rounded-xl bg-surface/65 hover:bg-surface border border-border/80 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink truncate">{it.label}</span>
              <span className="tabular-nums text-caption">
                <strong className="text-ink">{it.count}</strong> ({it.pct}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-white overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${w}%`, backgroundColor: color }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}

function VerticalColumns({ items = [] }) {
  const visible = items.slice(0, 8);
  const maxCount = Math.max(1, ...visible.map((i) => i.count));
  const width = 540;
  const height = 200;
  const padL = 34;
  const padR = 12;
  const padT = 18;
  const padB = 38;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const slotW = innerW / Math.max(1, visible.length);
  const barW = Math.min(36, Math.max(14, slotW * 0.56));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      {[0, 0.5, 1].map((r) => {
        const y = padT + innerH - r * innerH;
        const v = Math.round(maxCount * r);
        return (
          <g key={r}>
            <line
              x1={padL}
              y1={y}
              x2={width - padR}
              y2={y}
              stroke="#E4E8F2"
              strokeDasharray={r === 0 ? undefined : '3 3'}
            />
            <text x={padL - 6} y={y + 3} textAnchor="end" fill="#5C6D91" fontSize="9.5">
              {v}
            </text>
          </g>
        );
      })}
      {visible.map((it, idx) => {
        const cx = padL + slotW * idx + slotW / 2;
        const barH = Math.max(4, (it.count / maxCount) * innerH);
        const y = padT + innerH - barH;
        const color = PALETTE[idx % PALETTE.length];
        return (
          <g key={it.label}>
            <rect x={cx - barW / 2} y={y} width={barW} height={barH} rx="5" fill={color} />
            <text
              x={cx}
              y={y - 4}
              textAnchor="middle"
              fill="#001A4D"
              fontSize="9.5"
              fontWeight="700"
            >
              {it.count}
            </text>
            <text
              x={cx}
              y={height - 18}
              textAnchor="middle"
              fill="#001A4D"
              fontSize="10"
              fontWeight="600"
            >
              {it.label.length > 10 ? `${it.label.slice(0, 9)}…` : it.label}
            </text>
            <text x={cx} y={height - 6} textAnchor="middle" fill="#5C6D91" fontSize="9">
              {it.pct}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function AudienceInsightsPanel({
  totals = {},
  engagement = {},
  audience = {},
  onFilterDemographic,
}) {
  const [lens, setLens] = useState('activeUsers'); // 'activeUsers' | 'registered' | 'voteEvents'
  const [chartStyle, setChartStyle] = useState('donut'); // 'donut' | 'bars' | 'columns'

  const activeDataset =
    lens === 'registered'
      ? audience.registered
      : lens === 'voteEvents'
        ? audience.voteEvents
        : audience.activeUsers;

  const dimensions = [
    {
      key: 'locations',
      title: 'Location Segregation',
      icon: Globe,
      filterKey: 'location',
      data: activeDataset?.locations || { knownCount: 0, items: [] },
    },
    {
      key: 'ageGroups',
      title: 'Age Group Cohorts',
      icon: Users,
      filterKey: 'ageGroup',
      data: activeDataset?.ageGroups || { knownCount: 0, items: [] },
    },
    {
      key: 'genders',
      title: 'Gender Split',
      icon: UserCheck,
      filterKey: 'gender',
      data: activeDataset?.genders || { knownCount: 0, items: [] },
    },
  ];

  const activePctOfRegistered =
    totals.users > 0 ? Math.round(((engagement.activeUsers || 0) / totals.users) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* User KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-caption font-semibold uppercase tracking-wider">
            <span>Total Users</span>
            <Users className="w-4 h-4 text-[#001A4D]" />
          </div>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {totals.users ?? 0}
          </p>
          <p className="text-xs text-muted">
            {totals.verifiedUsers ?? 0} verified accounts
          </p>
        </div>

        <div className="bg-white border border-brand-border rounded-xl p-4 space-y-1 bg-gradient-to-br from-white to-[#FFF7F2]">
          <div className="flex items-center justify-between text-xs text-brand-dark font-semibold uppercase tracking-wider">
            <span>Active Users (Filtered)</span>
            <Activity className="w-4 h-4 text-brand" />
          </div>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {engagement.activeUsers ?? 0}
          </p>
          <p className="text-xs text-muted">
            {activePctOfRegistered}% of total users active in current filters
          </p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-caption font-semibold uppercase tracking-wider">
            <span>Active Voters</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {engagement.uniqueVoters ?? 0}
          </p>
          <p className="text-xs text-muted">
            {engagement.activeViewers ?? 0} viewers · {engagement.activeCommenters ?? 0} commenters
          </p>
        </div>

        <div className="bg-white border border-border rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-caption font-semibold uppercase tracking-wider">
            <span>Matched Profiles</span>
            <Globe className="w-4 h-4 text-[#FF2F75]" />
          </div>
          <p className="font-display font-bold text-3xl text-ink tabular-nums">
            {engagement.matchedRegisteredUsers ?? totals.users ?? 0}
          </p>
          <p className="text-xs text-muted">
            Users matching demographic filters
          </p>
        </div>
      </div>

      {/* Audience Lens & Chart Style Controls */}
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-ink">
              Audience Segregation (Location, Age &amp; Gender)
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Switch between Active Users matching your filters, All Registered Profiles, or Vote Activity Demographics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-lg bg-surface border border-border">
              {[
                { key: 'activeUsers', label: 'Active Users (Filtered)' },
                { key: 'registered', label: 'Registered Users' },
                { key: 'voteEvents', label: 'Vote Activity' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setLens(item.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    lens === item.key
                      ? 'bg-[#001A4D] text-white'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="inline-flex p-1 rounded-lg bg-surface border border-border">
              {[
                { key: 'donut', label: 'Donut', icon: PieChart },
                { key: 'bars', label: 'Bars', icon: SlidersHorizontal },
                { key: 'columns', label: 'Columns', icon: BarChart2 },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setChartStyle(m.key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      chartStyle === m.key
                        ? 'bg-brand text-white'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3 Dimension Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {dimensions.map((dim) => {
            const Icon = dim.icon;
            const items = dim.data?.items || [];
            return (
              <div
                key={dim.key}
                className="border border-border rounded-xl p-4 bg-white space-y-4 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-ink flex items-center gap-2">
                    <Icon className="w-4 h-4 text-brand" />
                    {dim.title}
                  </h3>
                  <span className="text-[11px] text-caption font-semibold">
                    {dim.data?.knownCount || 0} tagged
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="py-10 text-center text-xs text-caption bg-surface rounded-lg border border-border">
                    No {dim.title.toLowerCase()} data recorded for this filter.
                  </div>
                ) : chartStyle === 'donut' ? (
                  <SimpleDonut
                    items={items}
                    total={dim.data?.knownCount || 0}
                    centerLabel={lens === 'voteEvents' ? 'votes' : 'users'}
                  />
                ) : chartStyle === 'columns' ? (
                  <VerticalColumns items={items} />
                ) : (
                  <HorizontalBars
                    items={items}
                    onPickValue={
                      onFilterDemographic
                        ? (val) => onFilterDemographic(dim.filterKey, val)
                        : undefined
                    }
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Auth Providers Mix */}
        {audience.authProviders?.items?.length > 0 && (
          <div className="pt-2 border-t border-border flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-semibold text-caption uppercase tracking-wider text-[11px]">
              Sign-in Channels:
            </span>
            {audience.authProviders.items.map((p) => (
              <span
                key={p.label}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-border font-medium text-ink"
              >
                <span className="capitalize">{p.label.replace('_', ' ')}</span>
                <strong className="text-brand-dark">
                  {p.count} ({p.pct}%)
                </strong>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
