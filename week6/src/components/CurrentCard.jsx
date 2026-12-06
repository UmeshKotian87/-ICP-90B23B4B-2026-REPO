import { iconFor, themeFor } from '../utils/icons.js';
import { temp, tempUnit } from '../utils/units.js';
import { formatDateLong, formatTime } from '../utils/time.js';
import { placeLabel } from './SearchBar.jsx';

export default function CurrentCard({ data, units, onRefresh, refreshing }) {
  const { current: c, tz, daily } = data;
  const night = c.dt < c.sunrise || c.dt > c.sunset;
  const today = daily[0];
  return (
    <section className={`card hero theme-${themeFor(c.id, night)}`} aria-label="Current weather">
      <div className="hero-top">
        <div>
          <h1>{placeLabel(data.place)}</h1>
          <p className="muted">{formatDateLong(c.dt, tz)} · {formatTime(c.dt, tz)} local time</p>
        </div>
        <button className="btn ghost small" onClick={onRefresh} disabled={refreshing}>{refreshing ? 'Updating...' : 'Refresh'}</button>
      </div>

      <div className="hero-main">
        <span className="hero-icon" aria-hidden="true">{iconFor(c.id, night)}</span>
        <div>
          <p className="hero-temp">{temp(c.temp, units)}<span>{tempUnit(units)}</span></p>
          <p className="hero-desc">{c.description}</p>
        </div>
      </div>

      <p className="hero-sub">
        Feels like {temp(c.feels, units)}°
        {today && <> · High {temp(today.max, units)}° · Low {temp(today.min, units)}°</>}
      </p>
    </section>
  );
}
