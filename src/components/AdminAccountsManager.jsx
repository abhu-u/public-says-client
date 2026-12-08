import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Users,
  Eye,
  EyeOff,
  Check,
  X,
  Trash2,
  Ban,
  RotateCcw,
  KeyRound,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from './ToastContext';
import ConfirmDialog from './ConfirmDialog';

export function getPasswordChecks(pwd = '') {
  return [
    { label: 'At least 10 characters', ok: pwd.length >= 10 },
    { label: 'Uppercase letter (A-Z)', ok: /[A-Z]/.test(pwd) },
    { label: 'Lowercase letter (a-z)', ok: /[a-z]/.test(pwd) },
    { label: 'Number (0-9)', ok: /[0-9]/.test(pwd) },
    { label: 'Special character (!@#$...)', ok: /[^A-Za-z0-9]/.test(pwd) },
  ];
}

/** Password input paired with live complexity checklist and visibility toggle. */
function PasswordStrengthInput({
  label,
  value,
  onChange,
  show,
  onToggleShow,
  checks,
  autoFocus = false,
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-ink mb-1">
        {label} <span className="text-accent">*</span>
      </label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Strong password (min 10 chars)"
          required
          autoFocus={autoFocus}
          className="w-full pl-3.5 pr-10 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-caption hover:text-ink"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      <div className="mt-2.5 p-2.5 rounded-md bg-surface border border-border grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {checks.map((c) => (
          <span
            key={c.label}
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
              c.ok ? 'text-emerald-700' : 'text-caption'
            }`}
          >
            {c.ok ? (
              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
            ) : (
              <X className="w-3 h-3 text-caption/60 shrink-0" />
            )}
            {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function AdminAccountsManager({
  currentAdmin,
  allowSuperAdminCreation = false,
}) {
  const { addToast } = useToast();
  const isSuperAdmin = currentAdmin?.role === 'super_admin';

  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create Admin form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [showPwd, setShowPwd] = useState(false);
  const [creating, setCreating] = useState(false);

  // Change own password section
  const [showPwPanel, setShowPwPanel] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Super Admin: reset another admin's password
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [showResetPwd, setShowResetPwd] = useState(false);
  const [resettingPwd, setResettingPwd] = useState(false);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.adminAuth.listAdmins();
      setAdmins(Array.isArray(list) ? list : []);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const pwdChecks = getPasswordChecks(password);
  const allChecksPass = pwdChecks.every((c) => c.ok);
  const resetPwdChecks = getPasswordChecks(resetPassword);
  const allResetChecksPass = resetPwdChecks.every((c) => c.ok);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!allChecksPass) {
      addToast('Please satisfy all password strength requirements.', 'warning');
      return;
    }
    setCreating(true);
    try {
      const created = await api.adminAuth.createAdmin({
        name: name.trim(),
        email: email.trim(),
        password,
        role: isSuperAdmin && allowSuperAdminCreation ? role : 'admin',
      });
      setAdmins((prev) => [created, ...prev]);
      setName('');
      setEmail('');
      setPassword('');
      setRole('admin');
      addToast(`Created ${created.role === 'super_admin' ? 'Super Admin' : 'Admin'} account`);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const updated = await api.adminAuth.toggleStatus(item._id, !item.isActive);
      setAdmins((prev) => prev.map((a) => (a._id === item._id ? updated : a)));
      addToast(updated.isActive ? 'Admin account activated' : 'Admin account suspended');
    } catch (err) {
      addToast(err.message, 'warning');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.adminAuth.removeAdmin(deleteTarget._id);
      setAdmins((prev) => prev.filter((a) => a._id !== deleteTarget._id));
      addToast('Admin account deleted');
      setDeleteTarget(null);
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      const res = await api.adminAuth.changePassword({ currentPassword, newPassword });
      if (res?.token) {
        try {
          localStorage.setItem('ps_admin_token', res.token);
        } catch {
          // ignore storage errors
        }
      }
      setCurrentPassword('');
      setNewPassword('');
      setShowPwPanel(false);
      addToast('Password updated successfully');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setChangingPw(false);
    }
  };

  const openResetPasswordModal = (adminItem) => {
    setResetTarget(adminItem);
    setResetPassword('');
    setShowResetPwd(false);
  };

  const handleResetAdminPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || !allResetChecksPass) {
      addToast('Please satisfy all password strength requirements.', 'warning');
      return;
    }
    setResettingPwd(true);
    try {
      await api.adminAuth.resetAdminPassword(resetTarget._id, resetPassword);
      addToast(`Password updated for ${resetTarget.name}`);
      setResetTarget(null);
      setResetPassword('');
    } catch (err) {
      addToast(err.message, 'warning');
    } finally {
      setResettingPwd(false);
    }
  };

  const activeCount = admins.filter((a) => a.isActive).length;
  const superCount = admins.filter((a) => a.role === 'super_admin').length;

  return (
    <div className="space-y-6">
      {/* Quick Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-border rounded-lg p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-caption">
              Total Admins
            </p>
            <p className="font-display font-bold text-2xl text-ink mt-0.5">{admins.length}</p>
          </div>
          <div className="w-10 h-10 rounded-md bg-[#001A4D] text-white flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-border rounded-lg p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-caption">
              Active Accounts
            </p>
            <p className="font-display font-bold text-2xl text-ink mt-0.5">{activeCount}</p>
          </div>
          <div className="w-10 h-10 rounded-md bg-brand-wash text-brand-dark border border-brand-border flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-border rounded-lg p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-caption">
              {isSuperAdmin ? 'Super Admins' : 'Your Role'}
            </p>
            <p className="font-display font-bold text-2xl text-ink mt-0.5">
              {isSuperAdmin ? superCount : 'Admin'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-md bg-[#FFF0F5] text-accent border border-[#FF2F75]/25 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create New Admin Form */}
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={handleCreate}
            className="bg-white border border-border rounded-lg p-5 space-y-4 shadow-sm"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-border">
              <div className="w-9 h-9 rounded-md bg-[#FF5A00] bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75] text-white flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-ink">
                  Create Admin Account
                </h2>
                <p className="text-xs text-caption">
                  {isSuperAdmin && allowSuperAdminCreation
                    ? 'Provision a new Admin or Super Admin credential.'
                    : 'Admins created here can sign in at /admin/login to manage site content.'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Full Name <span className="text-accent">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Riya Verma"
                required
                className="w-full px-3.5 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Work Email <span className="text-accent">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="riya@publicsays.com"
                required
                className="w-full px-3.5 py-2 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            {isSuperAdmin && allowSuperAdminCreation && (
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Role</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'admin', label: 'Admin' },
                    { value: 'super_admin', label: 'Super Admin' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRole(opt.value)}
                      className={`py-2 px-3 rounded-md border text-xs font-semibold transition-colors ${
                        role === opt.value
                          ? 'bg-[#001A4D] border-[#001A4D] text-white'
                          : 'bg-surface border-border text-muted hover:text-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <PasswordStrengthInput
              label="Initial Password"
              value={password}
              onChange={setPassword}
              show={showPwd}
              onToggleShow={() => setShowPwd((v) => !v)}
              checks={pwdChecks}
            />

            <button
              type="submit"
              disabled={creating || !allChecksPass || !name.trim() || !email.trim()}
              className="w-full py-2.5 rounded-md bg-[#FF5A00] bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75] text-white text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(255,90,0,0.45)] hover:opacity-95 transition-opacity disabled:opacity-50 disabled:shadow-none"
            >
              {creating ? 'Creating Account…' : 'Create Admin Account'}
            </button>
          </form>

          {/* Change Own Password Collapsible Card */}
          <div className="bg-white border border-border rounded-lg p-4 space-y-3">
            <button
              type="button"
              onClick={() => setShowPwPanel((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-semibold text-ink hover:text-brand transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-brand" />
                Change My Password
              </span>
              <span className="text-caption">{showPwPanel ? 'Hide' : 'Open'}</span>
            </button>

            {showPwPanel && (
              <form onSubmit={handleChangePassword} className="space-y-3 pt-2 border-t border-border">
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  required
                  className="w-full px-3 py-2 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New strong password (min 10 chars)"
                  required
                  className="w-full px-3 py-2 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
                />
                <button
                  type="submit"
                  disabled={changingPw || !currentPassword || !newPassword}
                  className="px-4 py-2 rounded-md bg-[#001A4D] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                >
                  {changingPw ? 'Updating…' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Admin Directory Table */}
        <div className="lg:col-span-7 bg-white border border-border rounded-lg overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-ink">Admin Directory</h2>
              <p className="text-xs text-caption">
                Tracks each admin account, who provisioned it, and login status.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-surface border border-border text-[11px] font-semibold text-muted">
              {admins.length} accounts
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-caption">Loading admins…</div>
          ) : admins.length === 0 ? (
            <div className="p-8 text-center text-xs text-caption">No admin accounts found.</div>
          ) : (
            <div className="divide-y divide-border">
              {admins.map((a) => {
                const isSelf = String(a._id) === String(currentAdmin?._id);
                const canToggle = !isSelf && (isSuperAdmin || a.role !== 'super_admin');
                const canDelete = isSuperAdmin && !isSelf;

                return (
                  <div
                    key={a._id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface/60 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-ink truncate">
                          {a.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            a.role === 'super_admin'
                              ? 'bg-[#001A4D] text-white'
                              : 'bg-brand-wash text-brand-dark border border-brand-border'
                          }`}
                        >
                          {a.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                        </span>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-semibold text-caption">
                            You
                          </span>
                        )}
                        {!a.isActive && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FFF0F5] border border-[#FF2F75]/30 text-[#B8144D] text-[10px] font-bold">
                            Suspended
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-muted truncate">{a.email}</p>

                      <p className="text-[11px] text-caption">
                        {a.createdBy
                          ? `Created by ${a.createdBy.name} (${a.createdBy.role === 'super_admin' ? 'Super Admin' : 'Admin'})`
                          : 'Bootstrapped root account'}
                        {a.lastLoginAt
                          ? ` · Last login ${new Date(a.lastLoginAt).toLocaleDateString()}`
                          : ' · Never logged in yet'}
                      </p>
                    </div>

                    {((isSuperAdmin && !isSelf) || canToggle || canDelete) && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isSuperAdmin && !isSelf && (
                          <button
                            type="button"
                            onClick={() => openResetPasswordModal(a)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-surface border border-border text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors"
                            title="Change admin password"
                          >
                            <KeyRound className="w-3.5 h-3.5" /> Password
                          </button>
                        )}
                        {canToggle && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(a)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
                              a.isActive
                                ? 'bg-surface border border-border text-muted hover:border-brand hover:text-brand'
                                : 'bg-brand-wash border border-brand-border text-brand-dark hover:bg-brand hover:text-white'
                            }`}
                          >
                            {a.isActive ? (
                              <>
                                <Ban className="w-3.5 h-3.5" /> Suspend
                              </>
                            ) : (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" /> Activate
                              </>
                            )}
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(a)}
                            className="p-1.5 rounded-sm text-muted hover:text-[#D91B5C] hover:bg-[#FFF0F5] transition-colors"
                            title="Delete admin"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Admin Account"
        message={
          deleteTarget
            ? `Permanently delete admin access for ${deleteTarget.name} (${deleteTarget.email})? This cannot be undone.`
            : ''
        }
        confirmLabel={deleting ? 'Deleting…' : 'Delete Admin'}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white border border-border rounded-xl shadow-[0_24px_48px_-16px_rgba(0,26,77,0.28)] overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75]" />
            <form onSubmit={handleResetAdminPassword} className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-md bg-[#001A4D] text-white flex items-center justify-center shrink-0">
                    <KeyRound className="w-4 h-4 text-[#FF8533]" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-ink">
                      Change Admin Password
                    </h3>
                    <p className="text-xs text-muted">
                      {resetTarget.name} &middot; {resetTarget.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="p-1 rounded-sm text-caption hover:text-ink"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <PasswordStrengthInput
                label="New Password"
                value={resetPassword}
                onChange={setResetPassword}
                show={showResetPwd}
                onToggleShow={() => setShowResetPwd((v) => !v)}
                checks={resetPwdChecks}
                autoFocus
              />

              <p className="text-[11px] text-caption">
                Changing the password immediately revokes any active login sessions for this admin and clears login lockouts.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  disabled={resettingPwd}
                  className="px-4 py-2 rounded-md bg-surface border border-border text-xs font-semibold text-ink hover:border-brand transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resettingPwd || !allResetChecksPass}
                  className="px-4 py-2 rounded-md bg-[#FF5A00] bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75] text-white text-xs font-semibold hover:opacity-95 transition-opacity disabled:opacity-50"
                >
                  {resettingPwd ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
