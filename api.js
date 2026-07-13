const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const REVERSE_GEOCODE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

const CURRENT_VARS = [
  'temperature_2m', 'relative_humidity_2m', 'apparent_temperature', 'is_day',
  'precipitation', 'weather_code', 'cloud_cover', 'pressure_msl', 'surface_pressure',
  'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'visibility', 'uv_index',
].join(',');

const HOURLY_VARS = [
  'temperature_2m', 'precipitation_probability', 'weather_code', 'is_day', 'uv_index',
].join(',');

const DAILY_VARS = [
  'weather_code', 'temperature_2m_max', 'temperature_2m_min',
  'apparent_temperature_max', 'apparent_temperature_min', 'sunrise', 'sunset',
  'uv_index_max', 'precipitation_probability_max', 'wind_speed_10m_max', 'wind_gusts_10m_max',
].join(',');

const AQI_VARS = [
  'us_aqi', 'european_aqi', 'pm2_5', 'pm10', 'ozone', 'nitrogen_dioxide',
  'sulphur_dioxide', 'carbon_monoxide',
].join(',');

async function fetchJson(url, { timeoutMs = 12000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      let reason = `Request failed (${response.status})`;
      try {
        const body = await response.json();
        if (body && body.reason) reason = body.reason;
      } catch (_) { /* body wasn't JSON — keep the generic reason */ }
      throw new Error(reason);
    }
    return await response.json();
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('The request timed out. Check your connection and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchPlaces(query, { count = 8 } = {}) {
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(query)}&count=${count}&language=en&format=json`;
  const data = await fetchJson(url);
  return (data.results || []).map((result) => ({
    id: result.id,
    name: result.name,
    admin1: result.admin1 || '',
    country: result.country || '',
    countryCode: result.country_code || '',
    latitude: result.latitude,
    longitude: result.longitude,
    timezone: result.timezone,
  }));
}

export async function reverseGeocode(latitude, longitude) {
  const url = `${REVERSE_GEOCODE_URL}?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
  const data = await fetchJson(url);
  const name = data.city || data.locality || data.principalSubdivision || data.countryName || 'Current location';
  return {
    id: null,
    name,
    admin1: data.principalSubdivision || '',
    country: data.countryName || '',
    countryCode: data.countryCode || '',
    latitude,
    longitude,
  };
}

export async function getForecast(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: CURRENT_VARS,
    hourly: HOURLY_VARS,
    daily: DAILY_VARS,
    timezone: 'auto',
    forecast_days: '7',
  });
  return fetchJson(`${FORECAST_URL}?${params.toString()}`);
}

export async function getAirQuality(latitude, longitude) {
  try {
    const params = new URLSearchParams({ latitude, longitude, current: AQI_VARS, timezone: 'auto' });
    return await fetchJson(`${AIR_QUALITY_URL}?${params.toString()}`);
  } catch (err) {
    console.warn('Air quality lookup failed:', err.message);
    return null;
  }
}
