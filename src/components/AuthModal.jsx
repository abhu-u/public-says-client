import { useEffect, useRef, useState } from 'react';
import { X, Phone, ShieldCheck, Mail } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import CustomSelect from './CustomSelect';
import ModalPortal from './ModalPortal';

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

export default function AuthModal() {
  const { authModalOpen, closeAuthModal, handleAuthSuccess } = useAuth();
  const [mode, setMode] = useState('phone'); // 'phone' | 'social'
  const [socialProvider, setSocialProvider] = useState('google');

  // Phone OTP state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState('');

  // Social state
  const [email, setEmail] = useState('');

  // Optional demographic consent
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [gender, setGender] = useState('');
  const [consentGiven, setConsentGiven] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const googleBtnRef = useRef(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (!authModalOpen || mode !== 'social' || socialProvider !== 'google' || !googleClientId) {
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
              location,
              ageGroup,
              gender,
              consentGiven,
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
        text: 'continue_with',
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
  }, [authModalOpen, mode, socialProvider, googleClientId]);

  if (!authModalOpen) return null;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.auth.requestOtp(phone);
      setOtpSent(true);
      setDemoOtp(res.demoOtp || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.auth.verifyOtp({
        phone,
        otp,
        name,
        location,
        ageGroup,
        gender,
        consentGiven,
      });
      handleAuthSuccess(res.token, res.user, { isNew: Boolean(res.isNew) });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSocialSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res =
        socialProvider === 'google'
          ? await api.auth.google({
              email,
              name,
              location,
              ageGroup,
              gender,
              consentGiven,
            })
          : await api.auth.social({
              provider: socialProvider,
              email,
              name,
              location,
              ageGroup,
              gender,
              consentGiven,
            });
      handleAuthSuccess(res.token, res.user, { isNew: Boolean(res.isNew) });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-md w-full p-6 max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> Quick Verification
            </span>
            <h2 className="font-display font-bold text-xl text-ink mt-1.5">
              Sign in to save your vote &amp; comment
            </h2>
            <p className="text-xs text-caption mt-0.5">
              Verify once with Phone OTP or social login. Your pending action will be saved automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-brand-wash border border-brand-border text-xs text-ink">
            {error}
          </div>
        )}

        {/* Method Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-md bg-surface border border-border">
          <button
            type="button"
            onClick={() => { setMode('phone'); setError(''); }}
            className={`py-2 rounded-sm text-xs font-semibold transition-colors ${
              mode === 'phone' ? 'bg-brand text-white' : 'text-muted hover:text-ink'
            }`}
          >
            Phone OTP (India)
          </button>
          <button
            type="button"
            onClick={() => { setMode('social'); setError(''); }}
            className={`py-2 rounded-sm text-xs font-semibold transition-colors ${
              mode === 'social' ? 'bg-brand text-white' : 'text-muted hover:text-ink'
            }`}
          >
            Google / FB / X
          </button>
        </div>

        {mode === 'phone' ? (
          !otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Phone Number <span className="text-accent">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting || !phone.trim()}
                className="w-full py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {submitting ? 'Sending OTP…' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3.5">
              {demoOtp && (
                <div className="p-2.5 rounded-md bg-accent/15 text-xs text-ink">
                  Demo OTP: <strong className="font-mono">{demoOtp}</strong>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Enter 6-digit OTP <span className="text-accent">*</span>
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="6-digit OTP"
                  required
                  className="w-full px-3.5 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="px-3 py-2 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
                />
                <CustomSelect
                  value={location}
                  onChange={setLocation}
                  size="xs"
                  ariaLabel="State"
                  options={STATE_OPTIONS}
                />
              </div>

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
                  value={gender}
                  onChange={setGender}
                  size="xs"
                  ariaLabel="Gender"
                  options={[
                    { value: '', label: 'Gender (optional)' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Male', label: 'Male' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
              </div>

              <label className="flex items-start gap-2 text-[11px] text-caption">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-0.5 accent-brand"
                />
                <span>I consent to sharing optional demographic info for regional poll comparisons.</span>
              </label>

              <button
                type="submit"
                disabled={submitting || !otp.trim()}
                className="w-full py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {submitting ? 'Verifying…' : 'Verify & Continue'}
              </button>
            </form>
          )
        ) : (
          <form onSubmit={handleSocialSubmit} className="space-y-3.5">
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'google', label: 'Google' },
                { id: 'facebook', label: 'Facebook' },
                { id: 'x', label: 'X (Twitter)' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSocialProvider(p.id)}
                  className={`py-2 rounded-md border text-xs font-semibold transition-colors ${
                    socialProvider === p.id
                      ? 'bg-brand-wash border-brand text-brand-dark'
                      : 'bg-surface border-border text-muted hover:text-ink'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {socialProvider === 'google' && googleClientId && (
              <div className="space-y-2">
                <div ref={googleBtnRef} className="flex justify-center" />
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-border" />
                  <span className="shrink mx-3 text-[11px] text-caption">or continue with email</span>
                  <div className="flex-grow border-t border-border" />
                </div>
              </div>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-caption absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-md border border-border text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="px-3 py-2 rounded-md border border-border text-xs text-ink focus:outline-none focus:border-brand"
              />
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
                value={location}
                onChange={setLocation}
                size="xs"
                ariaLabel="State"
                options={STATE_OPTIONS}
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !email.trim()}
              className="w-full py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {submitting ? 'Signing in…' : `Continue with ${socialProvider.toUpperCase()}`}
            </button>
          </form>
        )}
      </div>
    </div>
    </ModalPortal>
  );
}

