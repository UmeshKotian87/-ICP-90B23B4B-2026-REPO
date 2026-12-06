import crypto from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export const sha256Hex = text => crypto.createHash('sha256').update(text).digest('hex');

// Number -> base62 text, for example 61 -> "z" and 62 -> "10"
export function toBase62(n) {
  let value = BigInt(n);
  let out = '';
  do {
    out = ALPHABET[Number(value % 62n)] + out;
    value /= 62n;
  } while (value > 0n);
  return out;
}

// The hashing algorithm behind the short codes:
//   1. SHA-256 the long URL together with a random salt and an attempt number
//   2. read the first 8 bytes of the digest as one big number
//   3. write that number in base62 (0-9, A-Z, a-z)
//   4. keep the LAST `length` characters. The leading character of a base62 number is biased
//      (a 64-bit number never reaches the top of the range), but the trailing ones are uniform.
// 62^7 is about 3.5 trillion codes, so accidental collisions are very rare. If one happens,
// the database's UNIQUE rule catches it and the caller retries with a new attempt number.
export function hashToCode(input, length = 7) {
  const digest = crypto.createHash('sha256').update(input).digest();
  return toBase62(digest.readBigUInt64BE(0)).padStart(length, '0').slice(-length);
}

export function generateCode(url, attempt = 0, length = 7) {
  const salt = crypto.randomBytes(8).toString('hex'); // so the same URL can get separate links and statistics
  return hashToCode(`${url}|${attempt}|${salt}`, length);
}
