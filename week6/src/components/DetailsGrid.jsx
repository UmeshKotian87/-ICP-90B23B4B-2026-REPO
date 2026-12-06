import { AQI_LABELS, compass, distance, speed, speedUnit } from '../utils/units.js';

function Tile({ label, value, note, children }) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <strong className="tile-value">{value}</strong>
      {note && <span className="muted tile-note">{note}</span>}
      {children}
    </div>
  );
}

export default function DetailsGrid({ data, units }) {
  const c = data.current;
  return (
    <section className="tiles" aria-label="Weather details">
      <Tile label="Humidity" value={`${c.humidity}%`}>
        <div className="meter" role="img" aria-label={`${c.humidity} percent`}><span style={{ width: `${c.humidity}%` }} /></div>
      </Tile>
      <Tile label="Wind" value={`${speed(c.windSpeed, units)} ${speedUnit(units)}`} note={`From ${compass(c.windDeg)}`}>
        <span className="wind-arrow" style={{ transform: `rotate(${c.windDeg + 180}deg)` }} aria-hidden="true">↑</span>
      </Tile>
      <Tile label="Pressure" value={`${c.pressure} hPa`} />
      <Tile label="Visibility" value={c.visibility == null ? 'n/a' : distance(c.visibility, units)} />
      <Tile label="Cloud cover" value={`${c.clouds}%`}>
        <div className="meter" role="img" aria-label={`${c.clouds} percent`}><span style={{ width: `${c.clouds}%` }} /></div>
      </Tile>
      <Tile label="Air quality" value={data.aqi ? AQI_LABELS[data.aqi] : 'n/a'} note={data.aqi ? `Index ${data.aqi} of 5` : ''}>
        {data.aqi && <div className="aqi" role="img" aria-label={`Air quality index ${data.aqi} of 5`}>
          {[1, 2, 3, 4, 5].map(n => <span key={n} className={n <= data.aqi ? `on a${data.aqi}` : ''} />)}
        </div>}
      </Tile>
    </section>
  );
}
