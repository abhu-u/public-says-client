/**
 * Lightweight stale-while-revalidate cache (in-memory + sessionStorage)
 * used to render repeat visits immediately while refreshing in the background.
 */
const memoryCache = new Map();
const PREFIX = 'ps_cache_';

function readSession(key) {
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeSession(key, entry) {
  try {
    sessionStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore quota or privacy-mode storage errors
  }
}

function removeSession(key) {
  try {
    sessionStorage.removeItem(PREFIX + key);
  } catch {
    // Ignore storage errors
  }
}

export function getCachedData(key, maxAgeMs = 60000) {
  let entry = memoryCache.get(key);
  if (!entry) {
    entry = readSession(key);
    if (entry) memoryCache.set(key, entry);
  }
  if (!entry || typeof entry !== 'object' || !entry.ts) return null;
  if (Date.now() - entry.ts > maxAgeMs) return null;
  return entry.data ?? null;
}

export function setCachedData(key, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  writeSession(key, entry);
}

export function clearCachedData(key) {
  memoryCache.delete(key);
  removeSession(key);
}
