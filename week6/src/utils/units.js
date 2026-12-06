// The API is always asked for metric data. These helpers convert for display,
// so switching between °C and °F needs no new request.
export const temp = (c, units) => Math.round(units === 'imperial' ? (c * 9) / 5 + 32 : c);
export const tempUnit = units => (units === 'imperial' ? '°F' : '°C');
export const speed = (ms, units) => Math.round(units === 'imperial' ? ms * 2.23694 : ms * 3.6);
export const speedUnit = units => (units === 'imperial' ? 'mph' : 'km/h');
export const distance = (m, units) =>
  units === 'imperial' ? `${(m / 1609.34).toFixed(1)} mi` : `${(m / 1000).toFixed(1)} km`;
export const compass = deg => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
export const AQI_LABELS = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very poor'];
