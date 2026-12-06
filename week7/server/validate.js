export class ValidationError extends Error {}

const fail = message => { throw new ValidationError(message); };

export const RESERVED_ALIASES = new Set([
  'api', 'health', 'admin', 'static', 'assets', 'favicon', 'robots', 'index', 'app', 'style', 'stats', 'login', 'dashboard',
]);
export const CODE_PATTERN = /^[A-Za-z0-9_-]{3,30}$/;

const DAY = 86400000;
const DURATIONS = { '1h': 3600000, '1d': DAY, '7d': 7 * DAY, '30d': 30 * DAY };

// Cleans up the long URL, or throws a ValidationError with a message a visitor can understand
export function normalizeUrl(input, ownHost) {
  if (typeof input !== 'string' || !input.trim()) fail('Enter a URL to shorten.');
  let raw = input.trim();
  if (raw.length > 2048) fail('That URL is too long (2048 characters at most).');

  // "example.com/page" is friendly input: assume https. Other schemes (javascript:, mailto:) are refused.
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[a-z0-9.-]+:\d+/i.test(raw)) fail('Only http and https links can be shortened.');
    raw = `https://${raw}`;
  }

  let url;
  try { url = new URL(raw); } catch { fail('That does not look like a valid URL.'); }
  if (!['http:', 'https:'].includes(url.protocol)) fail('Only http and https links can be shortened.');
  if (url.username || url.password) fail('Links that contain a username or password are not allowed.');
  if (!url.hostname.includes('.') && !url.hostname.includes(':')) fail('That does not look like a valid URL.');
  if (ownHost && url.hostname.toLowerCase() === ownHost.toLowerCase()) fail('That link already points to this shortener.');
  return url.href;
}

export function validateAlias(alias) {
  if (typeof alias !== 'string') fail('Alias must be text.');
  const value = alias.trim();
  if (!CODE_PATTERN.test(value)) fail('Alias must be 3 to 30 characters: letters, numbers, - and _.');
  if (RESERVED_ALIASES.has(value.toLowerCase())) fail('That alias is reserved. Choose another.');
  return value;
}

// Returns an ISO date string, or null for "never expires".
// Accepts expiresIn ("never", "1h", "1d", "7d", "30d") or a specific expiresAt date.
export function parseExpiry({ expiresIn, expiresAt } = {}, now = Date.now()) {
  if (expiresIn !== undefined && expiresIn !== null && expiresIn !== '') {
    if (expiresIn === 'never') return null;
    if (!DURATIONS[expiresIn]) fail('Unknown expiry option.');
    return new Date(now + DURATIONS[expiresIn]).toISOString();
  }
  if (expiresAt) {
    const time = Date.parse(expiresAt);
    if (Number.isNaN(time)) fail('That expiry date is not valid.');
    if (time <= now) fail('The expiry date must be in the future.');
    if (time > now + 5 * 365 * DAY) fail('The expiry date can be at most 5 years ahead.');
    return new Date(time).toISOString();
  }
  return null;
}

export function parseMaxClicks(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 1000000) fail('The click limit must be a whole number from 1 to 1,000,000.');
  return n;
}
