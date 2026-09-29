import {
  getWeatherIconSvg, getUtilityIconSvg, formatTemp, formatWind, formatVisibility,
  formatHour, formatClock, formatDayLabel, formatFullDate, degreesToCompass, usAqiCategory,
} from './utils.js';

const el = {};

const ELEMENT_IDS = [
  'searchForm', 'searchInput', 'suggestionsPanel', 'locationBtn', 'unitToggle', 'themeToggle', 'refreshBtn',
  'toast', 'errorBanner', 'errorMessage', 'offlineBanner', 'offlineMessage', 'loadingOverlay', 'loadingMessage',
  'heroSection', 'heroIcon', 'favoriteBtn', 'heroTemp', 'heroDescription', 'heroLocationName', 'heroLocationSecondary',
  'heroFeelsLike', 'heroHighLow', 'heroUpdated',
  'advisoriesSection', 'advisoriesList', 'detailGrid', 'hourlyScroller', 'tempChart', 'dailyList',
  'favoritesSection', 'favoritesList', 'recentSection', 'recentList',
];

export function init() {
  ELEMENT_IDS.forEach((id) => { el[id] = document.getElementById(id); });
  return el;
}

export function getEl() {
  return el;
}


let toastTimer = null;
export function showToast(message) {
  if (!el.toast) return;
  el.toast.textContent = message;
  el.toast.hidden = false;
  el.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.remove('is-visible');
    setTimeout(() => { el.toast.hidden = true; }, 200);
  }, 2600);
}

export function showLoading(message = 'Loading forecast\u2026') {
  if (!el.loadingOverlay) return;
  el.loadingMessage.textContent = message;
  el.loadingOverlay.hidden = false;
}

export function hideLoading() {
  if (!el.loadingOverlay) return;
  el.loadingOverlay.hidden = true;
}

export function showError(message) {
  if (!el.errorBanner) return;
  el.errorMessage.textContent = message;
  el.errorBanner.hidden = false;
}

export function clearError() {
  if (!el.errorBanner) return;
  el.errorBanner.hidden = true;
}

export function showOfflineBanner(savedAt) {
  if (!el.offlineBanner) return;
  const when = savedAt ? new Date(savedAt).toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric' }) : 'earlier';
  el.offlineMessage.textContent = `You're offline — showing the forecast saved from ${when}.`;
  el.offlineBanner.hidden = false;
}

export function hideOfflineBanner() {
  if (!el.offlineBanner) return;
  el.offlineBanner.hidden = true;
}


export function applySky(family, isDay) {
  if (!el.heroSection) return;
  el.heroSection.setAttribute('data-sky', `${family}-${isDay ? 'day' : 'night'}`);
}

function formatLocationLabel(place) {
  if (!place) return { primary: '--', secondary: '' };
  const secondaryParts = [place.admin1, place.country].filter((part) => part && part !== place.name);
  return { primary: place.name, secondary: secondaryParts.join(', ') };
}

