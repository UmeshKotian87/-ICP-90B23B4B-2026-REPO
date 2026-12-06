import { normalizeWeather } from './normalize.js';
import { demoSearch, demoWeather, nearestCity } from './demoData.js';

const env = import.meta.env || {};
const KEY = env.VITE_OWM_API_KEY;
export const DEMO = env.VITE_DEMO === '1';
export const hasKey = Boolean(KEY && KEY !== 'your_key_here');
const BASE = 'https://api.openweathermap.org';

// Turns an error from the API layer into a message a visitor can act on
export const ERROR_MESSAGES = {
  key: 'The API key is invalid or not active yet. New keys can take up to a couple of hours to start working.',
  notfound: 'That place could not be found. Check the spelling and try again.',
  limit: 'Too many requests right now. Wait a minute and try again.',
  network: 'Cannot reach the weather service. Check your internet connection.',
  server: 'The weather service had a problem. Try again in a moment.',
};
export const friendlyError = err => ERROR_MESSAGES[err?.code] || ERROR_MESSAGES.server;

async function get(path, params) {
  let res;
  try {
    res = await fetch(`${BASE}${path}?${new URLSearchParams({ ...params, appid: KEY })}`);
  } catch {
    throw Object.assign(new Error('network'), { code: 'network' });
  }
  if (!res.ok) {
    const code = res.status === 401 ? 'key' : res.status === 404 ? 'notfound' : res.status === 429 ? 'limit' : 'server';
    throw Object.assign(new Error(code), { code });
  }
  return res.json();
}

const toPlace = p => ({ name: p.name, country: p.country || '', state: p.state || '', lat: p.lat, lon: p.lon });

// City name -> up to 5 matching places (Geocoding API)
export async function searchPlaces(q) {
  if (DEMO) return demoSearch(q);
  const rows = await get('/geo/1.0/direct', { q, limit: 5 });
  return rows.map(toPlace);
}

// Coordinates -> place name (used by "Use my location")
export async function reversePlace(lat, lon) {
  if (DEMO) { const c = nearestCity(lat, lon); return { name: c.name, country: c.country, state: '', lat: c.lat, lon: c.lon }; }
  const rows = await get('/geo/1.0/reverse', { lat, lon, limit: 1 });
  return rows[0] ? toPlace(rows[0]) : { name: 'My location', country: '', state: '', lat, lon };
}

// Current weather + 5-day forecast + air quality, combined into one object
export async function getWeather(place) {
  if (DEMO) return demoWeather(place);
  const q = { lat: place.lat, lon: place.lon };
  const [current, forecast, air] = await Promise.all([
    get('/data/2.5/weather', { ...q, units: 'metric' }),
    get('/data/2.5/forecast', { ...q, units: 'metric' }),
    get('/data/2.5/air_pollution', q).catch(() => null), // air quality is a bonus: ignore a failure
  ]);
  return normalizeWeather({ current, forecast, air }, place);
}
