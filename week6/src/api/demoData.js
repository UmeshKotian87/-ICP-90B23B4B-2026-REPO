import { normalizeWeather } from './normalize.js';

// Sample cities and weather for demo mode. Used by the hosted demo; the real app calls the API.
export const DEMO_CITIES = [
  { name: 'Mangalore', country: 'IN', lat: 12.9141, lon: 74.856, tz: 19800, base: 29, amp: 4, wet: 0.5, rise: 6.2, set: 18.5 },
  { name: 'Mumbai', country: 'IN', lat: 19.076, lon: 72.8777, tz: 19800, base: 30, amp: 4, wet: 0.35, rise: 6.4, set: 18.7 },
  { name: 'London', country: 'GB', lat: 51.5072, lon: -0.1276, tz: 0, base: 9, amp: 4, wet: 0.45, rise: 7.5, set: 16.1 },
  { name: 'New York', country: 'US', lat: 40.7128, lon: -74.006, tz: -18000, base: 7, amp: 5, wet: 0.3, rise: 7.0, set: 16.6 },
  { name: 'Tokyo', country: 'JP', lat: 35.6762, lon: 139.6503, tz: 32400, base: 12, amp: 5, wet: 0.2, rise: 6.7, set: 16.6 },
  { name: 'Sydney', country: 'AU', lat: -33.8688, lon: 151.2093, tz: 39600, base: 24, amp: 5, wet: 0.3, rise: 5.9, set: 19.8 },
];

const CONDITIONS = [
  { id: 800, text: 'clear sky', pop: 0.02 }, { id: 801, text: 'few clouds', pop: 0.05 },
  { id: 802, text: 'scattered clouds', pop: 0.1 }, { id: 803, text: 'broken clouds', pop: 0.25 },
  { id: 500, text: 'light rain', pop: 0.6 }, { id: 501, text: 'moderate rain', pop: 0.8 },
  { id: 200, text: 'thunderstorm with light rain', pop: 0.7 },
];

const hash = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
const km = (a, b) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

export const nearestCity = (lat, lon) => DEMO_CITIES.reduce((best, c) => (km({ lat, lon }, c) < km({ lat, lon }, best) ? c : best));

export function demoSearch(q) {
  const term = q.trim().toLowerCase();
  return DEMO_CITIES.filter(c => c.name.toLowerCase().includes(term)).map(({ name, country, lat, lon }) => ({ name, country, state: '', lat, lon }));
}

export function demoWeather(place, nowMs = Date.now()) {
  const idx = Math.max(0, DEMO_CITIES.findIndex(c => c.name === place.name));
  const city = DEMO_CITIES[idx] || nearestCity(place.lat, place.lon);
  const seed = idx + 1;
  const now = Math.floor(nowMs / 1000);
  const dayIndex = t => Math.floor((t + city.tz) / 86400);
  const conditionFor = t => {
    const r = hash(dayIndex(t) * 7 + seed);
    const wetBias = r < city.wet ? 4 + Math.floor(hash(seed + dayIndex(t)) * 3) : Math.floor(hash(dayIndex(t) + seed * 3) * 4);
    return CONDITIONS[Math.min(wetBias, CONDITIONS.length - 1)];
  };
  const tempAt = t => {
    const hour = (((t + city.tz) % 86400) + 86400) % 86400 / 3600;
    const drift = Math.sin(dayIndex(t) * 1.7 + seed) * 2.5;
    return city.base + drift + city.amp * Math.sin(((hour - 9) / 24) * 2 * Math.PI) + (conditionFor(t).pop > 0.5 ? -2 : 0);
  };

  // 40 steps of 3 hours, like the real forecast
  const start = Math.ceil(now / 10800) * 10800;
  const list = Array.from({ length: 40 }, (_, i) => {
    const t = start + i * 10800, c = conditionFor(t), temp = tempAt(t);
    return { dt: t, main: { temp, temp_min: temp - 0.8, temp_max: temp + 0.8 }, weather: [{ id: c.id, description: c.text }], pop: Math.min(1, c.pop + hash(t / 3600) * 0.1) };
  });

  const c = conditionFor(now), temp = tempAt(now);
  const midnight = dayIndex(now) * 86400 - city.tz; // unix time of the city's local midnight
  const current = {
    dt: now, timezone: city.tz,
    main: { temp, feels_like: temp + 1.5 + city.wet * 2, humidity: Math.round(45 + city.wet * 45 + hash(seed + dayIndex(now)) * 10), pressure: Math.round(1008 + hash(seed * 5) * 10) },
    wind: { speed: 2 + hash(seed + dayIndex(now) * 2) * 6, deg: Math.round(hash(seed * 9) * 359) },
    visibility: c.pop > 0.5 ? 6000 : 10000, clouds: { all: c.id === 800 ? 5 : c.id === 801 ? 20 : c.id === 802 ? 45 : c.id === 803 ? 75 : 90 },
    weather: [{ id: c.id, description: c.text }],
    sys: { country: city.country, sunrise: Math.round(midnight + city.rise * 3600), sunset: Math.round(midnight + city.set * 3600) },
  };
  const air = { list: [{ main: { aqi: 1 + Math.floor(hash(seed + dayIndex(now)) * 3) } }] };
  return normalizeWeather({ current, forecast: { list }, air }, { name: city.name, country: city.country, state: '', lat: city.lat, lon: city.lon });
}
