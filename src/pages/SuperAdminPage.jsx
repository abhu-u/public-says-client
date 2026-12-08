import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  UserPlus,
  CheckCircle2,
  XCircle,
  Pencil,
  X,
  ExternalLink,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import BrandLogo from '../components/BrandLogo';
import ModalPortal from '../components/ModalPortal';

function CreateAdminModal({ open, editing, onSave, onClose, saving }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name || '');
      setEmail(editing.email || '');
      setPassword('');
    } else {
      setName('');
      setEmail('');
      setPassword('');
    }
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      email: email.trim(),
      ...(editing ? {} : { password }),
    });
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
        <div className="bg-white border border-border rounded-lg max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-ink">
              {editing ? 'Edit Admin Account' : 'Create Admin Account'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full px-3.5 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editing)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@publicsays.com"
                  className="w-full px-3.5 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand disabled:bg-surface"
                />
              </div>
            </div>

            {!editing && (
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Initial Password <span className="text-caption font-normal">(min 6 chars)</span>
                </label>
                <input
                  type="password"
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Set temporary password…"
                  className="w-full px-3.5 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-md bg-surface text-xs font-semibold text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-md bg-brand text-white hover:bg-brand-dark text-xs font-semibold disabled:opacity-50"
              >
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Admin'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

export default function SuperAdminPage() {
  const { user, authLoading, handleAuthSuccess, logout } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState([]);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const isSuperAdmin = Boolean(
    user && user.isActive !== false && (user.isSuperAdmin === true || user.role === 'super_admin')
  );

  const loadData = () => {
    setLoading(true);
    api.adminUsers
      .list()
      .then((res) => {
        setAdmins(res.items || []);
      })
      .catch((err) => addToast(err.message, 'warning'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isSuperAdmin) {
      loadData();
    }
  }, [isSuperAdmin]);

  const handleSaveAdmin = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        const updated = await api.adminUsers.update(editing._id, payload);
        setAdmins((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
        addToast('Admin account updated');
      } else {
        const created = await api.adminUsers.create(payload);
        setAdmins((prev) => [created, ...prev]);
        addToast('Admin account created');
      }
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (adm) => {
    try {
      const updated = await api.adminUsers.update(adm._id, {
        isActive: adm.isActive === false,
      });
      setAdmins((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
      addToast(updated.isActive ? 'Account activated' : 'Account deactivated');
    } catch (err) {
      addToast(err.message, 'warning');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6">
        <p className="text-sm text-caption">Verifying Super Admin session…</p>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-border rounded-2xl shadow-md overflow-hidden">
          <div className="h-1.5 w-full bg-brand-gradient" />
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <BrandLogo compact />
              <span className="px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold">
                Super Admin
              </span>
            </div>

            {user ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-coral/10 border border-coral/30 space-y-1">
                  <p className="font-display font-bold text-base text-ink">
                    Super Admin Access Required
                  </p>
                  <p className="text-xs text-muted">
                    Signed in as <strong>{user.email || user.phone || user.name}</strong>. Super
                    Admins are enabled in the database with <code>isSuperAdmin: true</code>.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={logout}
                    className="flex-1 px-4 py-2.5 rounded-md bg-brand-gradient text-white text-xs font-semibold hover:opacity-95"
                  >
                    Sign Out
                  </button>
                  <Link
                    to="/"
                    className="flex-1 text-center px-4 py-2.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand"
                  >
                    Public Site
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setLoggingIn(true);
                  try {
                    const res = await api.auth.login({
                      email: loginEmail.trim(),
                      password: loginPassword,
                    });
                    handleAuthSuccess(res.token, res.user);
                    addToast(`Signed in as ${res.user?.name || 'Super Admin'}`);
                  } catch (err) {
                    addToast(err.message, 'warning');
                  } finally {
                    setLoggingIn(false);
                  }
                }}
                className="space-y-3.5"
              >
                <div>
                  <h1 className="font-display font-bold text-xl text-ink">Super Admin Sign In</h1>
                  <p className="text-xs text-caption mt-0.5">
                    Sign in with a Super Admin account to create and manage admins.
                  </p>
                </div>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Super Admin email"
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={loggingIn}
                    className="flex-1 px-4 py-2.5 rounded-md bg-brand-gradient text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50"
                  >
                    {loggingIn ? 'Signing in…' : 'Sign In'}
                  </button>
                  <Link
                    to="/"
                    className="px-4 py-2.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand"
                  >
                    Back
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface/60">
      <header className="bg-white border-b border-border sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/">
              <BrandLogo compact />
            </Link>
            <span className="px-2.5 py-1 rounded-full bg-brand-wash text-brand-dark text-xs font-semibold">
              Super Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/admin"
              className="px-3 py-1.5 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand"
            >
              Admin Panel
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-brand-wash text-brand-dark text-xs font-semibold hover:bg-brand hover:text-white transition-colors"
            >
              Public Site <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-7 h-7 text-brand" />
              Create Admins
            </h1>
            <p className="text-sm text-muted mt-1">
              Create and manage unrestricted admin accounts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            Create Admin
          </button>
        </div>

        <div className="bg-white border border-border rounded-lg overflow-hidden">
          {loading ? (
            <p className="p-10 text-center text-sm text-caption">Loading admin accounts…</p>
          ) : admins.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="font-display font-semibold text-base text-ink">No admin accounts yet</p>
              <p className="text-xs text-caption">
                Click &ldquo;Create Admin&rdquo; to add an admin account.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-caption">
                    <th className="py-3 px-5">Admin</th>
                    <th className="py-3 px-4">Access</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {admins.map((adm) => {
                    const active = adm.isActive !== false;
                    return (
                      <tr key={adm._id} className="hover:bg-surface/60">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-ink">{adm.name}</p>
                          <p className="text-xs text-caption">{adm.email}</p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-wash text-brand-dark">
                            {adm.isSuperAdmin || adm.role === 'super_admin'
                              ? 'Super Admin'
                              : 'Full Access'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              active ? 'text-brand' : 'text-caption'
                            }`}
                          >
                            {active ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Active
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" /> Deactivated
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(adm);
                                setModalOpen(true);
                              }}
                              className="p-1.5 rounded text-muted hover:text-brand hover:bg-brand-wash"
                              title="Edit admin"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleActive(adm)}
                              className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                                active
                                  ? 'border-border text-muted hover:text-ink bg-surface'
                                  : 'border-brand text-brand hover:bg-brand-wash bg-white'
                              }`}
                            >
                              {active ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <CreateAdminModal
          open={modalOpen}
          editing={editing}
          onSave={handleSaveAdmin}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          saving={saving}
        />
      </main>
    </div>
  );
}
