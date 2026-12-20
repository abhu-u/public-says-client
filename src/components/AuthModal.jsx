import { useEffect, useRef, useState } from 'react';
import { X, ShieldCheck, Mail, Lock, User } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import CustomSelect from './CustomSelect';
import ModalPortal from './ModalPortal';
import BusyLabel from './BusyLabel';
import {
  COUNTRY_OPTIONS,
  GENDER_OPTIONS,
  STATE_OPTIONS,
  validateBasicProfileFields,
} from '../utils/profileOptions';

export default function AuthModal() {
  const { authModalOpen, closeAuthModal, handleAuthSuccess } = useAuth();
  const [tab, setTab] = useState('login'); // 'login' | 'signup'

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [country, setCountry] = useState('India');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [demoOtp, setDemoOtp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const googleBtnRef = useRef(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (!authModalOpen || !googleClientId) {
      return;
    }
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
              country,
              location,
              city,
              age,
              gender,
              consentGiven: true,
            });
            handleAuthSuccess(res.token, res.user, { isNew: Boolean(res.isNew) });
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
        width: 360,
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
  }, [authModalOpen, googleClientId, tab]);

  if (!authModalOpen) return null;

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (tab === 'login') {
        const res = await api.auth.login({ email: email.trim(), password });
        handleAuthSuccess(res.token, res.user, { isNew: false });
      } else if (!otpStep) {
        const validationErr = validateBasicProfileFields({
          name,
          username,
          age,
          gender,
          country,
          location,
          city,
        });
        if (validationErr) {
          setError(validationErr);
          setSubmitting(false);
          return;
        }
        const res = await api.auth.sendEmailOtp({
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
          age,
          gender,
          country,
          location,
          city: city.trim(),
          consentGiven: true,
        });
        setOtpStep(true);
        setDemoOtp(res.demoOtp || '');
      } else {
        const res = await api.auth.verifyEmailOtp({
          email: email.trim(),
          code: otpCode.trim(),
        });
        handleAuthSuccess(res.token, res.user, { isNew: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
        <div className="bg-white border border-border rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto space-y-5 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> Quick Sign In
              </span>
              <h2 className="font-display font-bold text-xl text-ink mt-1.5">
                {tab === 'login' ? 'Sign in to save your vote & comment' : 'Create your Public Says account'}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeAuthModal}
              className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sign In / Sign Up Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-surface border border-border">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setOtpStep(false);
                setOtpCode('');
                setError('');
              }}
              className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                tab === 'login' ? 'bg-brand text-white' : 'text-muted hover:text-ink'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setOtpStep(false);
                setOtpCode('');
                setError('');
              }}
              className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                tab === 'signup' ? 'bg-brand text-white' : 'text-muted hover:text-ink'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-accent/15 border border-accent/40 text-xs text-ink">
              {error}
            </div>
          )}

              {googleClientId && (
            <div className="space-y-2.5">
              <div ref={googleBtnRef} className="flex justify-center" />
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-border" />
                <span className="shrink mx-3 text-[11px] text-caption">or continue with email</span>
                <div className="flex-grow border-t border-border" />
              </div>
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {tab === 'signup' && otpStep ? (
              <>
                <div className="p-3 rounded-lg bg-brand-wash/70 border border-brand-border text-xs text-ink space-y-1">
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
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border text-sm text-ink tracking-widest text-center font-semibold focus:outline-none focus:border-brand"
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
                          name: name.trim(),
                          username: username.trim(),
                          email: email.trim(),
                          password,
                          age,
                          gender,
                          country,
                          location,
                          city: city.trim(),
                          consentGiven: true,
                        });
                        setDemoOtp(res.demoOtp || '');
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
                  className="w-full py-2.5 rounded-lg bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white hover:opacity-95 text-sm font-semibold transition-opacity disabled:opacity-50"
                >
                  {submitting ? <BusyLabel>Verifying…</BusyLabel> : 'Verify & Create Account'}
                </button>
              </>
            ) : (
              <>
            {tab === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <User className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name *"
                    aria-label="Full name"
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username *"
                  aria-label="Username"
                  maxLength={50}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border text-sm text-ink focus:outline-none focus:border-brand"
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
                placeholder={tab === 'signup' ? 'Email address *' : 'Email address'}
                aria-label="Email address"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={tab === 'signup' ? 6 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'signup' ? 'Password (min 6 chars) *' : 'Password'}
                aria-label="Password"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            {tab === 'signup' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    required
                    min={13}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Age *"
                    aria-label="Age"
                    className="px-3 py-2 rounded-lg border border-border text-xs text-ink focus:outline-none focus:border-brand"
                  />
                  <CustomSelect
                    value={gender}
                    onChange={setGender}
                    size="xs"
                    ariaLabel="Gender"
                    options={GENDER_OPTIONS}
                    placeholder="Gender *"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="relative">
                    <CustomSelect
                      value={country}
                      onChange={setCountry}
                      size="xs"
                      ariaLabel="Country"
                      options={COUNTRY_OPTIONS}
                      placeholder="Country *"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-xs font-semibold text-caption"
                    >
                      *
                    </span>
                  </div>
                  <CustomSelect
                    value={location}
                    onChange={setLocation}
                    size="xs"
                    ariaLabel="State"
                    options={STATE_OPTIONS}
                    placeholder="State *"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City *"
                  aria-label="City"
                  className="w-full px-3 py-2 rounded-lg border border-border text-xs text-ink focus:outline-none focus:border-brand"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-[#FF2F75] bg-gradient-to-r from-[#FF2F75] to-[#FD4040] text-white hover:opacity-95 text-sm font-semibold transition-opacity disabled:opacity-50"
            >
              {submitting ? (
                <BusyLabel>Please wait…</BusyLabel>
              ) : tab === 'login' ? (
                'Sign In'
              ) : (
                'Continue & Verify Email'
              )}
            </button>
              </>
            )}
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
