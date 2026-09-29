export function debounce(fn, wait = 300) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}


export function celsiusToFahrenheit(c) {
  return c * 9 / 5 + 32;
}

export function kmhToMph(kmh) {
  return kmh * 0.621371;
}

export function metersToFeet(m) {
  return m * 3.28084;
}

export function formatTemp(celsius, unit = 'celsius', { decimals = 0 } = {}) {
  if (celsius === null || celsius === undefined || Number.isNaN(celsius)) return '--°';
  const value = unit === 'fahrenheit' ? celsiusToFahrenheit(celsius) : celsius;
  return `${value.toFixed(decimals)}°`;
}

export function formatWind(kmh, unit = 'celsius') {
  if (kmh === null || kmh === undefined || Number.isNaN(kmh)) return '--';
  if (unit === 'fahrenheit') return `${Math.round(kmhToMph(kmh))} mph`;
  return `${Math.round(kmh)} km/h`;
}

export function formatVisibility(meters, unit = 'celsius') {
  if (meters === null || meters === undefined || Number.isNaN(meters)) return '--';
  if (unit === 'fahrenheit') {
    const miles = meters / 1609.344;
    return miles >= 10 ? '10+ mi' : `${miles.toFixed(1)} mi`;
  }
  const km = meters / 1000;
  return km >= 10 ? '10+ km' : `${km.toFixed(1)} km`;
}

export function degreesToCompass(deg) {
  const points = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(deg / 22.5) % 16;
  return points[(index + 16) % 16];
}

export function parseApiTime(isoString) {
  return new Date(isoString.length === 16 ? `${isoString}:00` : isoString);
}

export function formatHour(isoString) {
  const date = parseApiTime(isoString);
  return date.toLocaleTimeString('en-US', { hour: 'numeric' });
}

