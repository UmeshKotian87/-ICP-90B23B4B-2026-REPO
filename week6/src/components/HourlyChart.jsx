import { temp, tempUnit } from '../utils/units.js';
import { formatHour } from '../utils/time.js';
import { iconFor } from '../utils/icons.js';

// A hand-built SVG chart: temperature curve on top, chance of rain as bars below.
export default function HourlyChart({ hourly, tz, units }) {
  const W = 640, pad = 40, yTop = 52, yBot = 128, labelY = 180, base = 252, maxBar = 40;
  const temps = hourly.map(h => temp(h.temp, units));
  const min = Math.min(...temps), max = Math.max(...temps), range = max - min || 1;
  const x = i => pad + (i * (W - 2 * pad)) / (hourly.length - 1);
  const y = t => yBot - ((t - min) / range) * (yBot - yTop);

  // Smooth curve: each segment leaves and arrives horizontally, so it never overshoots
  let line = `M${x(0)},${y(temps[0])}`;
  for (let i = 1; i < temps.length; i++) {
    const mid = (x(i - 1) + x(i)) / 2;
    line += ` C${mid},${y(temps[i - 1])} ${mid},${y(temps[i])} ${x(i)},${y(temps[i])}`;
  }
  const area = `${line} L${x(temps.length - 1)},${yBot + 14} L${x(0)},${yBot + 14} Z`;
  const summary = hourly.map((h, i) => `${formatHour(h.dt, tz)} ${temps[i]}${tempUnit(units)}, ${Math.round(h.pop * 100)}% rain`).join('; ');

  return (
    <div className="chart-scroll">
      <svg viewBox={`0 0 ${W} 264`} className="chart" role="img" aria-label={`Next 24 hours: ${summary}`}>
        <defs>
          <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity=".35" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={area} fill="url(#tempFill)" className="chart-area" />
        <path d={line} className="chart-line" pathLength="1" />

        {hourly.map((h, i) => (
          <g key={h.dt}>
            <circle cx={x(i)} cy={y(temps[i])} r="4.5" className="chart-dot" />
            <text x={x(i)} y={y(temps[i]) - 12} textAnchor="middle" className="chart-temp">{temps[i]}°</text>
            <text x={x(i)} y={labelY - 14} textAnchor="middle" className="chart-icon">{iconFor(h.id, false)}</text>
            <text x={x(i)} y={labelY + 6} textAnchor="middle" className="chart-text">{formatHour(h.dt, tz)}</text>
            <rect x={x(i) - 13} y={base - Math.max(2, h.pop * maxBar)} width="26" height={Math.max(2, h.pop * maxBar)} rx="3" className="chart-bar" style={{ animationDelay: `${i * 60}ms` }} />
            <text x={x(i)} y={base - Math.max(2, h.pop * maxBar) - 5} textAnchor="middle" className="chart-text small">{Math.round(h.pop * 100)}%</text>
          </g>
        ))}
        <text x={pad - 30} y={base - maxBar - 22} className="chart-text small">Chance of rain</text>
      </svg>
    </div>
  );
}
