export const STATE_OPTIONS = [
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

export const COUNTRY_OPTIONS = [
  { value: 'India', label: 'India' },
  { value: 'United States', label: 'United States' },
  { value: 'United Kingdom', label: 'United Kingdom' },
  { value: 'Canada', label: 'Canada' },
  { value: 'Australia', label: 'Australia' },
  { value: 'United Arab Emirates', label: 'UAE' },
  { value: 'Singapore', label: 'Singapore' },
  { value: 'Other', label: 'Other Country' },
];

export const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Prefer not to say', label: 'Prefer not to say' },
];

export function isBasicProfileComplete(u) {
  if (!u) return true;
  const hasName = Boolean(u.name && String(u.name).trim());
  const hasUsername = Boolean(u.username && String(u.username).trim());
  const hasAge = Boolean(u.age) || Boolean(u.ageGroup && String(u.ageGroup).trim());
  const hasGender = Boolean(u.gender && String(u.gender).trim());
  const hasCountry = Boolean(u.country && String(u.country).trim());
  const hasState = Boolean(u.location && String(u.location).trim());
  const hasCity = Boolean(u.city && String(u.city).trim());
  return hasName && hasUsername && hasAge && hasGender && hasCountry && hasState && hasCity;
}

export function validateBasicProfileFields({ name, username, age, gender, country, location, city }) {
  if (!name || !String(name).trim()) return 'Full name is required.';
  if (!username || !String(username).trim()) return 'Username is required.';
  const ageNum = Number(age);
  if (!age || !Number.isFinite(ageNum) || ageNum < 13 || ageNum > 120) {
    return 'Please enter a valid age between 13 and 120.';
  }
  if (!gender || !String(gender).trim()) return 'Please select a gender.';
  if (!country || !String(country).trim()) return 'Please select a country.';
  if (!location || !String(location).trim()) return 'Please select a state.';
  if (!city || !String(city).trim()) return 'City is required.';
  return null;
}
