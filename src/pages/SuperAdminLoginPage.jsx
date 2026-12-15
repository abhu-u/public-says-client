import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, Eye, EyeOff, ArrowLeft, Terminal, KeyRound } from 'lucide-react';
import BusyLabel from '../components/BusyLabel';
import BrandLogo from '../components/BrandLogo';
import { api } from '../api/client';
import { useAdminAuth } from '../components/AdminAuthContext';
import { useToast } from '../components/ToastContext';

export default function SuperAdminLoginPage() {
  const navigate = useNavigate();
  const { adminUser, adminLoading, loginAdmin, setupInitialSuperAdmin, logoutAdmin } =
    useAdminAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [bootstrapInfo, setBootstrapInfo] = useState({
    checked: false,
    hasSuperAdmin: true,
    webSetupEnabled: false,
  });
  const [showWebSetup, setShowWebSetup] = useState(false);
  const [setupKey, setSetupKey] = useState('');
  const [setupName, setSetupName] = useState('Super Admin');

  useEffect(() => {
    if (!adminLoading && adminUser?.role === 'super_admin') {
      navigate('/super-admin', { replace: true });
    }
  }, [adminLoading, adminUser, navigate]);

  useEffect(() => {
    api.adminAuth
      .bootstrapStatus()
      .then((res) =>
        setBootstrapInfo({
          checked: true,
          hasSuperAdmin: Boolean(res?.hasSuperAdmin),
          webSetupEnabled: Boolean(res?.webSetupEnabled),
        })
      )
      .catch(() =>
        setBootstrapInfo({ checked: true, hasSuperAdmin: true, webSetupEnabled: false })
      );
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (showWebSetup && !bootstrapInfo.hasSuperAdmin && bootstrapInfo.webSetupEnabled) {
        const created = await setupInitialSuperAdmin({
          setupKey,
          name: setupName.trim() || 'Super Admin',
          email: email.trim(),
          password,
        });
        addToast(`Initial Super Admin created: ${created.name}`);
      } else {
        const admin = await loginAdmin({
          email: email.trim(),
          password,
          portal: 'super_admin',
        });
        addToast(`Signed in as Super Admin (${admin.name})`);
      }
      navigate('/super-admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#001236] text-white flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#FF2F75]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-24 w-96 h-96 rounded-full bg-[#FF2F75]/15 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md space-y-5">
        <div className="flex items-center justify-between text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-semibold text-white/75 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Site
          </Link>
          <Link
            to="/admin/login"
            className="font-semibold text-[#FF6B9D] hover:text-white transition-colors"
          >
            Admin Studio Login &rarr;
          </Link>
        </div>

        <div className="bg-[#001A4D] border border-white/15 rounded-2xl overflow-hidden shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)]">
          <div className="h-1 w-full bg-gradient-to-r from-[#FF2F75] via-[#FD4040] to-[#FF5A00]" />
          <div className="p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <BrandLogo withTagline darkBg compact />
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-[#FF6B9D]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Root Access
                </span>
              </div>

              <div>
                <h1 className="font-display font-bold text-2xl text-white">
                  {showWebSetup ? 'Bootstrap Initial Super Admin' : 'Super Admin Portal'}
                </h1>
                <p className="text-xs text-white/70 mt-1 leading-relaxed">
                  Restricted authentication for provisioning Admin accounts and overseeing root access.
                </p>
              </div>
            </div>

            {adminUser && adminUser.role !== 'super_admin' && (
              <div className="p-3 rounded-lg bg-white/10 border border-white/15 text-xs text-white/85 flex items-center justify-between gap-2">
                <span>
                  Currently signed in as regular Admin (<strong>{adminUser.email}</strong>).
                </span>
                <button
                  type="button"
                  onClick={logoutAdmin}
                  className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-semibold shrink-0"
                >
                  Switch
                </button>
              </div>
            )}

            {bootstrapInfo.checked && !bootstrapInfo.hasSuperAdmin && (
              <div className="p-3.5 rounded-lg bg-[#001236] border border-[#FF2F75]/40 space-y-2 text-xs">
                <p className="font-semibold text-[#FF6B9D] flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" />
                  No Super Admin exists yet
                </p>
                <p className="text-white/75 leading-relaxed">
                  Create your initial Super Admin securely via CLI in{' '}
                  <code className="px-1.5 py-0.5 rounded bg-white/10 text-white">
                    public-says-server
                  </code>
                  :
                </p>
                <pre className="p-2 rounded bg-black/40 text-[11px] text-white font-mono overflow-x-auto">
                  npm run create-super-admin
                </pre>
                {bootstrapInfo.webSetupEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowWebSetup((v) => !v);
                      setError('');
                    }}
                    className="text-[11px] font-semibold text-[#FF6B9D] hover:underline"
                  >
                    {showWebSetup ? 'Back to Sign In' : 'Use Server Setup Key instead'}
                  </button>
                )}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-md bg-[#FF2F75]/15 border border-[#FF2F75]/40 text-xs font-medium text-[#FFD0DF]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {showWebSetup && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-white/85 mb-1.5">
                      Server Setup Key
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={setupKey}
                        onChange={(e) => setSetupKey(e.target.value)}
                        placeholder="SUPER_ADMIN_SETUP_KEY from .env"
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-md bg-[#001236] border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF2F75]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-white/85 mb-1.5">
                      Super Admin Name
                    </label>
                    <input
                      type="text"
                      value={setupName}
                      onChange={(e) => setSetupName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#001236] border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF2F75]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-white/85 mb-1.5">
                  Super Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="founder@publicsays.com"
                    required
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-md bg-[#001236] border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF2F75]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/85 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                    autoComplete="current-password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-md bg-[#001236] border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF2F75]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/60 hover:text-white"
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !email.trim() || !password}
                className="w-full py-2.5 rounded-md bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(255,47,117,0.45)] hover:opacity-95 transition-opacity disabled:opacity-50"
              >
                {submitting ? (
                  <BusyLabel>Authenticating…</BusyLabel>
                ) : showWebSetup ? (
                  'Create Initial Super Admin'
                ) : (
                  'Sign In to Super Admin Console'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
