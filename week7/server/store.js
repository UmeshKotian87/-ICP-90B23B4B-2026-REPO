import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { generateCode } from './shortcode.js';

/* ------------------------------ Database design ------------------------------
   links  : one row per short link. click_count is kept here (denormalised) so lists and
            click limits do not need to count the clicks table every time.
   clicks : one row per counted visit. ON DELETE CASCADE removes them with their link.
   Indexes: owner lookups (the "My links" list) and per-link time queries (the charts).
------------------------------------------------------------------------------- */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS links (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  code         TEXT    NOT NULL UNIQUE,
  original_url TEXT    NOT NULL,
  is_custom    INTEGER NOT NULL DEFAULT 0,
  owner_hash   TEXT    NOT NULL,
  created_at   TEXT    NOT NULL,
  expires_at   TEXT,
  max_clicks   INTEGER,
  click_count  INTEGER NOT NULL DEFAULT 0,
  is_active    INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_links_owner ON links (owner_hash, created_at DESC);

CREATE TABLE IF NOT EXISTS clicks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id    INTEGER NOT NULL REFERENCES links (id) ON DELETE CASCADE,
  clicked_at TEXT    NOT NULL,
  referrer   TEXT,
  browser    TEXT,
  os         TEXT,
  device     TEXT,
  visitor    TEXT
);
CREATE INDEX IF NOT EXISTS idx_clicks_link_time ON clicks (link_id, clicked_at);
`;

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  return db;
}

export class AliasTakenError extends Error {}
const isUnique = err => /UNIQUE constraint failed/.test(err.message);
const likeEscape = s => s.replace(/[\\%_]/g, c => `\\${c}`);

// "active", "expired", "limit" (click limit reached) or "disabled"
export function linkStatus(link, now = Date.now()) {
  if (!link.is_active) return 'disabled';
  if (link.expires_at && link.expires_at <= new Date(now).toISOString()) return 'expired';
  if (link.max_clicks !== null && link.click_count >= link.max_clicks) return 'limit';
  return 'active';
}

export function createStore(db) {
  const q = {
    insert: db.prepare(`INSERT INTO links (code, original_url, is_custom, owner_hash, created_at, expires_at, max_clicks)
                        VALUES (?, ?, ?, ?, ?, ?, ?)`),
    byCode: db.prepare('SELECT * FROM links WHERE code = ?'),
    update: db.prepare('UPDATE links SET is_active = ?, expires_at = ?, max_clicks = ? WHERE id = ?'),
    remove: db.prepare('DELETE FROM links WHERE id = ?'),
    count: db.prepare('SELECT COUNT(*) AS n FROM clicks WHERE link_id = ?'),
    bump: db.prepare(`UPDATE links SET click_count = click_count + 1
                      WHERE id = ? AND is_active = 1
                        AND (max_clicks IS NULL OR click_count < max_clicks)
                        AND (expires_at IS NULL OR expires_at > ?)`),
    addClick: db.prepare(`INSERT INTO clicks (link_id, clicked_at, referrer, browser, os, device, visitor)
                          VALUES (?, ?, ?, ?, ?, ?, ?)`),
    totals: db.prepare('SELECT COUNT(*) AS clicks, COUNT(DISTINCT visitor) AS uniques FROM clicks WHERE link_id = ?'),
    byDay: db.prepare(`SELECT substr(clicked_at, 1, 10) AS day, COUNT(*) AS clicks FROM clicks
                       WHERE link_id = ? AND clicked_at >= ? GROUP BY day`),
    recent: db.prepare(`SELECT clicked_at, referrer, browser, os, device FROM clicks
                        WHERE link_id = ? ORDER BY id DESC LIMIT 10`),
  };
  // Column names cannot be bound as parameters, so only these fixed ones are ever used
  const BREAKDOWN = { referrers: "COALESCE(referrer, 'Direct')", browsers: "COALESCE(browser, 'Other')", os: "COALESCE(os, 'Other')", devices: "COALESCE(device, 'Other')" };
  const breakdownQuery = Object.fromEntries(Object.entries(BREAKDOWN).map(([key, expr]) => [key, db.prepare(
    `SELECT ${expr} AS name, COUNT(*) AS clicks FROM clicks WHERE link_id = ? GROUP BY name ORDER BY clicks DESC, name LIMIT 6`)]));

  return {
    // Custom alias: one try, and a clash means "taken".
    // No alias: hash a code, and if the UNIQUE rule rejects it (a collision), try again.
    createLink({ url, alias, ownerHash, expiresAt, maxClicks }, now = Date.now()) {
      const createdAt = new Date(now).toISOString();
      if (alias) {
        try {
          q.insert.run(alias, url, 1, ownerHash, createdAt, expiresAt, maxClicks);
          return q.byCode.get(alias);
        } catch (err) {
          if (isUnique(err)) throw new AliasTakenError('That alias is already taken.');
          throw err;
        }
      }
      for (let attempt = 0; attempt < 10; attempt++) {
        const code = generateCode(url, attempt, attempt < 5 ? 7 : 8); // a longer code after 5 collisions
        try {
          q.insert.run(code, url, 0, ownerHash, createdAt, expiresAt, maxClicks);
          return q.byCode.get(code);
        } catch (err) {
          if (!isUnique(err)) throw err;
        }
      }
      throw new Error('Could not generate a unique code.');
    },

    findByCode: code => q.byCode.get(code),
    isCodeTaken: code => Boolean(q.byCode.get(code)),

    findOwned(code, ownerHash) {
      const link = q.byCode.get(code);
      return link && link.owner_hash === ownerHash ? link : undefined;
    },

    listByOwner(ownerHash, { search = '', limit = 20, offset = 0 } = {}) {
      const where = search ? "owner_hash = ? AND (code LIKE ? ESCAPE '\\' OR original_url LIKE ? ESCAPE '\\')" : 'owner_hash = ?';
      const args = search ? [ownerHash, `%${likeEscape(search)}%`, `%${likeEscape(search)}%`] : [ownerHash];
      const total = db.prepare(`SELECT COUNT(*) AS n FROM links WHERE ${where}`).get(...args).n;
      const rows = db.prepare(`SELECT * FROM links WHERE ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).all(...args, limit, offset);
      return { rows, total };
    },

    updateLink: (link, { isActive, expiresAt, maxClicks }) =>
      q.update.run(isActive ? 1 : 0, expiresAt, maxClicks, link.id),

    deleteLink: link => q.remove.run(link.id),

    // Counts one visit. The checks (active, not expired, under the click limit) and the increment
    // are ONE SQL statement, so a limit of 5 can never be exceeded. Returns false if the visit was refused.
    recordClick(link, { referrer, browser, os, device, visitor }, now = Date.now()) {
      const at = new Date(now).toISOString();
      db.exec('BEGIN');
      try {
        if (q.bump.run(link.id, at).changes === 0) { db.exec('ROLLBACK'); return false; }
        q.addClick.run(link.id, at, referrer, browser, os, device, visitor);
        db.exec('COMMIT');
        return true;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },

    // Everything the analytics screen needs, using SQL GROUP BY queries
    stats(link, now = Date.now()) {
      const startDay = new Date(now - 29 * 86400000).toISOString().slice(0, 10);
      const perDay = new Map(q.byDay.all(link.id, `${startDay}T00:00:00.000Z`).map(r => [r.day, r.clicks]));
      const byDay = Array.from({ length: 30 }, (_, i) => {
        const date = new Date(now - (29 - i) * 86400000).toISOString().slice(0, 10);
        return { date, clicks: perDay.get(date) || 0 }; // days with no visits still appear, as zero
      });
      const totals = q.totals.get(link.id);
      return {
        totals: { clicks: totals.clicks, uniqueVisitors: totals.uniques },
        byDay,
        referrers: breakdownQuery.referrers.all(link.id),
        browsers: breakdownQuery.browsers.all(link.id),
        os: breakdownQuery.os.all(link.id),
        devices: breakdownQuery.devices.all(link.id),
        recent: q.recent.all(link.id).map(r => ({ clickedAt: r.clicked_at, referrer: r.referrer, browser: r.browser, os: r.os, device: r.device })),
      };
    },
  };
}