export function renderHero(current, place, unit, isFavorite) {
  if (!el.heroSection) return;
  el.heroIcon.innerHTML = getWeatherIconSvg(current.iconKey, { size: 104 });
  el.heroTemp.textContent = formatTemp(current.temperature, unit);
  el.heroDescription.textContent = current.description;

  const { primary, secondary } = formatLocationLabel(place);
  el.heroLocationName.textContent = primary;
  el.heroLocationSecondary.textContent = secondary;

  el.heroFeelsLike.textContent = `Feels like ${formatTemp(current.apparentTemperature, unit)}`;
  el.heroHighLow.innerHTML = `H:&nbsp;${formatTemp(current.tempMax, unit)}&nbsp;&nbsp;L:&nbsp;${formatTemp(current.tempMin, unit)}`;

  const updated = new Date();
  el.heroUpdated.textContent = `Updated ${updated.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;

  updateFavoriteButton(isFavorite);
  applySky(current.family, current.isDay);
}

export function updateFavoriteButton(isFavorite) {
  if (!el.favoriteBtn) return;
  el.favoriteBtn.innerHTML = getUtilityIconSvg(isFavorite ? 'star' : 'starOutline', { size: 22 });
  el.favoriteBtn.classList.toggle('is-active', isFavorite);
  el.favoriteBtn.setAttribute('aria-pressed', String(isFavorite));
  el.favoriteBtn.setAttribute('aria-label', isFavorite ? 'Remove from favorites' : 'Save to favorites');
}

export function updateUnitToggle(unit) {
  if (!el.unitToggle) return;
  el.unitToggle.textContent = unit === 'fahrenheit' ? '\u00b0F' : '\u00b0C';
  el.unitToggle.setAttribute('aria-label', `Switch to ${unit === 'fahrenheit' ? 'Celsius' : 'Fahrenheit'}`);
}

export function updateThemeToggle(theme) {
  if (!el.themeToggle) return;
  el.themeToggle.innerHTML = getUtilityIconSvg(theme === 'dark' ? 'moon' : 'sun', { size: 19 });
  el.themeToggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
}


function uvCategoryLabel(uv) {
  if (uv === null || uv === undefined || Number.isNaN(uv)) return '';
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very high';
  return 'Extreme';
}

export function renderDetailGrid(current, aqi, unit) {
  if (!el.detailGrid) return;
  const aqiCategory = aqi ? usAqiCategory(aqi.usAqi) : null;

  const items = [
    {
      icon: 'humidity', label: 'Humidity',
      value: `${Math.round(current.humidity)}%`,
    },
    {
      icon: 'wind', label: 'Wind',
      value: formatWind(current.windSpeed, unit),
      sub: `${degreesToCompass(current.windDirection)} \u00b7 gusts ${formatWind(current.windGusts, unit)}`,
    },
    {
      icon: 'pressure', label: 'Pressure',
      value: `${Math.round(current.pressure)}`,
      sub: 'hPa',
    },
    {
      icon: 'visibility', label: 'Visibility',
      value: formatVisibility(current.visibility, unit),
    },
    {
      icon: 'uv', label: 'UV index',
      value: `${Math.round(current.uvIndex)}`,
      sub: uvCategoryLabel(current.uvIndex),
    },
    {
      icon: 'aqi', label: 'Air quality',
      value: aqi ? `${Math.round(aqi.usAqi)}` : '\u2014',
      sub: aqiCategory ? aqiCategory.label : 'Unavailable',
      tone: aqiCategory ? aqiCategory.tone : null,
    },
    {
      icon: 'sunrise', label: 'Sunrise',
      value: formatClock(current.sunrise),
    },
    {
      icon: 'sunset', label: 'Sunset',
      value: formatClock(current.sunset),
    },
  ];

  el.detailGrid.innerHTML = items.map((item) => `
    <div class="detail-card${item.tone ? ` tone-${item.tone}` : ''}">
      <div class="detail-icon">${getUtilityIconSvg(item.icon, { size: 20 })}</div>
      <div class="detail-copy">
        <span class="detail-label">${item.label}</span>
        <span class="detail-value">${item.value}</span>
        ${item.sub ? `<span class="detail-sub">${item.sub}</span>` : ''}
      </div>
    </div>
  `).join('');
}


export function renderAdvisories(advisories) {
  if (!el.advisoriesSection) return;
  if (!advisories || advisories.length === 0) {
    el.advisoriesSection.hidden = true;
    el.advisoriesList.innerHTML = '';
    return;
  }
  el.advisoriesSection.hidden = false;
  el.advisoriesList.innerHTML = advisories.map((advisory) => `
    <div class="advisory-card severity-${advisory.severity}">
      <div class="advisory-icon">${getUtilityIconSvg('alert', { size: 20 })}</div>
      <div class="advisory-copy">
        <span class="advisory-title">${advisory.title}</span>
        <p class="advisory-message">${advisory.message}</p>
      </div>
    </div>
  `).join('');
}


export function renderHourly(hourly, unit) {
  if (!el.hourlyScroller) return;
  el.hourlyScroller.innerHTML = hourly.map((hour, index) => `
    <div class="hourly-item">
      <span class="hourly-time">${index === 0 ? 'Now' : formatHour(hour.time)}</span>
      <div class="hourly-icon">${getWeatherIconSvg(hour.iconKey, { size: 32 })}</div>
      <span class="hourly-temp">${formatTemp(hour.temperature, unit)}</span>
      ${hour.precipitationProbability >= 20 ? `<span class="hourly-precip">${Math.round(hour.precipitationProbability)}%</span>` : '<span class="hourly-precip hourly-precip-empty"></span>'}
    </div>
  `).join('');
}

export function renderDaily(daily, unit) {
  if (!el.dailyList) return;
  const globalMax = Math.max(...daily.map((d) => d.tempMax));
  const globalMin = Math.min(...daily.map((d) => d.tempMin));
  const range = Math.max(globalMax - globalMin, 1);

  el.dailyList.innerHTML = daily.map((day, index) => {
    const leftPct = ((day.tempMin - globalMin) / range) * 100;
    const widthPct = ((day.tempMax - day.tempMin) / range) * 100;
    return `
      <div class="daily-row">
        <span class="daily-day">${formatDayLabel(day.date, index)}</span>
        <div class="daily-icon">${getWeatherIconSvg(day.iconKey, { size: 28 })}</div>
        <span class="daily-precip">${day.precipitationProbabilityMax >= 20 ? `${Math.round(day.precipitationProbabilityMax)}%` : ''}</span>
        <span class="daily-temp daily-temp-min">${formatTemp(day.tempMin, unit)}</span>
        <div class="daily-range-track">
          <div class="daily-range-fill" style="left:${leftPct}%;width:${widthPct}%;"></div>
        </div>
        <span class="daily-temp daily-temp-max">${formatTemp(day.tempMax, unit)}</span>
      </div>
    `;
  }).join('');
}


function renderChipList(container, places, { removable = false, emptyMessage }) {
  if (!container) return;
  if (!places || places.length === 0) {
    container.innerHTML = `<p class="chip-list-empty">${emptyMessage}</p>`;
    return;
  }
  container.innerHTML = places.map((place) => `
    <button type="button" class="chip" data-uid="${place.uid}">
      <span class="chip-name">${place.name}</span>
      ${removable ? `<span class="chip-remove" data-remove-uid="${place.uid}" aria-label="Remove ${place.name}">${getUtilityIconSvg('close', { size: 12 })}</span>` : ''}
    </button>
  `).join('');
}

export function renderFavorites(favorites) {
  renderChipList(el.favoritesList, favorites, { removable: true, emptyMessage: 'No favorites yet. Star a city to keep it here.' });
}

export function renderRecent(recent) {
  renderChipList(el.recentList, recent, { removable: false, emptyMessage: 'Your recent searches will show up here.' });
}

export function renderSuggestions(places) {
  if (!el.suggestionsPanel) return;
  if (!places || places.length === 0) {
    el.suggestionsPanel.hidden = true;
    el.suggestionsPanel.innerHTML = '';
    return;
  }
  el.suggestionsPanel.hidden = false;
  el.suggestionsPanel.innerHTML = places.map((place, index) => `
    <button type="button" class="suggestion-item" role="option" data-suggestion-index="${index}">
      ${getUtilityIconSvg('location', { size: 15 })}
      <span class="suggestion-name">${place.name}</span>
      <span class="suggestion-region">${[place.admin1, place.country].filter(Boolean).join(', ')}</span>
    </button>
  `).join('');
}

export function showSuggestionsMessage(message) {
  if (!el.suggestionsPanel) return;
  el.suggestionsPanel.hidden = false;
  el.suggestionsPanel.innerHTML = `<p class="suggestion-message">${message}</p>`;
}

export function clearSuggestions() {
  if (!el.suggestionsPanel) return;
  el.suggestionsPanel.hidden = true;
  el.suggestionsPanel.innerHTML = '';
}

export function setSearchValue(value) {
  if (el.searchInput) el.searchInput.value = value;
}
