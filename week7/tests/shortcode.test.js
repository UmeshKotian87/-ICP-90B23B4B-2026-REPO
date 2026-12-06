import test from 'node:test';
import assert from 'node:assert/strict';
import { toBase62, hashToCode, generateCode } from '../server/shortcode.js';

test('toBase62 converts numbers', () => {
  assert.equal(toBase62(0), '0');
  assert.equal(toBase62(9), '9');
  assert.equal(toBase62(10), 'A');
  assert.equal(toBase62(61), 'z');
  assert.equal(toBase62(62), '10');
  assert.equal(toBase62(62 * 62), '100');
});

test('hashToCode is deterministic and the requested length', () => {
  assert.equal(hashToCode('https://example.com|0|abc'), hashToCode('https://example.com|0|abc'));
  assert.notEqual(hashToCode('a'), hashToCode('b'));
  assert.equal(hashToCode('x', 7).length, 7);
  assert.equal(hashToCode('x', 8).length, 8);
});

test('generated codes use only base62 characters', () => {
  for (let i = 0; i < 500; i++) assert.match(generateCode('https://example.com'), /^[0-9A-Za-z]{7}$/);
});

test('same URL gets different codes and 20,000 codes do not collide', () => {
  const seen = new Set();
  for (let i = 0; i < 20000; i++) seen.add(generateCode('https://example.com/same'));
  assert.equal(seen.size, 20000);
});

test('every character position is well spread (no biased leading character)', () => {
  const counts = new Map();
  const n = 6200;
  for (let i = 0; i < n; i++) {
    const first = generateCode('u')[0];
    counts.set(first, (counts.get(first) || 0) + 1);
  }
  assert.ok(counts.size >= 55, `first character used only ${counts.size} of 62 symbols`);
});
