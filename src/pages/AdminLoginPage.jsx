import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, ArrowLeft, Shield } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAdminAuth } from '../components/AdminAuthContext';
import { useToast } from '../components/ToastContext';
import BusyLabel from '../components/BusyLabel';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adminUser, adminLoading, loginAdmin } = useAdminAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const targetPath = location.state?.from?.pathname || '/admin';

  useEffect(() => {
    if (!adminLoading && adminUser) {
      navigate(targetPath, { replace: true });
    }
  }, [adminLoading, adminUser, navigate, targetPath]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const admin = await loginAdmin({
        email: email.trim(),
        password,
        portal: 'admin',
      });
      addToast(`Welcome back, ${admin.name}`);
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-35"
        style={{
          backgroundImage: 'radial-gradient(rgba(0, 26, 77, 0.14) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-brand transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Public Says
          </Link>
          <Link
            to="/super-admin/login"
            className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-brand transition-colors"
          >
            <Shield className="w-3.5 h-3.5" />
            Super Admin Portal &rarr;
          </Link>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1.5 rounded-[22px] bg-gradient-to-r from-[#FF2F75]/14 via-[#FD4040]/10 to-[#FF5A00]/14 blur-xl opacity-80"
          />
          <div className="relative bg-white border border-border rounded-2xl p-6 sm:p-8 shadow-[0_20px_48px_-22px_rgba(0,26,77,0.16)] space-y-6">
            <div className="space-y-2">
              <BrandLogo showSub />
              <h1 className="font-display font-bold text-2xl text-ink pt-2">
                Admin Studio Sign In
              </h1>
              <p className="text-xs text-muted leading-relaxed">
                Sign in with your Admin credentials to manage articles, polls, events, and moderation.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-md bg-[#FFF0F5] border border-[#FF2F75]/30 text-xs font-medium text-[#B8144D]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@publicsays.com"
                    required
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-caption hover:text-ink"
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
                {submitting ? <BusyLabel>Signing In…</BusyLabel> : 'Sign In to Admin Studio'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
