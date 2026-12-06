import { temp } from '../utils/units.js';
import { iconFor } from '../utils/icons.js';
import { dayLabel, localDateKey } from '../utils/time.js';

// One row per day with a bar showing that day's low-to-high range against the whole week
export default function DailyForecast({ daily, tz, now, units }) {
  const todayKey = localDateKey(now, tz);
  const lows = daily.map(d => temp(d.min, units));
  const highs = daily.map(d => temp(d.max, units));
  const lo = Math.min(...lows), hi = Math.max(...highs), span = hi - lo || 1;

  return (
    <ul className="daily">
      {daily.map((d, i) => (
        <li key={d.date}>
          <span className="day">{dayLabel(d.date, todayKey)}</span>
          <span className="day-icon" aria-hidden="true" title={d.description}>{iconFor(d.id, false)}</span>
          <span className="rain">{d.pop >= 0.1 ? `${Math.round(d.pop * 100)}%` : ''}</span>
          <span className="lo">{lows[i]}°</span>
          <span className="range" role="img" aria-label={`Low ${lows[i]}, high ${highs[i]}`}>
            <span style={{ left: `${((lows[i] - lo) / span) * 100}%`, width: `${Math.max(8, ((highs[i] - lows[i]) / span) * 100)}%` }} />
          </span>
          <span className="hi">{highs[i]}°</span>
        </li>
      ))}
    </ul>
  );
}
