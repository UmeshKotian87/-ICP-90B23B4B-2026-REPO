import { formatTime } from '../utils/time.js';

// Half-circle showing where the sun is between sunrise and sunset
export default function SunArc({ current, tz }) {
  const { sunrise, sunset, dt } = current;
  const progress = Math.min(1, Math.max(0, (dt - sunrise) / (sunset - sunrise)));
  const isDay = dt >= sunrise && dt <= sunset;
  const angle = Math.PI * (1 - progress);
  const cx = 130, cy = 104, r = 100;
  const sx = cx + r * Math.cos(angle), sy = cy - r * Math.sin(angle);
  const hours = Math.floor((sunset - sunrise) / 3600), mins = Math.round(((sunset - sunrise) % 3600) / 60);

  return (
    <div className="sun">
      <svg viewBox="0 0 260 130" role="img" aria-label={`Sunrise ${formatTime(sunrise, tz)}, sunset ${formatTime(sunset, tz)}`}>
        <path d={`M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}`} className="sun-track" />
        {isDay && <path d={`M${cx - r},${cy} A${r},${r} 0 0 1 ${sx},${sy}`} className="sun-done" />}
        <line x1="12" y1={cy} x2="248" y2={cy} className="sun-horizon" />
        <circle cx={isDay ? sx : progress >= 1 ? cx + r : cx - r} cy={isDay ? sy : cy} r="8" className={isDay ? 'sun-dot' : 'sun-dot night'} />
      </svg>
      <div className="sun-times">
        <span><small>Sunrise</small>{formatTime(sunrise, tz)}</span>
        <span className="muted">{hours}h {mins}m of daylight</span>
        <span><small>Sunset</small>{formatTime(sunset, tz)}</span>
      </div>
    </div>
  );
}
