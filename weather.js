import { getWeatherInfo, parseApiTime } from './utils.js';

export function normalizeForecast(raw) {
  const current = raw.current;
  const today = {
    tempMax: raw.daily.temperature_2m_max[0],
    tempMin: raw.daily.temperature_2m_min[0],
    sunrise: raw.daily.sunrise[0],
    sunset: raw.daily.sunset[0],
    uvIndexMax: raw.daily.uv_index_max[0],
  };

  const weatherInfo = getWeatherInfo(current.weather_code, current.is_day);

  const currentView = {
    time: current.time,
    temperature: current.temperature_2m,
    apparentTemperature: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    isDay: !!current.is_day,
    weatherCode: current.weather_code,
    description: weatherInfo.description,
    iconKey: weatherInfo.iconKey,
    family: weatherInfo.family,
    cloudCover: current.cloud_cover,
    pressure: current.pressure_msl ?? current.surface_pressure,
    windSpeed: current.wind_speed_10m,
    windDirection: current.wind_direction_10m,
    windGusts: current.wind_gusts_10m,
    visibility: current.visibility,
    uvIndex: current.uv_index,
    tempMax: today.tempMax,
    tempMin: today.tempMin,
    sunrise: today.sunrise,
    sunset: today.sunset,
  };

  const hourlyTimes = raw.hourly.time;
  const nowIndex = Math.max(0, hourlyTimes.findIndex((t) => parseApiTime(t) >= parseApiTime(current.time)));
  const hourly = hourlyTimes.slice(nowIndex, nowIndex + 24).map((time, i) => {
    const idx = nowIndex + i;
    const info = getWeatherInfo(raw.hourly.weather_code[idx], raw.hourly.is_day[idx]);
    return {
      time,
      temperature: raw.hourly.temperature_2m[idx],
      precipitationProbability: raw.hourly.precipitation_probability[idx],
      iconKey: info.iconKey,
      description: info.description,
      uvIndex: raw.hourly.uv_index[idx],
    };
  });

  const daily = raw.daily.time.map((time, i) => {
    const info = getWeatherInfo(raw.daily.weather_code[i], 1);
    return {
      date: time,
      tempMax: raw.daily.temperature_2m_max[i],
      tempMin: raw.daily.temperature_2m_min[i],
      apparentMax: raw.daily.apparent_temperature_max[i],
      apparentMin: raw.daily.apparent_temperature_min[i],
      sunrise: raw.daily.sunrise[i],
      sunset: raw.daily.sunset[i],
      uvIndexMax: raw.daily.uv_index_max[i],
      precipitationProbabilityMax: raw.daily.precipitation_probability_max[i],
      windSpeedMax: raw.daily.wind_speed_10m_max[i],
      windGustsMax: raw.daily.wind_gusts_10m_max[i],
      iconKey: info.iconKey,
      description: info.description,
      family: info.family,
    };
  });

  return { current: currentView, hourly, daily, timezone: raw.timezone, generatedAt: new Date().toISOString() };
}

export function normalizeAirQuality(raw) {
  if (!raw || !raw.current) return null;
  const c = raw.current;
  return {
    usAqi: c.us_aqi,
    europeanAqi: c.european_aqi,
    pm2_5: c.pm2_5,
    pm10: c.pm10,
    ozone: c.ozone,
    nitrogenDioxide: c.nitrogen_dioxide,
    sulphurDioxide: c.sulphur_dioxide,
    carbonMonoxide: c.carbon_monoxide,
  };
}

export function computeAdvisories(normalized) {
  const advisories = [];
  const { current, daily } = normalized;
  const today = daily[0];

  if (current.apparentTemperature >= 38 || (today && today.tempMax >= 40)) {
    advisories.push({
      id: 'heat',
      severity: 'warning',
      title: 'Extreme heat',
      message: `Feels like ${Math.round(current.apparentTemperature)}\u00b0C today. Stay hydrated and limit time outdoors during peak hours.`,
    });
  }

  if (today && today.tempMin <= 0) {
    advisories.push({
      id: 'freeze',
      severity: 'watch',
      title: 'Freezing temperatures',
      message: `The low tonight is expected to reach ${Math.round(today.tempMin)}\u00b0C. Watch for ice on roads and walkways.`,
    });
  }

  const maxGust = Math.max(current.windGusts || 0, today ? today.windGustsMax || 0 : 0);
  if (maxGust >= 60) {
    advisories.push({
      id: 'wind',
      severity: maxGust >= 90 ? 'warning' : 'watch',
      title: 'Strong wind gusts',
      message: `Gusts up to ${Math.round(maxGust)} km/h are expected. Secure loose outdoor items.`,
    });
  }

  const uvPeak = Math.max(current.uvIndex || 0, today ? today.uvIndexMax || 0 : 0);
  if (uvPeak >= 8) {
    advisories.push({
      id: 'uv',
      severity: uvPeak >= 11 ? 'warning' : 'watch',
      title: 'Very high UV index',
      message: `UV index reaches ${Math.round(uvPeak)} today. Sunscreen and shade are strongly recommended.`,
    });
  }

  if (today && today.family === 'storm') {
    advisories.push({
      id: 'storm',
      severity: 'warning',
      title: 'Thunderstorms expected',
      message: 'Thunderstorms are in today\u2019s forecast. Postpone outdoor plans if lightning is nearby.',
    });
  }

  if (today && today.family === 'snow') {
    advisories.push({
      id: 'snow',
      severity: 'watch',
      title: 'Snow expected',
      message: 'Snowfall is expected today. Allow extra time for travel.',
    });
  }

  if (current.family === 'fog' && current.visibility < 1000) {
    advisories.push({
      id: 'fog',
      severity: 'watch',
      title: 'Low visibility',
      message: `Visibility is down to about ${Math.round(current.visibility)} m. Drive with caution.`,
    });
  }

  if (!current.family || (today && today.precipitationProbabilityMax >= 70 && today.family !== 'rain')) {
    advisories.push({
      id: 'rain-likely',
      severity: 'watch',
      title: 'Rain likely',
      message: `There's a ${Math.round(today.precipitationProbabilityMax)}% chance of precipitation today. Keep a rain jacket handy.`,
    });
  }

  return advisories;
}
