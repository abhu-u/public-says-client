import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  User,
  Mail,
  MapPin,
  BarChart3,
  MessageSquare,
  Flame,
  X,
  Eye,
  Award,
  ShieldCheck,
  Bell,
  Tag,
  Flag,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../ToastContext';
import ModalPortal from '../ModalPortal';
import CustomSelect from '../CustomSelect';

export default function UserDirectoryPanel({ users = [], loading = false }) {
  const { addToast } = useToast();
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [profileModal, setProfileModal] = useState(null); // { loading, data }
  const [modalTab, setModalTab] = useState('votes');

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      if (providerFilter !== 'all' && u.authProvider !== providerFilter) return false;
      if (!q) return true;
      return [u.name, u.username, u.email, u.phone, u.city, u.location, u.country, u.gender]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'votes') return (b.votesCount || 0) - (a.votesCount || 0);
      if (sortBy === 'views') return (b.viewsCount || 0) - (a.viewsCount || 0);
      if (sortBy === 'streak') return (b.streakCount || 0) - (a.streakCount || 0);
      if (sortBy === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }, [users, search, providerFilter, sortBy]);

  const openUserProfile = async (userId) => {
    setModalTab('votes');
    setProfileModal({ loading: true, data: null });
    try {
      const data = await api.analytics.user(userId);
      setProfileModal({ loading: false, data });
    } catch (err) {
      addToast(err.message || 'Failed to load user profile', 'warning');
      setProfileModal(null);
    }
  };

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') setProfileModal(null);
    };
    if (profileModal) window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [profileModal]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              <User className="w-5 h-5 text-brand" />
              User Directory ({filteredUsers.length})
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Complete user-level directory. Click any row to inspect full account details, polls voted, vote switches, comments, views, and reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-caption absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, city, state…"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-white text-xs text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="w-36">
              <CustomSelect
                size="xs"
                value={providerFilter}
                onChange={setProviderFilter}
                ariaLabel="Filter by auth provider"
                options={[
                  { value: 'all', label: 'All Providers' },
                  { value: 'google', label: 'Google' },
                  { value: 'email', label: 'Email' },
                  { value: 'phone_otp', label: 'Phone OTP' },
                  { value: 'x', label: 'X' },
                  { value: 'facebook', label: 'Facebook' },
                ]}
              />
            </div>

            <div className="w-36">
              <CustomSelect
                size="xs"
                value={sortBy}
                onChange={setSortBy}
                ariaLabel="Sort users"
                options={[
                  { value: 'newest', label: 'Sort: Newest' },
                  { value: 'votes', label: 'Sort: Most Votes' },
                  { value: 'views', label: 'Sort: Most Views' },
                  { value: 'streak', label: 'Sort: Top Streak' },
                  { value: 'name', label: 'Sort: Name A–Z' },
                ]}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-caption">Loading users…</p>
        ) : filteredUsers.length === 0 ? (
          <p className="py-10 text-center text-sm text-caption">No users match the current filter.</p>
        ) : (
          <div className="border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-surface border-b border-border text-caption uppercase">
                <tr>
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Phone</th>
                  <th className="py-2.5 px-3">Provider</th>
                  <th className="py-2.5 px-3">Age</th>
                  <th className="py-2.5 px-3">Gender</th>
                  <th className="py-2.5 px-3">Country</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3">City</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Streak</th>
                  <th className="py-2.5 px-3 text-right">Badges</th>
                  <th className="py-2.5 px-3 text-right">Votes</th>
                  <th className="py-2.5 px-3 text-right">Switches</th>
                  <th className="py-2.5 px-3 text-right">Comments</th>
                  <th className="py-2.5 px-3 text-right">Views</th>
                  <th className="py-2.5 px-3 text-right">Last Voted</th>
                  <th className="py-2.5 px-3 text-right">Joined</th>
                  <th className="py-2.5 px-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => (
                  <tr
                    key={u._id}
                    onClick={() => openUserProfile(u._id)}
                    className="hover:bg-surface/70 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-ink">{u.name || 'Reader'}</p>
                      {u.username && (
                        <p className="text-[11px] text-brand font-medium">@{u.username}</p>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-ink">{u.email || '—'}</td>
                    <td className="py-2.5 px-3 text-muted">{u.phone || '—'}</td>
                    <td className="py-2.5 px-3">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-semibold text-muted">
                        {u.authProvider || 'email'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-muted">
                      {u.age ? `${u.age} (${u.ageGroup || '—'})` : u.ageGroup || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-muted">{u.gender || '—'}</td>
                    <td className="py-2.5 px-3 text-muted">{u.country || '—'}</td>
                    <td className="py-2.5 px-3 text-muted">{u.location || '—'}</td>
                    <td className="py-2.5 px-3 text-muted">{u.city || '—'}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            u.isActive === false
                              ? 'bg-accent/15 text-accent-dark'
                              : 'bg-brand-wash text-brand-dark'
                          }`}
                        >
                          {u.isActive === false ? 'Inactive' : 'Active'}
                        </span>
                        {u.isVerified && (
                          <span className="px-1.5 py-0.5 rounded-full bg-navy/10 text-navy text-[10px] font-semibold">
                            Verified
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-muted tabular-nums">
                      {u.streakCount ?? 0}d
                    </td>
                    <td className="py-2.5 px-3 text-right text-muted tabular-nums">
                      {u.badges?.length ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-brand tabular-nums">
                      {u.votesCount ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right text-muted tabular-nums">
                      {u.voteChangesCount ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right text-muted tabular-nums">
                      {u.commentsCount ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right text-muted tabular-nums">
                      {u.viewsCount ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right text-caption">
                      {u.lastVotedAt ? new Date(u.lastVotedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-caption">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openUserProfile(u._id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-wash text-brand-dark hover:bg-brand hover:text-white font-semibold transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full User Profile Detail Modal */}
      {profileModal && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75]" />
              <div className="p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {profileModal.data?.user?.avatarUrl ? (
                      <img
                        src={profileModal.data.user.avatarUrl}
                        alt={profileModal.data.user.name || 'User'}
                        loading="lazy"
                        decoding="async"
                        className="w-12 h-12 rounded-full object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-brand-wash text-brand-dark flex items-center justify-center font-display font-bold text-lg shrink-0">
                        {(profileModal.data?.user?.name || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-xl text-ink">
                          {profileModal.loading
                            ? 'Loading User Profile…'
                            : profileModal.data?.user?.name || 'User Profile'}
                        </h3>
                        {profileModal.data?.user && (
                          <>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                profileModal.data.user.isActive === false
                                  ? 'bg-accent/15 text-accent-dark'
                                  : 'bg-brand-wash text-brand-dark'
                              }`}
                            >
                              {profileModal.data.user.isActive === false ? 'Deactivated' : 'Active'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                profileModal.data.user.isVerified
                                  ? 'bg-navy text-white'
                                  : 'bg-surface text-caption border border-border'
                              }`}
                            >
                              {profileModal.data.user.isVerified ? 'Verified' : 'Unverified'}
                            </span>
                          </>
                        )}
                      </div>
                      {profileModal.data?.user && (
                        <p className="text-xs text-caption mt-0.5">
                          {profileModal.data.user.username ? (
                            <span className="text-brand font-semibold mr-2">
                              @{profileModal.data.user.username}
                            </span>
                          ) : null}
                          ID: <code className="text-[11px]">{profileModal.data.user._id}</code>
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProfileModal(null)}
                    className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {profileModal.loading ? (
                  <p className="py-10 text-center text-sm text-caption">Loading complete user profile…</p>
                ) : profileModal.data ? (
                  (() => {
                    const {
                      user,
                      summary,
                      currentVotes = [],
                      voteHistory = [],
                      comments = [],
                      views = [],
                      reports = [],
                    } = profileModal.data;

                    const modalTabs = [
                      { id: 'votes', label: `Polls Voted (${currentVotes.length})` },
                      { id: 'history', label: `Vote Timeline (${voteHistory.length})` },
                      { id: 'comments', label: `Comments (${comments.length})` },
                      { id: 'views', label: `Content Viewed (${summary?.viewsCount ?? views.length})` },
                      { id: 'reports', label: `Reports (${reports.length})` },
                    ];

                    return (
                      <div className="space-y-5">
                        {/* Account, Demographics, Activity Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-caption flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-brand" /> Account &amp; Contact
                            </p>
                            <div className="space-y-1 text-[11px]">
                              <p>
                                <span className="text-caption">Email:</span>{' '}
                                <span className="font-semibold text-ink break-all">{user.email || '—'}</span>
                              </p>
                              <p>
                                <span className="text-caption">Phone:</span>{' '}
                                <span className="font-semibold text-ink">{user.phone || '—'}</span>
                              </p>
                              <p>
                                <span className="text-caption">Auth Provider:</span>{' '}
                                <span className="font-semibold text-ink">{user.authProvider || 'email'}</span>
                              </p>
                              {user.googleId && (
                                <p>
                                  <span className="text-caption">Google ID:</span>{' '}
                                  <span className="font-mono text-ink break-all">{user.googleId}</span>
                                </p>
                              )}
                              <p>
                                <span className="text-caption">Consent:</span>{' '}
                                <span className="font-semibold text-ink">
                                  {user.consentGiven ? 'Accepted' : 'Not recorded'}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-caption flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-brand" /> Demographics &amp; Geo
                            </p>
                            <div className="space-y-1 text-[11px]">
                              <p>
                                <span className="text-caption">Age:</span>{' '}
                                <span className="font-semibold text-ink">
                                  {user.age ? `${user.age} yrs` : '—'}{' '}
                                  {user.ageGroup ? `(${user.ageGroup})` : ''}
                                </span>
                              </p>
                              <p>
                                <span className="text-caption">Gender:</span>{' '}
                                <span className="font-semibold text-ink">{user.gender || '—'}</span>
                              </p>
                              <p>
                                <span className="text-caption">Country:</span>{' '}
                                <span className="font-semibold text-ink">{user.country || '—'}</span>
                              </p>
                              <p>
                                <span className="text-caption">State:</span>{' '}
                                <span className="font-semibold text-ink">{user.location || '—'}</span>
                              </p>
                              <p>
                                <span className="text-caption">City:</span>{' '}
                                <span className="font-semibold text-ink">{user.city || '—'}</span>
                              </p>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-caption flex items-center gap-1.5">
                              <Flame className="w-3.5 h-3.5 text-brand" /> Engagement &amp; Dates
                            </p>
                            <div className="space-y-1 text-[11px]">
                              <p>
                                <span className="text-caption">Votes / Switches:</span>{' '}
                                <span className="font-semibold text-ink">
                                  {summary?.votesCount ?? currentVotes.length} /{' '}
                                  {summary?.voteChangesCount ?? 0}
                                </span>
                              </p>
                              <p>
                                <span className="text-caption">Comments / Views:</span>{' '}
                                <span className="font-semibold text-ink">
                                  {summary?.commentsCount ?? comments.length} /{' '}
                                  {summary?.viewsCount ?? views.length}
                                </span>
                              </p>
                              <p>
                                <span className="text-caption">Streak:</span>{' '}
                                <span className="font-semibold text-ink">{user.streakCount || 0} days</span>
                              </p>
                              <p>
                                <span className="text-caption">Last Voted:</span>{' '}
                                <span className="font-semibold text-ink">
                                  {user.lastVotedAt
                                    ? new Date(user.lastVotedAt).toLocaleString()
                                    : 'Never'}
                                </span>
                              </p>
                              <p>
                                <span className="text-caption">Joined:</span>{' '}
                                <span className="font-semibold text-ink">
                                  {user.createdAt ? new Date(user.createdAt).toLocaleString() : '—'}
                                </span>
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Preferences, Interests & Badges */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3.5 rounded-xl bg-surface border border-border space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-caption flex items-center gap-1.5">
                              <Tag className="w-3.5 h-3.5 text-brand" /> Interests &amp; Badges
                            </p>
                            <div className="space-y-1.5 text-[11px]">
                              <div>
                                <span className="text-caption">Followed Categories: </span>
                                {user.followedCategories?.length ? (
                                  <span className="inline-flex flex-wrap gap-1 ml-1">
                                    {user.followedCategories.map((c) => (
                                      <span
                                        key={c._id || c.name}
                                        className="px-2 py-0.5 rounded-full bg-white border border-border text-ink font-medium"
                                      >
                                        {c.name}
                                      </span>
                                    ))}
                                  </span>
                                ) : (
                                  <span className="text-muted">None</span>
                                )}
                              </div>
                              <div>
                                <span className="text-caption">Followed Tags: </span>
                                {user.followedTags?.length ? (
                                  <span className="inline-flex flex-wrap gap-1 ml-1">
                                    {user.followedTags.map((t) => (
                                      <span
                                        key={t}
                                        className="px-2 py-0.5 rounded-full bg-white border border-border text-muted"
                                      >
                                        #{t}
                                      </span>
                                    ))}
                                  </span>
                                ) : (
                                  <span className="text-muted">None</span>
                                )}
                              </div>
                              <div>
                                <span className="text-caption inline-flex items-center gap-1">
                                  <Award className="w-3.5 h-3.5 text-brand" /> Badges:
                                </span>{' '}
                                {user.badges?.length ? (
                                  <span className="inline-flex flex-wrap gap-1 ml-1">
                                    {user.badges.map((b) => (
                                      <span
                                        key={b}
                                        className="px-2 py-0.5 rounded-full bg-brand-wash text-brand-dark font-semibold"
                                      >
                                        {b}
                                      </span>
                                    ))}
                                  </span>
                                ) : (
                                  <span className="text-muted">None earned</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-surface border border-border space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-caption flex items-center gap-1.5">
                              <Bell className="w-3.5 h-3.5 text-brand" /> Notification Preferences
                            </p>
                            <div className="flex flex-wrap gap-1.5 text-[11px]">
                              <span className="px-2 py-0.5 rounded-full bg-white border border-border text-ink">
                                Email: <strong>{user.notificationPrefs?.email ? 'On' : 'Off'}</strong>
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white border border-border text-ink">
                                Push: <strong>{user.notificationPrefs?.push ? 'On' : 'Off'}</strong>
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white border border-border text-ink">
                                Frequency: <strong>{user.notificationPrefs?.frequency || 'daily'}</strong>
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white border border-border text-ink">
                                New Polls: <strong>{user.notificationPrefs?.newPolls ? 'On' : 'Off'}</strong>
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white border border-border text-ink">
                                Trending: <strong>{user.notificationPrefs?.trending ? 'On' : 'Off'}</strong>
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white border border-border text-ink">
                                Re-checkin: <strong>{user.notificationPrefs?.recheckin ? 'On' : 'Off'}</strong>
                              </span>
                            </div>
                            <p className="text-[11px] text-caption flex items-center gap-1 pt-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-brand" />
                              Updated:{' '}
                              {user.updatedAt ? new Date(user.updatedAt).toLocaleString() : '—'}
                            </p>
                          </div>
                        </div>

                        {/* Activity Sub-Tabs */}
                        <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
                          {modalTabs.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setModalTab(t.id)}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                                modalTab === t.id
                                  ? 'bg-brand text-white'
                                  : 'bg-surface text-muted hover:text-ink'
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>

                        {/* Tab Content */}
                        {modalTab === 'votes' && (
                          <div className="space-y-2">
                            {currentVotes.length === 0 ? (
                              <p className="text-xs text-caption p-4 rounded-xl bg-surface border border-border text-center">
                                This user has not voted on any polls yet.
                              </p>
                            ) : (
                              <div className="border border-border rounded-xl divide-y divide-border max-h-72 overflow-y-auto">
                                {currentVotes.map((v) => (
                                  <div
                                    key={v._id}
                                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-semibold text-ink">{v.pollQuestion}</p>
                                      <p className="text-[11px] text-caption mt-0.5">
                                        {v.pollStatus ? `Status: ${v.pollStatus} · ` : ''}
                                        Voted on {new Date(v.createdAt).toLocaleString()}
                                        {v.location ? ` · ${v.location}` : ''}
                                      </p>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark font-semibold shrink-0 self-start sm:self-auto">
                                      {v.optionText}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {modalTab === 'history' && (
                          <div className="space-y-2">
                            {voteHistory.length === 0 ? (
                              <p className="text-xs text-caption p-4 rounded-xl bg-surface border border-border text-center">
                                No vote events recorded.
                              </p>
                            ) : (
                              <div className="border border-border rounded-xl divide-y divide-border max-h-72 overflow-y-auto">
                                {voteHistory.map((ev) => (
                                  <div
                                    key={ev._id}
                                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span
                                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                            ev.isChange
                                              ? 'bg-accent/15 text-accent-dark'
                                              : 'bg-surface text-muted border border-border'
                                          }`}
                                        >
                                          {ev.isChange ? 'Switched Vote' : 'Initial Vote'}
                                        </span>
                                        <span className="font-semibold text-ink">
                                          {ev.pollQuestion || 'Poll'}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-muted flex flex-wrap items-center gap-1">
                                        {ev.previousOptionText && (
                                          <>
                                            <span className="line-through text-caption">
                                              {ev.previousOptionText}
                                            </span>
                                            <ArrowRight className="w-3 h-3 text-caption" />
                                          </>
                                        )}
                                        <strong className="text-brand">{ev.optionText}</strong>
                                        {ev.location ? ` · ${ev.location}` : ''}
                                      </p>
                                      {ev.changeReason && (
                                        <p className="text-[11px] text-caption italic">
                                          Reason: “{ev.changeReason}”
                                        </p>
                                      )}
                                    </div>
                                    <span className="text-[11px] text-caption shrink-0">
                                      {new Date(ev.createdAt).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {modalTab === 'comments' && (
                          <div className="space-y-2">
                            {comments.length === 0 ? (
                              <p className="text-xs text-caption p-4 rounded-xl bg-surface border border-border text-center">
                                No comments posted by this user.
                              </p>
                            ) : (
                              <div className="border border-border rounded-xl divide-y divide-border max-h-72 overflow-y-auto">
                                {comments.map((c) => (
                                  <div key={c._id} className="p-3 text-xs space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-[11px] text-caption">
                                      <span className="font-semibold text-ink flex items-center gap-1">
                                        <MessageSquare className="w-3.5 h-3.5 text-brand" />
                                        {c.articleId?.title || 'Article'}
                                      </span>
                                      <span>{new Date(c.createdAt).toLocaleString()}</span>
                                    </div>
                                    <p className="text-muted">{c.content}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {modalTab === 'views' && (
                          <div className="space-y-2">
                            {views.length === 0 ? (
                              <p className="text-xs text-caption p-4 rounded-xl bg-surface border border-border text-center">
                                No tracked views recorded for this user.
                              </p>
                            ) : (
                              <div className="border border-border rounded-xl divide-y divide-border max-h-72 overflow-y-auto">
                                {views.map((vw) => (
                                  <div
                                    key={vw._id}
                                    className="p-3 flex items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-semibold uppercase text-muted">
                                          {vw.entityType}
                                        </span>
                                        <span className="font-semibold text-ink truncate">
                                          {vw.entityTitle}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-caption mt-0.5">
                                        {vw.categoryName ? `${vw.categoryName} · ` : ''}
                                        {vw.location || 'Unknown location'}
                                      </p>
                                    </div>
                                    <span className="text-[11px] text-caption shrink-0 flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {new Date(vw.createdAt).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {modalTab === 'reports' && (
                          <div className="space-y-2">
                            {reports.length === 0 ? (
                              <p className="text-xs text-caption p-4 rounded-xl bg-surface border border-border text-center">
                                No abuse reports submitted by this user.
                              </p>
                            ) : (
                              <div className="border border-border rounded-xl divide-y divide-border max-h-72 overflow-y-auto">
                                {reports.map((r) => (
                                  <div key={r._id} className="p-3 text-xs space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span className="font-semibold text-ink flex items-center gap-1">
                                        <Flag className="w-3.5 h-3.5 text-accent" />
                                        {r.targetType}: {r.articleId?.title || r.targetId}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-semibold uppercase text-muted">
                                        {r.status}
                                      </span>
                                    </div>
                                    <p className="text-muted">{r.reason}</p>
                                    <p className="text-[11px] text-caption">
                                      {new Date(r.createdAt).toLocaleString()}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : null}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