export function formatClock(isoString) {
  const date = parseApiTime(isoString);
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function formatDayLabel(isoString, index) {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  const date = parseApiTime(isoString);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatFullDate(isoString) {
  const date = parseApiTime(isoString);
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}


const WMO_TABLE = {
  0: { description: 'Clear sky', icon: 'clear' },
  1: { description: 'Mainly clear', icon: 'clear' },
  2: { description: 'Partly cloudy', icon: 'partly-cloudy' },
  3: { description: 'Overcast', icon: 'cloudy' },
  45: { description: 'Fog', icon: 'fog' },
  48: { description: 'Depositing rime fog', icon: 'fog' },
  51: { description: 'Light drizzle', icon: 'drizzle' },
  53: { description: 'Drizzle', icon: 'drizzle' },
  55: { description: 'Dense drizzle', icon: 'drizzle' },
  56: { description: 'Light freezing drizzle', icon: 'drizzle' },
  57: { description: 'Freezing drizzle', icon: 'drizzle' },
  61: { description: 'Slight rain', icon: 'rain' },
  63: { description: 'Rain', icon: 'rain' },
  65: { description: 'Heavy rain', icon: 'rain' },
  66: { description: 'Light freezing rain', icon: 'rain' },
  67: { description: 'Freezing rain', icon: 'rain' },
  71: { description: 'Slight snow', icon: 'snow' },
  73: { description: 'Snow', icon: 'snow' },
  75: { description: 'Heavy snow', icon: 'snow' },
  77: { description: 'Snow grains', icon: 'snow' },
  80: { description: 'Slight rain showers', icon: 'rain' },
  81: { description: 'Rain showers', icon: 'rain' },
  82: { description: 'Violent rain showers', icon: 'rain' },
  85: { description: 'Slight snow showers', icon: 'snow' },
  86: { description: 'Heavy snow showers', icon: 'snow' },
  95: { description: 'Thunderstorm', icon: 'thunderstorm' },
  96: { description: 'Thunderstorm with hail', icon: 'thunderstorm' },
  99: { description: 'Thunderstorm with heavy hail', icon: 'thunderstorm' },
};

export function getWeatherInfo(code, isDay = 1) {
  const entry = WMO_TABLE[code] || { description: 'Unknown', icon: 'cloudy' };
  const dayNight = isDay ? 'day' : 'night';
  const iconKey = entry.icon === 'clear' || entry.icon === 'partly-cloudy'
    ? `${entry.icon}-${dayNight}`
    : entry.icon;
  const family = ['clear', 'partly-cloudy'].includes(entry.icon) ? 'clear'
    : entry.icon === 'cloudy' ? 'cloudy'
    : entry.icon === 'fog' ? 'fog'
    : entry.icon === 'drizzle' || entry.icon === 'rain' ? 'rain'
    : entry.icon === 'snow' ? 'snow'
    : entry.icon === 'thunderstorm' ? 'storm'
    : 'cloudy';
  return { description: entry.description, iconKey, family, isDay: !!isDay };
}


export function usAqiCategory(aqi) {
  if (aqi === null || aqi === undefined || Number.isNaN(aqi)) return { label: '—', tone: 'neutral' };
  if (aqi <= 50) return { label: 'Good', tone: 'good' };
  if (aqi <= 100) return { label: 'Moderate', tone: 'moderate' };
  if (aqi <= 150) return { label: 'Unhealthy for sensitive groups', tone: 'sensitive' };
  if (aqi <= 200) return { label: 'Unhealthy', tone: 'unhealthy' };
  if (aqi <= 300) return { label: 'Very unhealthy', tone: 'very-unhealthy' };
  return { label: 'Hazardous', tone: 'hazardous' };
}


let iconInstanceCounter = 0;

function cloudShape(scale = 1, offsetX = 0, offsetY = 0) {
  const t = (x, y) => `translate(${offsetX} ${offsetY}) scale(${scale})`;
  return `
    <g transform="${t()}">
      <ellipse cx="22" cy="27" rx="14" ry="10" />
      <ellipse cx="35" cy="20" rx="13" ry="13" />
      <ellipse cx="47" cy="28" rx="11" ry="9" />
      <rect x="13" y="25" width="43" height="15" rx="7.5" />
    </g>`;
}

function sunShape(cx, cy, r) {
  const rays = [];
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI / 4) * i;
    const innerR = r + 4;
    const outerR = r + 11;
    const x1 = cx + innerR * Math.cos(angle);
    const y1 = cy + innerR * Math.sin(angle);
    const x2 = cx + outerR * Math.cos(angle);
    const y2 = cy + outerR * Math.sin(angle);
    rays.push(`<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />`);
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="currentColor" />${rays.join('')}`;
}

function moonShape(cx, cy, r, withStars) {
  const id = `moonMask${iconInstanceCounter++}`;
  const stars = withStars ? `
    <circle cx="${cx - r - 12}" cy="${cy - r + 2}" r="1.6" fill="currentColor" />
    <circle cx="${cx + r + 10}" cy="${cy + r - 4}" r="1.2" fill="currentColor" />
    <circle cx="${cx - r - 4}" cy="${cy + r + 6}" r="1" fill="currentColor" />
  ` : '';
  return `
    <mask id="${id}">
      <rect x="0" y="0" width="64" height="64" fill="white" />
      <circle cx="${cx + r * 0.55}" cy="${cy - r * 0.5}" r="${r * 0.85}" fill="black" />
    </mask>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="currentColor" mask="url(#${id})" />
    ${stars}`;
}

function rainLines(count, x0, y, spacing) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * spacing;
    lines.push(`<line x1="${x}" y1="${y}" x2="${x - 4}" y2="${y + 10}" stroke="currentColor" stroke-width="3" stroke-linecap="round" />`);
  }
  return lines.join('');
}

function snowFlakes(count, x0, y, spacing) {
  const marks = [];
  const r = 4;
  for (let i = 0; i < count; i++) {
    const x = x0 + i * spacing;
    marks.push(`
      <line x1="${x}" y1="${y - r}" x2="${x}" y2="${y + r}" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      <line x1="${(x - r * 0.87).toFixed(2)}" y1="${(y - r * 0.5).toFixed(2)}" x2="${(x + r * 0.87).toFixed(2)}" y2="${(y + r * 0.5).toFixed(2)}" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      <line x1="${(x - r * 0.87).toFixed(2)}" y1="${(y + r * 0.5).toFixed(2)}" x2="${(x + r * 0.87).toFixed(2)}" y2="${(y - r * 0.5).toFixed(2)}" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    `);
  }
  return marks.join('');
}

function boltShape() {
  return `<polygon points="34,30 24,47 31,47 26,60 44,40 34,40" fill="currentColor" />`;
}

function fogLines() {
  const widths = [34, 44, 28, 40];
  return widths.map((w, i) => {
    const y = 22 + i * 8;
    const x = 32 - w / 2;
    return `<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" />`;
  }).join('');
}

