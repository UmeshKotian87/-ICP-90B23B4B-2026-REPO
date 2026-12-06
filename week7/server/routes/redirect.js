import { Router } from 'express';
import { sha256Hex } from '../shortcode.js';
import { linkStatus } from '../store.js';
import { CODE_PATTERN } from '../validate.js';
import { parseUserAgent, referrerHost } from '../ua.js';
import { STATUS_PAGES, messagePage } from '../pages.js';

export function createRedirectRouter({ store, config }) {
  const router = Router();

  const send = (res, key) => {
    const [status, title, message] = STATUS_PAGES[key];
    res.status(status).set('Cache-Control', 'no-store').type('html').send(messagePage(title, message));
  };

  // GET /abc1234 -> look up the link, check it, record the visit, redirect
  router.get('/:code', (req, res) => {
    const { code } = req.params;
    const link = CODE_PATTERN.test(code) ? store.findByCode(code) : undefined;
    if (!link) return send(res, 'notfound');

    const status = linkStatus(link);
    if (status !== 'active') return send(res, status);

    // Link-preview robots and HEAD requests are redirected but not counted, so the numbers stay honest
    const ua = req.get('user-agent') || '';
    const agent = parseUserAgent(ua);
    if (req.method === 'GET' && !agent.isBot) {
      const counted = store.recordClick(link, {
        referrer: referrerHost(req.get('referer')),
        browser: agent.browser,
        os: agent.os,
        device: agent.device,
        // A short anonymous fingerprint to estimate unique visitors. The IP address itself is never stored.
        visitor: sha256Hex(`${req.ip}|${ua}|${config.secret}`).slice(0, 16),
      });
      if (!counted) {
        // The visit was refused at the last moment (for example the click limit was just reached)
        const now = linkStatus(store.findByCode(code));
        return send(res, now === 'active' ? 'limit' : now);
      }
    }

    // 302 (temporary), not 301: browsers cache a 301 and would skip the server, so clicks would go uncounted
    res.set('Cache-Control', 'no-store').redirect(302, link.original_url);
  });

  return router;
}
