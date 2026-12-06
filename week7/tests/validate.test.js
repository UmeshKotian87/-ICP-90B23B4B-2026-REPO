import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUrl, validateAlias, parseExpiry, parseMaxClicks, ValidationError } from '../server/validate.js';

const bad = (fn, pattern) => assert.throws(fn, err => err instanceof ValidationError && pattern.test(err.message));

test('normalizeUrl accepts and cleans good URLs', () => {
  assert.equal(normalizeUrl('https://example.com/a?b=1'), 'https://example.com/a?b=1');
  assert.equal(normalizeUrl('  example.com/page  '), 'https://example.com/page');
  assert.equal(normalizeUrl('http://example.com'), 'http://example.com/');
  assert.equal(normalizeUrl('example.com:8080/x'), 'https://example.com:8080/x');
});

test('normalizeUrl rejects unsafe or invalid input', () => {
  bad(() => normalizeUrl(''), /Enter a URL/);
  bad(() => normalizeUrl(42), /Enter a URL/);
  bad(() => normalizeUrl('javascript:alert(1)'), /http and https/);
  bad(() => normalizeUrl('mailto:me@example.com'), /http and https/);
  bad(() => normalizeUrl('ftp://example.com/file'), /http and https/);
  bad(() => normalizeUrl('https://user:pass@example.com'), /username/);
  bad(() => normalizeUrl('https://localhost/x'), /valid URL/);
  bad(() => normalizeUrl('not a url'), /valid URL/);
  bad(() => normalizeUrl(`https://example.com/${'a'.repeat(2100)}`), /too long/);
});

test('normalizeUrl refuses links that point back at the shortener', () => {
  bad(() => normalizeUrl('https://short.test/abc', 'short.test'), /already points/);
  assert.equal(normalizeUrl('https://other.test/abc', 'short.test'), 'https://other.test/abc');
});

test('validateAlias', () => {
  assert.equal(validateAlias('my-link_1'), 'my-link_1');
  assert.equal(validateAlias('  Brand  '), 'Brand');
  bad(() => validateAlias('ab'), /3 to 30/);
  bad(() => validateAlias('has space'), /3 to 30/);
  bad(() => validateAlias('a'.repeat(31)), /3 to 30/);
  bad(() => validateAlias('API'), /reserved/);
  bad(() => validateAlias(null), /text/);
});

test('parseExpiry', () => {
  const now = Date.UTC(2026, 0, 1);
  assert.equal(parseExpiry({}, now), null);
  assert.equal(parseExpiry({ expiresIn: 'never' }, now), null);
  assert.equal(parseExpiry({ expiresIn: '1h' }, now), '2026-01-01T01:00:00.000Z');
  assert.equal(parseExpiry({ expiresIn: '7d' }, now), '2026-01-08T00:00:00.000Z');
  assert.equal(parseExpiry({ expiresAt: '2026-06-01T00:00:00Z' }, now), '2026-06-01T00:00:00.000Z');
  bad(() => parseExpiry({ expiresIn: '2d' }, now), /Unknown/);
  bad(() => parseExpiry({ expiresAt: '2025-01-01T00:00:00Z' }, now), /future/);
  bad(() => parseExpiry({ expiresAt: 'nonsense' }, now), /not valid/);
  bad(() => parseExpiry({ expiresAt: '2040-01-01T00:00:00Z' }, now), /5 years/);
});

test('parseMaxClicks', () => {
  assert.equal(parseMaxClicks(undefined), null);
  assert.equal(parseMaxClicks(''), null);
  assert.equal(parseMaxClicks('5'), 5);
  bad(() => parseMaxClicks(0), /whole number/);
  bad(() => parseMaxClicks(1.5), /whole number/);
  bad(() => parseMaxClicks(2000000), /whole number/);
});
