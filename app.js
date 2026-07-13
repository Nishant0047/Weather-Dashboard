import * as api from './api.js';
import * as storage from './storage.js';
import * as weatherModel from './weather.js';
import * as location from './location.js';
import * as theme from './theme.js';
import * as charts from './charts.js';
import * as ui from './ui.js';
import { debounce } from './utils.js';

const DEFAULT_PLACE = {
  id: null, name: 'New York', admin1: 'New York', country: 'United States',
  countryCode: 'US', latitude: 40.7128, longitude: -74.006,
};

const state = {
  place: null,
  normalized: null,
  airQuality: null,
  unit: 'celsius',
  suggestions: [],
  requestToken: 0,
};


async function loadWeatherFor(place, { recordRecent = true, silent = false } = {}) {
  const token = ++state.requestToken;
  if (!silent) ui.showLoading(`Reading the sky over ${place.name}\u2026`);
  ui.clearError();

  try {
    const [forecastRaw, airQualityRaw] = await Promise.all([
      api.getForecast(place.latitude, place.longitude),
      api.getAirQuality(place.latitude, place.longitude),
    ]);
    if (token !== state.requestToken) return; 

    const normalized = weatherModel.normalizeForecast(forecastRaw);
    const aqi = weatherModel.normalizeAirQuality(airQualityRaw);

    state.place = place;
    state.normalized = normalized;
    state.airQuality = aqi;

    storage.setLastWeather(place, { forecastRaw, airQualityRaw });
    if (recordRecent) storage.addRecentSearch(place);

    ui.hideOfflineBanner();
    renderAll();
  } catch (err) {
    if (token !== state.requestToken) return;
    const cached = storage.getLastWeather();
    if (cached) {
      applyCached(cached, place);
      ui.showToast(`Couldn't refresh \u2014 ${err.message.toLowerCase()}`);
    } else {
      ui.showError(err.message || 'Something went wrong fetching the forecast.');
    }
  } finally {
    if (token === state.requestToken) ui.hideLoading();
  }
}

function applyCached(cached, fallbackPlace) {
  const place = cached.place || fallbackPlace;
  const normalized = weatherModel.normalizeForecast(cached.weather.forecastRaw);
  const aqi = weatherModel.normalizeAirQuality(cached.weather.airQualityRaw);
  state.place = place;
  state.normalized = normalized;
  state.airQuality = aqi;
  ui.showOfflineBanner(cached.savedAt);
  renderAll();
}

function renderAll() {
  const { current, hourly, daily } = state.normalized;
  const advisories = weatherModel.computeAdvisories(state.normalized);
  const favorite = storage.isFavorite(state.place);

  ui.renderHero(current, state.place, state.unit, favorite);
  ui.renderDetailGrid(current, state.airQuality, state.unit);
  ui.renderAdvisories(advisories);
  ui.renderHourly(hourly, state.unit);
  ui.renderDaily(daily, state.unit);
  ui.renderFavorites(storage.getFavorites());
  ui.renderRecent(storage.getRecentSearches());
  charts.renderTemperatureChart(ui.getEl().tempChart, hourly, state.unit);
}

function selectPlace(place, options) {
  ui.clearSuggestions();
  ui.setSearchValue('');
  loadWeatherFor(place, options);
}


const runSuggestionSearch = debounce(async (query) => {
  if (query.trim().length < 2) {
    ui.clearSuggestions();
    return;
  }
  try {
    const results = await api.searchPlaces(query);
    state.suggestions = results;
    if (results.length === 0) {
      ui.showSuggestionsMessage(`No matches for \u201c${query}\u201d.`);
    } else {
      ui.renderSuggestions(results);
    }
  } catch (err) {
    ui.showSuggestionsMessage('Search is unavailable right now.');
  }
}, 350);

function handleSearchInput(event) {
  runSuggestionSearch(event.target.value);
}

async function handleSearchSubmit(event) {
  event.preventDefault();
  const query = ui.getEl().searchInput.value.trim();
  if (!query) {
    ui.showSuggestionsMessage('Type a city name or postal code to search.');
    return;
  }
  if (state.suggestions.length > 0) {
    selectPlace(state.suggestions[0]);
    return;
  }
  try {
    const results = await api.searchPlaces(query);
    if (results.length === 0) {
      ui.showError(`Can\u2019t find \u201c${query}\u201d. Check the spelling or try a nearby city.`);
      return;
    }
    selectPlace(results[0]);
  } catch (err) {
    ui.showError(err.message || 'Search is unavailable right now.');
  }
}

function handleSuggestionClick(event) {
  const item = event.target.closest('[data-suggestion-index]');
  if (!item) return;
  const index = Number(item.getAttribute('data-suggestion-index'));
  const place = state.suggestions[index];
  if (place) selectPlace(place);
}


