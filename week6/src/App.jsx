import { useEffect, useState } from 'react';
import { DEMO, hasKey, reversePlace } from './api/weather.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { useWeather } from './hooks/useWeather.js';
import { temp, tempUnit } from './utils/units.js';
import SearchBar, { placeLabel } from './components/SearchBar.jsx';
import CurrentCard from './components/CurrentCard.jsx';
import DetailsGrid from './components/DetailsGrid.jsx';
import HourlyChart from './components/HourlyChart.jsx';
import DailyForecast from './components/DailyForecast.jsx';
import SunArc from './components/SunArc.jsx';
import SetupGuide from './components/SetupGuide.jsx';

const DEFAULT_PLACE = { name: 'Mangalore', country: 'IN', state: '', lat: 12.9141, lon: 74.856 };
const sameSpot = (a, b) => Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;

const GEO_ERRORS = {
  1: 'Location permission was denied. Allow it in your browser settings, or search for a city instead.',
  2: 'Your location could not be determined. Try searching for a city instead.',
  3: 'Finding your location took too long. Try again or search for a city.',
};

export default function App() {
  const needsKey = !DEMO && !hasKey;
  const [place, setPlace] = useLocalStorage('weather.place', DEFAULT_PLACE);
  const [units, setUnits] = useLocalStorage('weather.units', 'metric');
  const [recent, setRecent] = useLocalStorage('weather.recent', []);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState('');
  const { status, data, error, reload } = useWeather(place, !needsKey);

  function select(p) {
    setNotice('');
    setPlace(p);
    setRecent(list => [p, ...list.filter(x => !sameSpot(x, p))].slice(0, 5));
  }

  // Browser Geolocation API: asks permission, then returns coordinates
  function locate() {
    if (!navigator.geolocation) return setNotice('Your browser does not support location. Search for a city instead.');
    setLocating(true);
    setNotice('');
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude, longitude } = pos.coords;
        try { select(await reversePlace(latitude, longitude)); }
        catch { select({ name: 'My location', country: '', state: '', lat: latitude, lon: longitude }); }
        setLocating(false);
      },
      err => { setNotice(GEO_ERRORS[err.code] || GEO_ERRORS[2]); setLocating(false); },
      { timeout: 10000, maximumAge: 600000 }
    );
  }

  // Show the temperature in the browser tab title
  useEffect(() => {
    document.title = data ? `${temp(data.current.temp, units)}${tempUnit(units)} ${placeLabel(data.place)} | Weather` : 'Weather Dashboard';
  }, [data, units]);

  if (needsKey) return <SetupGuide />;

  return (
    <div className="app">
      <header className="top">
        <span className="brand">Weather<b>Now</b></span>
        <div className="units" role="group" aria-label="Units">
          <button className={units === 'metric' ? 'active' : ''} onClick={() => setUnits('metric')} aria-pressed={units === 'metric'}>°C</button>
          <button className={units === 'imperial' ? 'active' : ''} onClick={() => setUnits('imperial')} aria-pressed={units === 'imperial'}>°F</button>
        </div>
      </header>

      <SearchBar onSelect={select} onLocate={locate} locating={locating} />
      {recent.length > 0 && (
        <div className="recent" aria-label="Recent searches">
          {recent.map(p => <button key={`${p.lat},${p.lon}`} onClick={() => select(p)}>{placeLabel(p)}</button>)}
        </div>
      )}

      {DEMO && <p className="notice">Demo mode: sample weather data. The source code loads live data from OpenWeatherMap with your own API key.</p>}
      {notice && <p className="notice warn" role="alert">{notice} <button className="link" onClick={() => setNotice('')}>Dismiss</button></p>}

      {status === 'loading' && !data && <p className="empty" role="status">Loading weather...</p>}
      {status === 'error' && (
        <div className="card error-card" role="alert">
          <p>{error}</p>
          <button className="btn" onClick={reload}>Try again</button>
        </div>
      )}

      {data && (
        <main className={`dash ${status === 'loading' ? 'stale' : ''}`} key={`${data.place.lat},${data.place.lon}`}>
          <CurrentCard data={data} units={units} onRefresh={reload} refreshing={status === 'loading'} />
          <DetailsGrid data={data} units={units} />
          <section className="card wide">
            <h2>Next 24 hours</h2>
            <HourlyChart hourly={data.hourly} tz={data.tz} units={units} />
          </section>
          <section className="card">
            <h2>5-day forecast</h2>
            <DailyForecast daily={data.daily} tz={data.tz} now={data.current.dt} units={units} />
          </section>
          <section className="card">
            <h2>Sun</h2>
            <SunArc current={data.current} tz={data.tz} />
          </section>
        </main>
      )}
    </div>
  );
}
