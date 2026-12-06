import { localDateKey, localHour } from '../utils/time.js';

// The forecast comes in 3-hour steps. Group them by the city's local date to get one row per day.
export function groupDaily(list, tz) {
  const days = new Map();
  for (const e of list) {
    const key = localDateKey(e.dt, tz);
    const gap = Math.abs(localHour(e.dt, tz) - 13); // the entry closest to 1 PM represents the day
    const day = days.get(key) || { date: key, min: Infinity, max: -Infinity, pop: 0, gap: Infinity };
    day.min = Math.min(day.min, e.main.temp_min);
    day.max = Math.max(day.max, e.main.temp_max);
    day.pop = Math.max(day.pop, e.pop || 0);
    if (gap < day.gap) Object.assign(day, { gap, dt: e.dt, id: e.weather[0].id, description: e.weather[0].description });
    days.set(key, day);
  }
  return [...days.values()].slice(0, 5).map(({ gap, ...day }) => day);
}

// Turns the raw API answers into one tidy object that the screen uses
export function normalizeWeather({ current, forecast, air }, place) {
  const tz = current.timezone;
  return {
    place: { ...place, country: place.country || current.sys?.country || '' },
    tz,
    current: {
      dt: current.dt,
      temp: current.main.temp,
      feels: current.main.feels_like,
      humidity: current.main.humidity,
      pressure: current.main.pressure,
      windSpeed: current.wind?.speed ?? 0,
      windDeg: current.wind?.deg ?? 0,
      visibility: current.visibility ?? null,
      clouds: current.clouds?.all ?? 0,
      id: current.weather[0].id,
      description: current.weather[0].description,
      sunrise: current.sys.sunrise,
      sunset: current.sys.sunset,
    },
    hourly: forecast.list.slice(0, 8).map(e => ({ dt: e.dt, temp: e.main.temp, pop: e.pop || 0, id: e.weather[0].id })),
    daily: groupDaily(forecast.list, tz),
    aqi: air?.list?.[0]?.main?.aqi ?? null,
  };
}
