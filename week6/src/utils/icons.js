// Condition codes: https://openweathermap.org/weather-conditions
// Emoji are used instead of image files, so nothing extra has to be downloaded.
export function iconFor(id, night = false) {
  if (id >= 200 && id < 300) return '⛈️';
  if (id >= 300 && id < 400) return '🌦️';
  if (id >= 500 && id < 600) return '🌧️';
  if (id >= 600 && id < 700) return '❄️';
  if (id >= 700 && id < 800) return '🌫️';
  if (id === 800) return night ? '🌙' : '☀️';
  if (id === 801) return night ? '☁️' : '🌤️';
  if (id === 802) return '⛅';
  return '☁️';
}

// Used to tint the main card
export function themeFor(id, night = false) {
  if (id >= 200 && id < 300) return 'storm';
  if (id >= 300 && id < 600) return 'rain';
  if (id >= 600 && id < 700) return 'snow';
  if (id >= 700 && id < 800) return 'mist';
  if (id === 800) return night ? 'night' : 'clear';
  return night ? 'night' : 'clouds';
}
