const KEYS = {
  favorites: 'weatherdash:favorites',
  recent: 'weatherdash:recent',
  lastWeather: 'weatherdash:lastWeather',
  unit: 'weatherdash:unit',
  theme: 'weatherdash:theme',
};

const RECENT_LIMIT = 6;
const FAVORITES_LIMIT = 12;

const memoryStore = new Map();
const previewMode = typeof window !== 'undefined' && window.__PREVIEW_MODE__ === true;

function safeGet(key) {
  if (previewMode) return memoryStore.has(key) ? memoryStore.get(key) : null;
  try {
    return window.localStorage.getItem(key);
  } catch (err) {
    return memoryStore.has(key) ? memoryStore.get(key) : null;
  }
}

function safeSet(key, value) {
  if (previewMode) {
    memoryStore.set(key, value);
    return;
  }
  try {
    window.localStorage.setItem(key, value);
  } catch (err) {
    memoryStore.set(key, value);
  }
}

function readJson(key, fallback) {
  const raw = safeGet(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function writeJson(key, value) {
  safeSet(key, JSON.stringify(value));
}

export function placeId(place) {
  if (place.id) return `geo-${place.id}`;
  return `coord-${place.latitude.toFixed(2)}-${place.longitude.toFixed(2)}`;
}


export function getFavorites() {
  return readJson(KEYS.favorites, []);
}

export function isFavorite(place) {
  const id = placeId(place);
  return getFavorites().some((fav) => fav.uid === id);
}

export function addFavorite(place) {
  const favorites = getFavorites();
  const uid = placeId(place);
  if (favorites.some((fav) => fav.uid === uid)) return favorites;
  const next = [{ uid, ...place }, ...favorites].slice(0, FAVORITES_LIMIT);
  writeJson(KEYS.favorites, next);
  return next;
}

export function removeFavorite(place) {
  const uid = placeId(place);
  const next = getFavorites().filter((fav) => fav.uid !== uid);
  writeJson(KEYS.favorites, next);
  return next;
}

export function toggleFavorite(place) {
  return isFavorite(place) ? removeFavorite(place) : addFavorite(place);
}

export function getRecentSearches() {
  return readJson(KEYS.recent, []);
}

export function addRecentSearch(place) {
  const uid = placeId(place);
  const existing = getRecentSearches().filter((entry) => entry.uid !== uid);
  const next = [{ uid, ...place }, ...existing].slice(0, RECENT_LIMIT);
  writeJson(KEYS.recent, next);
  return next;
}

export function clearRecentSearches() {
  writeJson(KEYS.recent, []);
  return [];
}


export function getLastWeather() {
  return readJson(KEYS.lastWeather, null);
}

export function setLastWeather(place, weatherPayload) {
  writeJson(KEYS.lastWeather, {
    place,
    weather: weatherPayload,
    savedAt: new Date().toISOString(),
  });
}


export function getUnit() {
  return safeGet(KEYS.unit) === 'fahrenheit' ? 'fahrenheit' : 'celsius';
}

export function setUnit(unit) {
  safeSet(KEYS.unit, unit === 'fahrenheit' ? 'fahrenheit' : 'celsius');
}

export function getTheme() {
  const stored = safeGet(KEYS.theme);
  if (stored === 'light' || stored === 'dark') return stored;
  if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function setTheme(theme) {
  safeSet(KEYS.theme, theme === 'dark' ? 'dark' : 'light');
}
