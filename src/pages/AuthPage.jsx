import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, ShieldCheck, ArrowRight } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/ToastContext';
import PublicLayout from '../components/PublicLayout';
import CustomSelect from '../components/CustomSelect';
import BusyLabel from '../components/BusyLabel';

const STATE_OPTIONS = [
  { value: '', label: 'Select State' },
  { value: 'Andhra Pradesh', label: 'Andhra Pradesh' },
  { value: 'Arunachal Pradesh', label: 'Arunachal Pradesh' },
  { value: 'Assam', label: 'Assam' },
  { value: 'Bihar', label: 'Bihar' },
  { value: 'Chhattisgarh', label: 'Chhattisgarh' },
  { value: 'Delhi', label: 'Delhi' },
  { value: 'Goa', label: 'Goa' },
  { value: 'Gujarat', label: 'Gujarat' },
  { value: 'Haryana', label: 'Haryana' },
  { value: 'Himachal Pradesh', label: 'Himachal Pradesh' },
  { value: 'Jammu & Kashmir', label: 'Jammu & Kashmir' },
  { value: 'Jharkhand', label: 'Jharkhand' },
  { value: 'Karnataka', label: 'Karnataka' },
  { value: 'Kerala', label: 'Kerala' },
  { value: 'Madhya Pradesh', label: 'Madhya Pradesh' },
  { value: 'Maharashtra', label: 'Maharashtra' },
  { value: 'Manipur', label: 'Manipur' },
  { value: 'Meghalaya', label: 'Meghalaya' },
  { value: 'Mizoram', label: 'Mizoram' },
  { value: 'Nagaland', label: 'Nagaland' },
  { value: 'Odisha', label: 'Odisha' },
  { value: 'Punjab', label: 'Punjab' },
  { value: 'Rajasthan', label: 'Rajasthan' },
  { value: 'Sikkim', label: 'Sikkim' },
  { value: 'Tamil Nadu', label: 'Tamil Nadu' },
  { value: 'Telangana', label: 'Telangana' },
  { value: 'Tripura', label: 'Tripura' },
  { value: 'Uttar Pradesh', label: 'Uttar Pradesh' },
  { value: 'Uttarakhand', label: 'Uttarakhand' },
  { value: 'West Bengal', label: 'West Bengal' },
  { value: 'Other', label: 'Other / International' },
];

