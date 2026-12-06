import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUserAgent, referrerHost } from '../server/ua.js';

const CHROME_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const EDGE = `${CHROME_WIN} Edg/120.0.0.0`;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const FIREFOX_LINUX = 'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0';
const MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

test('parses common browsers, systems and devices', () => {
  assert.deepEqual(parseUserAgent(CHROME_WIN), { browser: 'Chrome', os: 'Windows', device: 'Desktop', isBot: false });
  assert.equal(parseUserAgent(EDGE).browser, 'Edge');
  assert.deepEqual(parseUserAgent(IPHONE), { browser: 'Safari', os: 'iOS', device: 'Mobile', isBot: false });
  assert.deepEqual(parseUserAgent(ANDROID), { browser: 'Chrome', os: 'Android', device: 'Mobile', isBot: false });
  assert.deepEqual(parseUserAgent(FIREFOX_LINUX), { browser: 'Firefox', os: 'Linux', device: 'Desktop', isBot: false });
  assert.deepEqual(parseUserAgent(MAC_SAFARI), { browser: 'Safari', os: 'macOS', device: 'Desktop', isBot: false });
});

test('detects bots and empty user agents', () => {
  assert.equal(parseUserAgent('Googlebot/2.1 (+http://www.google.com/bot.html)').isBot, true);
  assert.equal(parseUserAgent('WhatsApp/2.23 A').isBot, true);
  assert.equal(parseUserAgent('curl/8.4.0').isBot, true);
  assert.equal(parseUserAgent('').isBot, true);
  assert.equal(parseUserAgent(CHROME_WIN).isBot, false);
});

test('referrerHost keeps only the host', () => {
  assert.equal(referrerHost('https://www.news.example.com/a/b?x=1'), 'news.example.com');
  assert.equal(referrerHost(undefined), null);
  assert.equal(referrerHost('not a url'), null);
});