const ICON_BUILDERS = {
  'clear-day': () => sunShape(32, 32, 13),
  'clear-night': () => moonShape(30, 32, 13, true),
  'partly-cloudy-day': () => `${sunShape(24, 22, 9)}<g fill="currentColor">${cloudShape(0.82, 8, 12)}</g>`,
  'partly-cloudy-night': () => `${moonShape(22, 20, 8, false)}<g fill="currentColor">${cloudShape(0.82, 8, 12)}</g>`,
  cloudy: () => `<g fill="currentColor">${cloudShape(1, 0, 6)}</g>`,
  fog: () => `<g fill="currentColor">${cloudShape(0.85, 5, -2)}</g>${fogLines()}`,
  drizzle: () => `<g fill="currentColor">${cloudShape(1, 0, 2)}</g>${rainLines(3, 24, 42, 8)}`,
  rain: () => `<g fill="currentColor">${cloudShape(1, 0, 0)}</g>${rainLines(4, 18, 42, 8)}`,
  snow: () => `<g fill="currentColor">${cloudShape(1, 0, 0)}</g>${snowFlakes(3, 22, 48, 12)}`,
  thunderstorm: () => `<g fill="currentColor">${cloudShape(1, 0, -4)}</g>${boltShape()}`,
};

export function getWeatherIconSvg(iconKey, { size = 48, className = '' } = {}) {
  const build = ICON_BUILDERS[iconKey] || ICON_BUILDERS.cloudy;
  return `<svg class="weather-icon ${className}" width="${size}" height="${size}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${build()}</svg>`;
}

const UTILITY_ICONS = {
  humidity: '<path d="M12 2c3 4.5 7 9 7 13a7 7 0 1 1-14 0c0-4 4-8.5 7-13z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  wind: '<path d="M2 8h11a3 3 0 1 0-2.5-4.6M2 12h15a3 3 0 1 1-2.5 4.6M2 16h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  pressure: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  visibility: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  uv: '<circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="1" x2="12" y2="3.5"/><line x1="12" y1="20.5" x2="12" y2="23"/><line x1="1" y1="12" x2="3.5" y2="12"/><line x1="20.5" y1="12" x2="23" y2="12"/><line x1="4.2" y1="4.2" x2="6" y2="6"/><line x1="18" y1="18" x2="19.8" y2="19.8"/><line x1="4.2" y1="19.8" x2="6" y2="18"/><line x1="18" y1="6" x2="19.8" y2="4.2"/></g>',
  sunrise: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 2v6M5 9l2 2M19 9l-2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M2 21l3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  sunset: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 8V2M5 9l2 2M19 9l-2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M2 21l3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  aqi: '<path d="M3 12h4l2-7 4 14 2-7h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  location: '<path d="M12 22s7-7.58 7-12.5A7 7 0 0 0 5 9.5C5 14.42 12 22 12 22z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="9.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  star: '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7-5.4-4.7 7.1-.6z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
  starOutline: '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7-5.4-4.7 7.1-.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  search: '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><line x1="16.4" y1="16.4" x2="21" y2="21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M21 3v6h-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<line x1="5" y1="5" x2="19" y2="19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><line x1="19" y1="5" x2="5" y2="19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  sun: '<circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="1.5" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22.5"/><line x1="1.5" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22.5" y2="12"/><line x1="4.4" y1="4.4" x2="6.1" y2="6.1"/><line x1="17.9" y1="17.9" x2="19.6" y2="19.6"/><line x1="4.4" y1="19.6" x2="6.1" y2="17.9"/><line x1="17.9" y1="6.1" x2="19.6" y2="4.4"/></g>',
  moon: '<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z" fill="currentColor"/>',
  alert: '<path d="M12 3l10 18H2L12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><line x1="12" y1="10" x2="12" y2="14.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17.3" r="1" fill="currentColor"/>',
  gps: '<circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><g stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="12" y1="1" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="23"/><line x1="1" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="23" y2="12"/></g>',
};

export function getUtilityIconSvg(name, { size = 20, className = '' } = {}) {
  const inner = UTILITY_ICONS[name] || '';
  return `<svg class="utility-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}
