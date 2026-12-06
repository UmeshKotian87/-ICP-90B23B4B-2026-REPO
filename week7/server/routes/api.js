import { Router } from 'express';
import { sha256Hex } from '../shortcode.js';
import { AliasTakenError, linkStatus } from '../store.js';
import { ValidationError, normalizeUrl, validateAlias, parseExpiry, parseMaxClicks } from '../validate.js';
import { createRateLimiter } from '../rateLimit.js';

const OWNER_KEY = /^[A-Za-z0-9_-]{24,64}$/;
const PAGE_SIZE = 20;

export function createApiRouter({ store, config }) {
  const router = Router();
  const ownHost = new URL(config.baseUrl).hostname;

  const toDto = (link, now = Date.now()) => ({
    code: link.code,
    shortUrl: `${config.baseUrl}/${link.code}`,
    originalUrl: link.original_url,
    isCustom: Boolean(link.is_custom),
    createdAt: link.created_at,
    expiresAt: link.expires_at,
    maxClicks: link.max_clicks,
    clickCount: link.click_count,
    isActive: Boolean(link.is_active),
    status: linkStatus(link, now),
  });

  // No accounts: each browser keeps a long random key, and the server stores only its hash.
  // Whoever holds the key owns the links made with it.
  function requireOwner(req, res, next) {
    const key = req.get('x-owner-key');
    if (!key || !OWNER_KEY.test(key)) return res.status(401).json({ error: 'Missing or invalid owner key.' });
    req.ownerHash = sha256Hex(key);
    next();
  }
  const owned = (req, res) => {
    const link = store.findOwned(req.params.code, req.ownerHash);
    if (!link) res.status(404).json({ error: 'Link not found.' });
    return link;
  };

  // Is this alias free? Used for the live check while typing
  router.get('/check/:alias', (req, res) => {
    try {
      const alias = validateAlias(req.params.alias);
      res.json(store.isCodeTaken(alias) ? { available: false, reason: 'That alias is already taken.' } : { available: true });
    } catch (err) {
      if (err instanceof ValidationError) return res.json({ available: false, reason: err.message });
      throw err;
    }
  });

  router.post('/links', createRateLimiter({ limit: config.rateLimitPerMinute }), requireOwner, (req, res) => {
    const body = req.body || {};
    try {
      const link = store.createLink({
        url: normalizeUrl(body.url, ownHost),
        alias: body.alias ? validateAlias(body.alias) : null,
        expiresAt: parseExpiry(body),
        maxClicks: parseMaxClicks(body.maxClicks),
        ownerHash: req.ownerHash,
      });
      res.status(201).json(toDto(link));
    } catch (err) {
      if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
      if (err instanceof AliasTakenError) return res.status(409).json({ error: err.message });
      throw err;
    }
  });

  router.get('/links', requireOwner, (req, res) => {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const search = String(req.query.q || '').trim().slice(0, 100);
    const { rows, total } = store.listByOwner(req.ownerHash, { search, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
    res.json({ links: rows.map(r => toDto(r)), page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), total });
  });

  router.get('/links/:code', requireOwner, (req, res) => {
    const link = owned(req, res);
    if (link) res.json(toDto(link));
  });

  // Change expiry, click limit or on/off. Only the fields you send are changed.
  router.patch('/links/:code', requireOwner, (req, res) => {
    const link = owned(req, res);
    if (!link) return;
    const body = req.body || {};
    try {
      const touchesExpiry = 'expiresIn' in body || 'expiresAt' in body;
      store.updateLink(link, {
        isActive: 'isActive' in body ? Boolean(body.isActive) : Boolean(link.is_active),
        expiresAt: touchesExpiry ? parseExpiry(body) : link.expires_at,
        maxClicks: 'maxClicks' in body ? parseMaxClicks(body.maxClicks) : link.max_clicks,
      });
      res.json(toDto(store.findByCode(link.code)));
    } catch (err) {
      if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
      throw err;
    }
  });

  router.delete('/links/:code', requireOwner, (req, res) => {
    const link = owned(req, res);
    if (!link) return;
    store.deleteLink(link);
    res.json({ ok: true });
  });

  router.get('/links/:code/stats', requireOwner, (req, res) => {
    const link = owned(req, res);
    if (link) res.json({ link: toDto(link), ...store.stats(link) });
  });

  return router;
}
