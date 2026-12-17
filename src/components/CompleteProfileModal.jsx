import { useEffect, useState } from 'react';
import { User, MapPin, Calendar } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import ModalPortal from './ModalPortal';
import CustomSelect from './CustomSelect';
import BusyLabel from './BusyLabel';
import { COUNTRY_OPTIONS, GENDER_OPTIONS, STATE_OPTIONS } from '../utils/profileOptions';

export default function CompleteProfileModal() {
  const { user, needsProfileModal, refreshUser } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [age, setAge] = useState('');
  const [country, setCountry] = useState('India');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('');
  const [gender, setGender] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (needsProfileModal && user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setAge(user.age ? String(user.age) : '');
      setCountry(user.country || 'India');
      setLocation(user.location || '');
      setCity(user.city || '');
      setGender(user.gender || '');
      setError('');
    }
  }, [needsProfileModal, user]);

  if (!needsProfileModal || !user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !age || !country || !location || !city.trim()) {
      setError('Please complete all required profile details (name, age, country, state, and city) before continuing.');
      return;
    }
    const ageNum = Number(age);
    if (!Number.isFinite(ageNum) || ageNum < 13 || ageNum > 120) {
      setError('Please enter a valid age between 13 and 120.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await api.auth.updateMe({
        name: name.trim(),
        username: username.trim(),
        age: ageNum,
        country,
        location,
        city: city.trim(),
        gender,
        consentGiven: true,
      });
      localStorage.removeItem('public_says_incomplete_profile');
      await refreshUser();
      addToast('Profile details saved!');
    } catch (err) {
      setError(err.message || 'Could not save profile details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 backdrop-blur-[2px] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="bg-white border border-border rounded-2xl max-w-md w-full shadow-xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75]" />
          <div className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold">
                  Final Signup Step · Required
                </span>
                <h2 className="font-display font-bold text-xl text-ink mt-1.5">
                  Complete your profile
                </h2>
                <p className="text-xs text-caption mt-0.5">
                  Fill in your required basic details to finish setting up your Public Says account.
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-accent/15 border border-accent/40 text-xs text-ink">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-caption absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-border text-sm text-ink focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Username <span className="text-caption font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose a username"
                    maxLength={50}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-border text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-brand" /> Age
                  </span>
                </label>
                <input
                  type="number"
                  required
                  min={13}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Enter your age"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Country</label>
                  <CustomSelect
                    value={country}
                    onChange={setCountry}
                    options={COUNTRY_OPTIONS}
                    placeholder="Select Country"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand" /> State
                    </span>
                  </label>
                  <CustomSelect
                    value={location}
                    onChange={setLocation}
                    options={STATE_OPTIONS}
                    placeholder="Select State"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Your city"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Gender <span className="text-caption font-normal">(optional)</span>
                </label>
                <CustomSelect
                  value={gender}
                  onChange={setGender}
                  options={GENDER_OPTIONS}
                  placeholder="Select gender"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75] text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
                >
                  {saving ? <BusyLabel>Saving…</BusyLabel> : 'Save & Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
