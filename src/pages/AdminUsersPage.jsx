import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Mail,
  CheckCircle2,
  XCircle,
  Send,
  Pencil,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import ModalPortal from '../components/ModalPortal';

const ROLE_BADGES = {
  super_admin: 'bg-brand text-white',
  admin: 'bg-brand-wash text-brand-dark',
  editor: 'bg-accent/20 text-ink',
  moderator: 'bg-surface text-ink border border-border',
};

function AdminAccountModal({ open, editing, roles, permissions, onSave, onClose, saving }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [selectedPerms, setSelectedPerms] = useState([]);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name || '');
      setEmail(editing.email || '');
      setPassword('');
      setRole(editing.role || 'admin');
      setSelectedPerms(editing.permissions || []);
    } else {
      setName('');
      setEmail('');
      setPassword('');
      setRole('admin');
      setSelectedPerms(['manage_articles', 'manage_polls', 'manage_events']);
    }
  }, [open, editing]);

  if (!open) return null;

  const togglePerm = (p) => {
    setSelectedPerms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      email: email.trim(),
      ...(editing ? {} : { password }),
      role,
      permissions: selectedPerms,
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

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3.5 py-2 rounded-md border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label} — {r.description}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-2">
                Permissions
              </label>
              <div className="grid grid-cols-2 gap-2">
                {permissions.map((p) => (
                  <label
                    key={p}
                    className="flex items-center gap-2 px-3 py-2 rounded-md border border-border bg-surface text-xs font-medium text-ink cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPerms.includes(p)}
                      onChange={() => togglePerm(p)}
                      className="accent-brand"
                    />
                    <span className="truncate">{p.replace(/_/g, ' ')}</span>
                  </label>
                ))}
              </div>
            </div>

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

export default function AdminUsersPage() {
  const { user, handleAuthSuccess } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState('superadmin@publicsays.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [admins, setAdmins] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [recentEmails, setRecentEmails] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  // Email tester
  const [testTo, setTestTo] = useState('');
  const [testTemplate, setTestTemplate] = useState('welcome');
  const [sendingTest, setSendingTest] = useState(false);

  const loadData = () => {
    setLoading(true);
    api.adminUsers
      .list()
      .then((res) => {
        setAdmins(res.items || []);
        setRoles(res.roles || []);
        setPermissions(res.permissions || []);
        setSmtpConfigured(Boolean(res.smtpConfigured));
        setRecentEmails(res.recentEmails || []);
      })
      .catch((err) => addToast(err.message, 'warning'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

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
        addToast('Admin account created & invite sent');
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

  const handleTestEmail = async (e) => {
    e.preventDefault();
    if (!testTo.trim()) return;
    setSendingTest(true);
    try {
      const res = await api.adminUsers.testEmail({
        to: testTo.trim(),
        template: testTemplate,
      });
      if (res.email) setRecentEmails((prev) => [res.email, ...prev].slice(0, 20));
      addToast(
        res.smtpConfigured
          ? 'Email delivered via SMTP'
          : 'Email rendered in Preview mode (configure SMTP_* in server/.env for live delivery)'
      );
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-brand" />
            Admin Team &amp; Email Service
          </h1>
          <p className="text-sm text-muted mt-1">
            Super Admin management for admin accounts, RBAC roles/permissions, and transactional email templates.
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

      {/* Admin Accounts Table */}
      <div className="bg-white border border-border rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-10 text-center text-sm text-caption">Loading admin accounts…</p>
        ) : admins.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="font-display font-semibold text-base text-ink">No admin accounts created yet</p>
            <p className="text-xs text-caption">
              Click &ldquo;Create Admin&rdquo; to add a Super Admin, Admin, Editor, or Moderator account.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-caption">
                  <th className="py-3 px-5">Admin</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Permissions</th>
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
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                            ROLE_BADGES[adm.role] || ROLE_BADGES.admin
                          }`}
                        >
                          {adm.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex flex-wrap gap-1">
                          {(adm.permissions || []).length > 0 ? (
                            adm.permissions.map((p) => (
                              <span
                                key={p}
                                className="px-2 py-0.5 rounded bg-surface border border-border text-[10px] font-medium text-muted"
                              >
                                {p.replace(/_/g, ' ')}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-caption">Role default</span>
                          )}
                        </div>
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
                            title="Edit role & permissions"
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

      <AdminAccountModal
        open={modalOpen}
        editing={editing}
        roles={roles}
        permissions={permissions}
        onSave={handleSaveAdmin}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        saving={saving}
      />
    </div>
  );
}

