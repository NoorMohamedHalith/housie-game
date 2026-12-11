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
  return readJSON(key, null);
}

export function loginProfile(name) {
  const suffix = getProfileKey();
  const key = `housie_profile_${suffix}`;
  const existing = readJSON(key, null);
  const profile = existing
    ? { ...existing, name: name.trim() || existing.name, loggedIn: true }
    : { id: uid('player'), name: name.trim() || 'Player', loggedIn: true };
  writeJSON(key, profile);
  return profile;
}

export function logoutProfile() {
  const suffix = getProfileKey();
  const key = `housie_profile_${suffix}`;
  const existing = readJSON(key, null);
  if (existing) {
    writeJSON(key, { ...existing, loggedIn: false });
  }
}

export function saveProfileName(name, avatar) {
  const suffix = getProfileKey();
  const key = `housie_profile_${suffix}`;
  const profile = getProfile();
  const updated = {
    ...profile,
    name: name?.trim() || profile.name,
    avatar: avatar ?? profile.avatar ?? '🦁'
  };
  writeJSON(key, updated);
  return updated;
}
