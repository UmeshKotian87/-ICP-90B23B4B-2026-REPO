import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';
import { createStore, openDb } from '../server/store.js';

const CONFIG = { root: fileURLToPath(new URL('..', import.meta.url)), baseUrl: 'http://short.test', secret: 's', trustProxy: false, rateLimitPerMinute: 1000 };
const OWNER_A = 'a'.repeat(32);
const OWNER_B = 'b'.repeat(32);
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

let db, server, base;

before(async () => {
  db = openDb(':memory:');
  server = http.createServer(createApp({ store: createStore(db), config: CONFIG }));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function api(method, path, { owner = OWNER_A, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(owner ? { 'X-Owner-Key': owner } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const create = (body, owner) => api('POST', '/api/links', { body, owner });
const visit = (code, headers = { 'User-Agent': BROWSER }, method = 'GET') =>
  fetch(`${base}/${code}`, { method, redirect: 'manual', headers });

test('creates a link with a generated code', async () => {
  const { status, data } = await create({ url: 'https://example.com/long/path?x=1' });
  assert.equal(status, 201);
  assert.match(data.code, /^[0-9A-Za-z]{7}$/);
  assert.equal(data.shortUrl, `http://short.test/${data.code}`);
  assert.equal(data.originalUrl, 'https://example.com/long/path?x=1');
  assert.equal(data.status, 'active');
  assert.equal(data.clickCount, 0);
  assert.equal(data.isCustom, false);
});

test('adds https when the scheme is missing', async () => {
  const { data } = await create({ url: 'example.org/page' });
  assert.equal(data.originalUrl, 'https://example.org/page');
});

test('custom alias works, and a duplicate is refused', async () => {
  const first = await create({ url: 'https://example.com/a', alias: 'my-brand' });
  assert.equal(first.status, 201);
  assert.equal(first.data.code, 'my-brand');
  assert.equal(first.data.isCustom, true);
  const second = await create({ url: 'https://example.com/b', alias: 'my-brand' });
  assert.equal(second.status, 409);
  assert.match(second.data.error, /taken/);
});

test('rejects bad input', async () => {
  assert.equal((await create({ url: '' })).status, 400);
  assert.equal((await create({ url: 'javascript:alert(1)' })).status, 400);
  assert.equal((await create({ url: 'https://example.com', alias: 'ab' })).status, 400);
  assert.equal((await create({ url: 'https://example.com', alias: 'api' })).status, 400);
  assert.equal((await create({ url: 'https://short.test/abc' })).status, 400);
  assert.equal((await create({ url: 'https://example.com', expiresIn: 'soon' })).status, 400);
  assert.equal((await create({ url: 'https://example.com', maxClicks: 0 })).status, 400);
});

test('needs an owner key', async () => {
  assert.equal((await create({ url: 'https://example.com' }, null)).status, 401);
  assert.equal((await create({ url: 'https://example.com' }, 'short')).status, 401);
  assert.equal((await api('GET', '/api/links', { owner: null })).status, 401);
});

test('alias availability check', async () => {
  await create({ url: 'https://example.com', alias: 'taken-one' });
  assert.deepEqual((await api('GET', '/api/check/taken-one')).data.available, false);
  assert.deepEqual((await api('GET', '/api/check/free-one')).data, { available: true });
  const reserved = (await api('GET', '/api/check/admin')).data;
  assert.equal(reserved.available, false);
  assert.match(reserved.reason, /reserved/);
});

test('redirects with 302 and counts the click', async () => {
  const { data } = await create({ url: 'https://example.com/target' });
  const res = await visit(data.code, { 'User-Agent': BROWSER, Referer: 'https://news.example.org/story' });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://example.com/target');
  assert.match(res.headers.get('cache-control'), /no-store/);
  const link = (await api('GET', `/api/links/${data.code}`)).data;
  assert.equal(link.clickCount, 1);
  const stats = (await api('GET', `/api/links/${data.code}/stats`)).data;
  assert.equal(stats.totals.clicks, 1);
  assert.equal(stats.totals.uniqueVisitors, 1);
  assert.deepEqual(stats.referrers, [{ name: 'news.example.org', clicks: 1 }]);
  assert.deepEqual(stats.browsers, [{ name: 'Chrome', clicks: 1 }]);
  assert.deepEqual(stats.os, [{ name: 'Windows', clicks: 1 }]);
  assert.deepEqual(stats.devices, [{ name: 'Desktop', clicks: 1 }]);
  assert.equal(stats.byDay.length, 30);
  assert.equal(stats.byDay[29].clicks, 1);
  assert.equal(stats.recent.length, 1);
});

test('a second visit from the same browser is not a new unique visitor', async () => {
  const { data } = await create({ url: 'https://example.com/unique' });
  await visit(data.code);
  await visit(data.code);
  await visit(data.code, { 'User-Agent': BROWSER.replace('Windows NT 10.0', 'Macintosh; Intel Mac OS X 10_15_7') });
  const stats = (await api('GET', `/api/links/${data.code}/stats`)).data;
  assert.equal(stats.totals.clicks, 3);
  assert.equal(stats.totals.uniqueVisitors, 2);
  assert.equal(stats.referrers[0].name, 'Direct');
});

test('bots and HEAD requests redirect but are not counted', async () => {
  const { data } = await create({ url: 'https://example.com/bots' });
  assert.equal((await visit(data.code, { 'User-Agent': 'Googlebot/2.1' })).status, 302);
  assert.equal((await visit(data.code, { 'User-Agent': BROWSER }, 'HEAD')).status, 302);
  assert.equal((await api('GET', `/api/links/${data.code}`)).data.clickCount, 0);
});

test('unknown code gives a 404 page', async () => {
  const res = await visit('nope123');
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /html/);
  assert.equal((await fetch(`${base}/api/nothing`)).status, 404);
});

test('expired links answer 410 and are not counted', async () => {
  const { data } = await create({ url: 'https://example.com/exp', expiresIn: '1h' });
  assert.ok(data.expiresAt);
  assert.equal((await visit(data.code)).status, 302);
  db.prepare('UPDATE links SET expires_at = ? WHERE code = ?').run('2000-01-01T00:00:00.000Z', data.code);
  const res = await visit(data.code);
  assert.equal(res.status, 410);
  assert.match(await res.text(), /expired/i);
  const link = (await api('GET', `/api/links/${data.code}`)).data;
  assert.equal(link.status, 'expired');
  assert.equal(link.clickCount, 1);
});

test('a click limit is enforced exactly', async () => {
  const { data } = await create({ url: 'https://example.com/limited', maxClicks: 3 });
  const results = [];
  for (let i = 0; i < 5; i++) results.push((await visit(data.code)).status);
  assert.deepEqual(results, [302, 302, 302, 410, 410]);
  const link = (await api('GET', `/api/links/${data.code}`)).data;
  assert.equal(link.clickCount, 3);
  assert.equal(link.status, 'limit');
});

test('disable, re-enable and change expiry with PATCH', async () => {
  const { data } = await create({ url: 'https://example.com/patch' });
  assert.equal((await api('PATCH', `/api/links/${data.code}`, { body: { isActive: false } })).data.status, 'disabled');
  assert.equal((await visit(data.code)).status, 410);
  assert.equal((await api('PATCH', `/api/links/${data.code}`, { body: { isActive: true } })).data.status, 'active');
  assert.equal((await visit(data.code)).status, 302);
  const withExpiry = (await api('PATCH', `/api/links/${data.code}`, { body: { expiresIn: '7d' } })).data;
  assert.ok(withExpiry.expiresAt);
  assert.equal((await api('PATCH', `/api/links/${data.code}`, { body: { expiresIn: 'never' } })).data.expiresAt, null);
  assert.equal((await api('PATCH', `/api/links/${data.code}`, { body: { maxClicks: 5 } })).data.maxClicks, 5);
  assert.equal((await api('PATCH', `/api/links/${data.code}`, { body: { maxClicks: 0 } })).status, 400);
});

test("owners cannot see or change each other's links", async () => {
  const { data } = await create({ url: 'https://example.com/private' }, OWNER_A);
  assert.equal((await api('GET', `/api/links/${data.code}`, { owner: OWNER_B })).status, 404);
  assert.equal((await api('GET', `/api/links/${data.code}/stats`, { owner: OWNER_B })).status, 404);
  assert.equal((await api('PATCH', `/api/links/${data.code}`, { owner: OWNER_B, body: { isActive: false } })).status, 404);
  assert.equal((await api('DELETE', `/api/links/${data.code}`, { owner: OWNER_B })).status, 404);
  const listB = (await api('GET', '/api/links', { owner: OWNER_B })).data;
  assert.ok(!listB.links.some(l => l.code === data.code));
  assert.equal((await visit(data.code)).status, 302); // the short link itself is public
});

test('delete removes the link and its clicks', async () => {
  const { data } = await create({ url: 'https://example.com/delete' });
  await visit(data.code);
  assert.equal((await api('DELETE', `/api/links/${data.code}`)).status, 200);
  assert.equal((await visit(data.code)).status, 404);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM clicks WHERE link_id NOT IN (SELECT id FROM links)').get().n, 0);
});

test('list: newest first, pagination and search', async () => {
  for (let i = 0; i < 23; i++) await create({ url: `https://paging.example.com/item-${i}`, alias: `page-item-${i}` }, OWNER_B);
  const p1 = (await api('GET', '/api/links?page=1', { owner: OWNER_B })).data;
  assert.equal(p1.links.length, 20);
  assert.equal(p1.links[0].code, 'page-item-22');
  assert.ok(p1.pages >= 2);
  const p2 = (await api('GET', '/api/links?page=2', { owner: OWNER_B })).data;
  assert.equal(p2.links.length, p2.total - 20);
  const found = (await api('GET', '/api/links?q=item-7', { owner: OWNER_B })).data;
  assert.deepEqual(found.links.map(l => l.code), ['page-item-7']);
  const percent = (await api('GET', '/api/links?q=%25', { owner: OWNER_B })).data;
  assert.equal(percent.total, 0); // a literal % is not a wildcard
});

test('invalid JSON gets a 400', async () => {
  const res = await fetch(`${base}/api/links`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Owner-Key': OWNER_A }, body: '{oops' });
  assert.equal(res.status, 400);
});

test('creating links is rate limited', async () => {
  const limited = http.createServer(createApp({ store: createStore(openDb(':memory:')), config: { ...CONFIG, rateLimitPerMinute: 3 } }));
  await new Promise(r => limited.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${limited.address().port}/api/links`;
  const codes = [];
  for (let i = 0; i < 5; i++) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Owner-Key': OWNER_A }, body: JSON.stringify({ url: 'https://example.com' }) });
    codes.push(res.status);
  }
  limited.close();
  assert.deepEqual(codes, [201, 201, 201, 429, 429]);
});

test('security headers are set', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('x-powered-by'), null);
});
