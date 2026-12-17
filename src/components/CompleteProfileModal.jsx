import { useEffect, useState } from 'react';
import { User, MapPin, Calendar, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import ModalPortal from './ModalPortal';
import CustomSelect from './CustomSelect';
import BusyLabel from './BusyLabel';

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

const AGE_GROUPS = [
  { value: '', label: 'Select Age Group' },
  { value: '18-24', label: '18–24' },
  { value: '25-34', label: '25–34' },
  { value: '35-44', label: '35–44' },
  { value: '45-54', label: '45–54' },
  { value: '55+', label: '55+' },
];

export default function CompleteProfileModal() {
  const { user, needsProfileModal, closeProfileModal, refreshUser } = useAuth();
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
    if (!name.trim() || !age || !location) {
      setError('Please fill in your name, age, and state.');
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
      await refreshUser();
      addToast('Profile details saved!');
      closeProfileModal();
    } catch (err) {
      setError(err.message || 'Could not save profile details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-[1px] p-4">
        <div className="bg-white border border-border rounded-2xl max-w-md w-full shadow-xl overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#FF5A00] via-[#FD4040] to-[#FF2F75]" />
          <div className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-wash text-brand-dark text-[11px] font-semibold">
                  Almost done
                </span>
                <h2 className="font-display font-bold text-xl text-ink mt-1.5">
                  Complete your profile
                </h2>
                <p className="text-xs text-caption mt-0.5">
                  Tell us a few quick details so polls reflect your state and age group.
                </p>
              </div>
              <button
                type="button"
                onClick={closeProfileModal}
                className="p-1.5 rounded-sm text-caption hover:text-ink hover:bg-surface"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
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
                  options={[
                    { value: '', label: 'Select gender' },
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Prefer not to say', label: 'Prefer not to say' },
                  ]}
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