async function handleLocateClick() {
  const el = ui.getEl();
  el.locationBtn.disabled = true;
  el.locationBtn.classList.add('is-busy');
  try {
    const coords = await location.getCurrentCoords();
    const place = await api.reverseGeocode(coords.latitude, coords.longitude);
    selectPlace(place);
  } catch (err) {
    ui.showToast(err.message || 'Couldn\u2019t determine your location.');
  } finally {
    el.locationBtn.disabled = false;
    el.locationBtn.classList.remove('is-busy');
  }
}

function handleRefreshClick() {
  if (!state.place) return;
  loadWeatherFor(state.place, { recordRecent: false });
}

function handleFavoriteClick() {
  if (!state.place) return;
  storage.toggleFavorite(state.place);
  const favorite = storage.isFavorite(state.place);
  ui.updateFavoriteButton(favorite);
  ui.renderFavorites(storage.getFavorites());
  ui.showToast(favorite ? `Added ${state.place.name} to favorites` : `Removed ${state.place.name} from favorites`);
}

function handleChipListClick(event) {
  const removeTarget = event.target.closest('[data-remove-uid]');
  if (removeTarget) {
    event.stopPropagation();
    const uid = removeTarget.getAttribute('data-remove-uid');
    const target = storage.getFavorites().find((f) => f.uid === uid);
    if (target) {
      storage.removeFavorite(target);
      ui.renderFavorites(storage.getFavorites());
      if (state.place && storage.placeId(state.place) === uid) ui.updateFavoriteButton(false);
    }
    return;
  }
  const chip = event.target.closest('[data-uid]');
  if (!chip) return;
  const uid = chip.getAttribute('data-uid');
  const source = [...storage.getFavorites(), ...storage.getRecentSearches()];
  const place = source.find((p) => p.uid === uid);
  if (place) selectPlace(place);
}

function handleUnitToggle() {
  state.unit = state.unit === 'celsius' ? 'fahrenheit' : 'celsius';
  storage.setUnit(state.unit);
  ui.updateUnitToggle(state.unit);
  if (state.normalized) renderAll();
}

function handleThemeToggle() {
  const next = theme.toggleTheme();
  ui.updateThemeToggle(next);
  if (state.normalized) {
    charts.renderTemperatureChart(ui.getEl().tempChart, state.normalized.hourly, state.unit);
  }
}


function handleOffline() {
  const cached = storage.getLastWeather();
  if (cached) {
    applyCached(cached, state.place || DEFAULT_PLACE);
  } else {
    ui.showToast('You\u2019re offline and no saved forecast is available yet.');
  }
}

function handleOnline() {
  ui.hideOfflineBanner();
  if (state.place) loadWeatherFor(state.place, { recordRecent: false, silent: true });
}

async function determineInitialPlace() {
  const cached = storage.getLastWeather();
  if (cached && cached.place) return { place: cached.place, cached };

  if (location.isGeolocationSupported() && navigator.onLine) {
    try {
      const coords = await location.getCurrentCoords({ timeoutMs: 7000 });
      const place = await api.reverseGeocode(coords.latitude, coords.longitude);
      return { place, cached: null };
    } catch (err) {
    }
  }
  return { place: DEFAULT_PLACE, cached: null };
}

function wireEvents() {
  const el = ui.getEl();
  el.searchForm.addEventListener('submit', handleSearchSubmit);
  el.searchInput.addEventListener('input', handleSearchInput);
  el.searchInput.addEventListener('focus', () => {
    if (state.suggestions.length > 0) ui.renderSuggestions(state.suggestions);
  });
  el.suggestionsPanel.addEventListener('click', handleSuggestionClick);
  document.addEventListener('click', (event) => {
    if (!el.searchForm.contains(event.target)) ui.clearSuggestions();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') ui.clearSuggestions();
  });

  el.locationBtn.addEventListener('click', handleLocateClick);
  el.refreshBtn.addEventListener('click', handleRefreshClick);
  el.favoriteBtn.addEventListener('click', handleFavoriteClick);
  el.unitToggle.addEventListener('click', handleUnitToggle);
  el.themeToggle.addEventListener('click', handleThemeToggle);
  el.favoritesList.addEventListener('click', handleChipListClick);
  el.recentList.addEventListener('click', handleChipListClick);

  window.addEventListener('offline', handleOffline);
  window.addEventListener('online', handleOnline);
}

async function main() {
  ui.init();
  wireEvents();

  const currentTheme = theme.initTheme();
  ui.updateThemeToggle(currentTheme);

  state.unit = storage.getUnit();
  ui.updateUnitToggle(state.unit);

  ui.renderFavorites(storage.getFavorites());
  ui.renderRecent(storage.getRecentSearches());

  if (!navigator.onLine) {
    const cached = storage.getLastWeather();
    if (cached) {
      applyCached(cached, DEFAULT_PLACE);
      return;
    }
  }

  ui.showLoading('Finding your forecast\u2026');
  const { place, cached } = await determineInitialPlace();
  if (cached) {
    applyCached(cached, place);
    loadWeatherFor(place, { recordRecent: false, silent: true });
  } else {
    loadWeatherFor(place);
  }
}

document.addEventListener('DOMContentLoaded', main);
