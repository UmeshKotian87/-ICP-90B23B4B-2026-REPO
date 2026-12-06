// OpenWeatherMap sends times as UTC seconds plus the city's offset (timezone, in seconds).
// Adding the offset and reading the UTC fields gives the city's own local time.
const pad = n => String(n).padStart(2, '0');
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const localDate = (unix, tz) => new Date((unix + tz) * 1000);
export const localDateKey = (unix, tz) => localDate(unix, tz).toISOString().slice(0, 10);
export const localHour = (unix, tz) => localDate(unix, tz).getUTCHours();

export function formatTime(unix, tz) {
  const d = localDate(unix, tz);
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${pad(d.getUTCMinutes())} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function formatHour(unix, tz) {
  const h = localHour(unix, tz);
  return `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function formatDateLong(unix, tz) {
  const d = localDate(unix, tz);
  return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

// 'YYYY-MM-DD' -> "Today" or "Wed"
export function dayLabel(dateKey, todayKey) {
  if (dateKey === todayKey) return 'Today';
  return WEEKDAYS[new Date(`${dateKey}T00:00:00Z`).getUTCDay()];
}
