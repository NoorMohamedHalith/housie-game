import { readJSON, writeJSON } from './storage.js';
import { uid } from './random.js';

export function getProfileKey() {
  if (typeof window === 'undefined') return 'default';
  const params = new URLSearchParams(window.location.search);
  return params.get('profile') || 'default';
}

export function getProfile() {
  const suffix = getProfileKey();
  const key = `housie_profile_${suffix}`;
  let profile = readJSON(key, null);
  if (!profile) {
    profile = {
      id: uid('player'),
      name: suffix === 'default' ? 'Player' : `Player ${suffix}`
    };
    writeJSON(key, profile);
  }
  return profile;
}

export function saveProfileName(name) {
  const suffix = getProfileKey();
  const key = `housie_profile_${suffix}`;
  const profile = getProfile();
  const updated = { ...profile, name: name.trim() || profile.name };
  writeJSON(key, updated);
  return updated;
}
