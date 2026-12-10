const memoryStore = new Map();

export function readJSON(key, fallback = null) {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    }
  } catch {
    // ignore storage errors
  }
  return memoryStore.has(key) ? memoryStore.get(key) : fallback;
}

export function writeJSON(key, value) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
      return;
    }
  } catch {
    // ignore storage errors
  }
  memoryStore.set(key, value);
}