export default function AuthPage({ initialMode = 'login' }) {
  const navigate = useNavigate();
  const { user, handleAuthSuccess } = useAuth();
  const { addToast } = useToast();

  const [tab, setTab] = useState(initialMode); // 'login' | 'signup'
  const [forgotMode, setForgotMode] = useState(false);

  // Email & Password
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [country, setCountry] = useState('India');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [demoOtp, setDemoOtp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const googleBtnRef = useRef(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    setTab(initialMode);
    setError('');
    setForgotMode(false);
    setOtpStep(false);
    setOtpCode('');
    setDemoOtp('');
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      navigate(user.role && user.role !== 'user' ? '/admin' : '/');
    }
  }, [user, navigate]);

  const finishAuth = (token, authedUser, isNew = false) => {
    handleAuthSuccess(token, authedUser, { isNew });
    addToast(tab === 'signup' ? 'Account created!' : 'Signed in successfully');
    navigate(authedUser?.role && authedUser.role !== 'user' ? '/admin' : '/');
  };

  useEffect(() => {
    if (!googleClientId) return;
    const initGsi = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response?.credential) return;
          setError('');
          setSubmitting(true);
          try {
            const res = await api.auth.google({
              credential: response.credential,
              name,
              ageGroup,
              country,
              location,
              city,
              consentGiven: true,
            });
            finishAuth(res.token, res.user, Boolean(res.isNew));
          } catch (err) {
            setError(err.message);
          } finally {
            setSubmitting(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 380,
        text: tab === 'signup' ? 'signup_with' : 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }
    const scriptId = 'google-gsi-script';
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initGsi;
      document.body.appendChild(script);
    } else {
      script.addEventListener('load', initGsi);
      return () => script.removeEventListener('load', initGsi);
    }
  }, [googleClientId, tab]);

  const handleGoogleFallback = () => {
    setError('Google Sign-In is currently unavailable. Please sign in with email or phone.');
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (forgotMode) {
        await api.auth.forgotPassword(email);
        addToast('If an account exists, a password reset email has been sent.');
        setForgotMode(false);
      } else if (tab === 'login') {
        const res = await api.auth.login({ email, password });
        finishAuth(res.token, res.user);
      } else if (!otpStep) {
        const res = await api.auth.sendEmailOtp({
          name,
          email,
          password,
          ageGroup,
          country,
          location,
          city,
          consentGiven: true,
        });
        setOtpStep(true);
        setDemoOtp(res.demoOtp || '');
        addToast(`Verification code sent to ${email}`);
      } else {
        const res = await api.auth.verifyEmailOtp({ email, code: otpCode });
        finishAuth(res.token, res.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto py-6">
        <div className="bg-white border border-border/80 rounded-2xl shadow-md p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-wash text-brand text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {tab === 'login' ? 'Welcome Back' : 'Create Account'}
            </span>
            <h1 className="font-display font-bold text-2xl text-ink">
              {tab === 'login' ? 'Sign in to Public Says' : 'Join Public Says'}
            </h1>
            <p className="text-xs text-caption">
              Vote on live polls, track your opinion history, and unlock badges.
            </p>
          </div>

          {/* Login / Sign Up Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-surface border border-border">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
                setForgotMode(false);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'login' ? 'bg-brand text-white shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setError('');
                setForgotMode(false);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'signup' ? 'bg-brand text-white shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-accent/15 border border-accent/40 text-xs text-ink">
              {error}
            </div>
          )}

          {/* Google Auth Section */}
          <div className="space-y-2.5">
            {googleClientId ? (
              <div ref={googleBtnRef} className="flex justify-center" />
            ) : (
              <button
                type="button"
                onClick={handleGoogleFallback}
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl border border-border bg-white hover:bg-surface text-sm font-semibold text-ink flex items-center justify-center gap-2.5 transition-colors"
              >
                <span className="w-5 h-5 rounded-full bg-brand-wash text-brand font-bold text-xs flex items-center justify-center">
                  G
                </span>
                {tab === 'signup' ? 'Sign up with Google' : 'Continue with Google'}
              </button>
            )}

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-border" />
              <span className="shrink mx-3 text-[11px] text-caption">
                or use email
              </span>
              <div className="flex-grow border-t border-border" />
            </div>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {tab === 'signup' && otpStep ? (
              <>
                <div className="p-3 rounded-xl bg-brand-wash/70 border border-brand-border text-xs text-ink space-y-1">
                  <p className="font-semibold">Verify your email</p>
                  <p className="text-muted">
                    Enter the 6-digit code sent to <strong>{email}</strong>.
                  </p>
                  {demoOtp && (
                    <p className="text-brand-dark font-mono pt-1">Demo code: {demoOtp}</p>
                  )}
                </div>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit verification code"
                  className="w-full px-4 py-2.5 rounded-xl border border-border text-sm text-ink tracking-widest text-center font-semibold focus:outline-none focus:border-brand"
                />
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep(false);
                      setOtpCode('');
                      setError('');
                    }}
                    className="text-muted hover:text-ink font-semibold"
                  >
                    ← Edit details
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={async () => {
                      setError('');
                      setSubmitting(true);
                      try {
                        const res = await api.auth.sendEmailOtp({
                          name,
                          email,
                          password,
                          ageGroup,
                          country,
                          location,
                          city,
                          consentGiven: true,
                        });
                        setDemoOtp(res.demoOtp || '');
                        addToast('New verification code sent');
                      } catch (err) {
                        setError(err.message);
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    className="text-brand font-semibold hover:underline disabled:opacity-50"
                  >
                    {submitting ? <BusyLabel>Sending…</BusyLabel> : 'Resend code'}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={submitting || !otpCode.trim()}
                  className="w-full py-2.5 rounded-xl bg-brand text-white hover:bg-brand-dark text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {submitting ? <BusyLabel>Verifying…</BusyLabel> : 'Verify & Create Account'}
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </>
            ) : (
              <>
              {tab === 'signup' && !forgotMode && (
                <div className="relative">
                  <User className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              {!forgotMode && (
                <div className="relative">
                  <Lock className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 6 characters)"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              )}

              {tab === 'signup' && !forgotMode && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <CustomSelect
                      value={ageGroup}
                      onChange={setAgeGroup}
                      size="xs"
                      ariaLabel="Age group"
                      options={[
                        { value: '', label: 'Age group' },
                        { value: '18-24', label: '18–24' },
                        { value: '25-34', label: '25–34' },
                        { value: '35-44', label: '35–44' },
                        { value: '45+', label: '45+' },
                      ]}
                    />
                    <CustomSelect
                      value={country}
                      onChange={setCountry}
                      size="xs"
                      ariaLabel="Country"
                      options={[
                        { value: 'India', label: 'India' },
                        { value: 'United States', label: 'United States' },
                        { value: 'United Kingdom', label: 'United Kingdom' },
                        { value: 'Canada', label: 'Canada' },
                        { value: 'Australia', label: 'Australia' },
                        { value: 'United Arab Emirates', label: 'UAE' },
                        { value: 'Singapore', label: 'Singapore' },
                        { value: 'Other', label: 'Other Country' },
                      ]}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <CustomSelect
                      value={location}
                      onChange={setLocation}
                      size="xs"
                      ariaLabel="State"
                      options={STATE_OPTIONS}
                    />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="px-3 py-2 rounded-xl border border-border text-xs text-ink focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>
              )}

              {tab === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setForgotMode((v) => !v)}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    {forgotMode ? 'Back to login' : 'Forgot password?'}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-brand text-white hover:bg-brand-dark text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {submitting ? (
                  <BusyLabel>Please wait…</BusyLabel>
                ) : forgotMode ? (
                  'Send Reset Link'
                ) : tab === 'login' ? (
                  'Sign In'
                ) : (
                  'Continue & Verify Email'
                )}
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
              </>
            )}
            </form>

          <p className="text-center text-xs text-caption pt-1">
            {tab === 'login' ? (
              <>
                New to Public Says?{' '}
                <Link to="/signup" className="text-brand font-semibold hover:underline">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link to="/login" className="text-brand font-semibold hover:underline">
                  Sign in
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}

