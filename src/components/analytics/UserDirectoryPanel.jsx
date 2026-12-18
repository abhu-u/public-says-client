import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  User,
  Mail,
  Phone,
  MapPin,
  BarChart3,
  MessageSquare,
  Flame,
  X,
  Eye,
  Award,
} from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../ToastContext';
import ModalPortal from '../ModalPortal';
import CustomSelect from '../CustomSelect';

export default function UserDirectoryPanel({ users = [], loading = false }) {
  const { addToast } = useToast();
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [profileModal, setProfileModal] = useState(null); // { loading, data }

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (providerFilter !== 'all' && u.authProvider !== providerFilter) return false;
      if (!q) return true;
      return [u.name, u.username, u.email, u.phone, u.city, u.location, u.country]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [users, search, providerFilter]);

  const openUserProfile = async (userId) => {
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-ink flex items-center gap-2">
              <User className="w-5 h-5 text-brand" />
              User Directory ({filteredUsers.length})
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Click any user to inspect their full profile, polls voted, vote switch history, and comments.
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

            <div className="w-40">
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
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-caption">Loading users…</p>
        ) : filteredUsers.length === 0 ? (
          <p className="py-10 text-center text-sm text-caption">No users match the current filter.</p>
        ) : (
          <div className="border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-border text-caption uppercase">
                <tr>
                  <th className="py-2.5 px-3.5">User</th>
                  <th className="py-2.5 px-3.5">Contact &amp; Auth</th>
                  <th className="py-2.5 px-3.5">Age / Gender</th>
                  <th className="py-2.5 px-3.5">Location</th>
                  <th className="py-2.5 px-3.5 text-right">Votes</th>
                  <th className="py-2.5 px-3.5 text-right">Switches</th>
                  <th className="py-2.5 px-3.5 text-right">Comments</th>
                  <th className="py-2.5 px-3.5 text-right">Joined</th>
                  <th className="py-2.5 px-3.5 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => (
                  <tr
                    key={u._id}
                    onClick={() => openUserProfile(u._id)}
                    className="hover:bg-surface/70 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3.5">
                      <p className="font-semibold text-ink">{u.name || 'Reader'}</p>
                      {u.username && (
                        <p className="text-[11px] text-brand font-medium">@{u.username}</p>
                      )}
                    </td>
                    <td className="py-3 px-3.5">
                      <p className="text-ink">{u.email || u.phone || '—'}</p>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-semibold text-muted">
                        {u.authProvider || 'email'}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap text-muted">
                      {u.age ? `${u.age} yrs` : u.ageGroup || '—'} · {u.gender || '—'}
                    </td>
                    <td className="py-3 px-3.5 text-muted">
                      {[u.city, u.location, u.country].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="py-3 px-3.5 text-right font-bold text-brand tabular-nums">
                      {u.votesCount ?? 0}
                    </td>
                    <td className="py-3 px-3.5 text-right text-muted tabular-nums">
                      {u.voteChangesCount ?? 0}
                    </td>
                    <td className="py-3 px-3.5 text-right text-muted tabular-nums">
                      {u.commentsCount ?? 0}
                    </td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap text-caption">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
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

      {/* User Profile Detail Modal */}
      {profileModal && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-[1px] p-4">
            <div className="bg-white border border-border rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75]" />
              <div className="p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-xl text-ink flex items-center gap-2">
                      <User className="w-5 h-5 text-brand" />
                      {profileModal.loading
                        ? 'Loading User Profile…'
                        : profileModal.data?.user?.name || 'User Profile'}
                    </h3>
                    {profileModal.data?.user?.username && (
                      <p className="text-xs text-brand font-semibold mt-0.5">
                        @{profileModal.data.user.username}
                      </p>
                    )}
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
                  <p className="py-10 text-center text-sm text-caption">Loading user activity…</p>
                ) : profileModal.data ? (
                  (() => {
                    const { user, currentVotes = [], voteHistory = [], comments = [] } =
                      profileModal.data;
                    return (
                      <div className="space-y-5">
                        {/* User Details Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                          <div className="p-3 rounded-lg bg-surface border border-border space-y-1">
                            <p className="text-[11px] font-semibold text-caption flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-brand" /> Contact
                            </p>
                            <p className="font-semibold text-ink break-all">
                              {user.email || user.phone || '—'}
                            </p>
                            <p className="text-[11px] text-muted">
                              Provider: {user.authProvider || 'email'}
                            </p>
                          </div>

                          <div className="p-3 rounded-lg bg-surface border border-border space-y-1">
                            <p className="text-[11px] font-semibold text-caption flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-brand" /> Location
                            </p>
                            <p className="font-semibold text-ink">
                              {[user.city, user.location, user.country].filter(Boolean).join(', ') ||
                                'Not provided'}
                            </p>
                            <p className="text-[11px] text-muted">
                              Age: {user.age ? `${user.age} (${user.ageGroup || ''})` : user.ageGroup || '—'} · Gender: {user.gender || '—'}
                            </p>
                          </div>

                          <div className="p-3 rounded-lg bg-surface border border-border space-y-1">
                            <p className="text-[11px] font-semibold text-caption flex items-center gap-1">
                              <Flame className="w-3.5 h-3.5 text-brand" /> Activity
                            </p>
                            <p className="font-semibold text-ink">
                              {currentVotes.length} polls voted · {comments.length} comments
                            </p>
                            <p className="text-[11px] text-muted">
                              Streak: {user.streakCount || 0}d · Joined{' '}
                              {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                            </p>
                          </div>
                        </div>

                        {user.badges?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-ink inline-flex items-center gap-1">
                              <Award className="w-4 h-4 text-brand" /> Badges:
                            </span>
                            {user.badges.map((b) => (
                              <span
                                key={b}
                                className="px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold"
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Polls Voted */}
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
                            <BarChart3 className="w-4 h-4 text-brand" />
                            Polls Voted ({currentVotes.length})
                          </h4>
                          {currentVotes.length === 0 ? (
                            <p className="text-xs text-caption p-3 rounded-lg bg-surface border border-border">
                              This user has not voted on any polls yet.
                            </p>
                          ) : (
                            <div className="border border-border rounded-xl divide-y divide-border">
                              {currentVotes.map((v) => (
                                <div
                                  key={v._id}
                                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p className="font-semibold text-ink">{v.pollQuestion}</p>
                                    <p className="text-[11px] text-caption mt-0.5">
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

                        {/* Vote Switch History */}
                        {voteHistory.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-ink">
                              Vote &amp; Switch Timeline ({voteHistory.length})
                            </h4>
                            <div className="border border-border rounded-xl divide-y divide-border max-h-48 overflow-y-auto">
                              {voteHistory.map((ev) => (
                                <div
                                  key={ev._id}
                                  className="p-2.5 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <span
                                      className={`inline-block mr-2 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                        ev.isChange
                                          ? 'bg-accent/15 text-ink'
                                          : 'bg-surface text-muted'
                                      }`}
                                    >
                                      {ev.isChange ? 'Switched' : 'Voted'}
                                    </span>
                                    <span className="font-medium text-ink">
                                      {ev.pollId?.question || 'Poll'}
                                    </span>{' '}
                                    → <strong className="text-brand">{ev.optionText}</strong>
                                  </div>
                                  <span className="text-[11px] text-caption shrink-0">
                                    {new Date(ev.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Comments */}
                        {comments.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
                              <MessageSquare className="w-4 h-4 text-brand" />
                              Comments ({comments.length})
                            </h4>
                            <div className="border border-border rounded-xl divide-y divide-border max-h-48 overflow-y-auto">
                              {comments.map((c) => (
                                <div key={c._id} className="p-3 text-xs space-y-1">
                                  <div className="flex items-center justify-between gap-2 text-[11px] text-caption">
                                    <span className="font-semibold text-ink">
                                      {c.articleId?.title || 'Article'}
                                    </span>
                                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                                  </div>
                                  <p className="text-muted">{c.content}</p>
                                </div>
                              ))}
                            </div>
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

