# Snip: URL Shortener Service

A URL shortening service with custom aliases, click analytics and link expiry, built with Node.js, Express and SQLite for the InternCareerPath Full Stack Web Development internship (Project 7).

**Live demo:** _add your deployed URL here_

## Features
- **Short links** made with a SHA-256 based hashing algorithm (7 characters, base62)
- **Custom aliases** such as `yoursite/launch`, with a live "available / taken" check while typing
- **Expiration options:** never, 1 hour, 1 day, 7 days, 30 days, or a date and time you pick
- **Click limit:** a link can stop working after N visits
- **Analytics for every link:** total clicks, unique visitors, clicks per day (last 30 days), top referrers, browsers, operating systems, devices, and the latest visits
- **Manage your links:** search, copy, turn off and on, change expiry, delete
- **No account needed:** each browser keeps a private key that proves which links are yours
- Friendly pages for links that are missing, expired, turned off or over their limit
- Rate limiting, input validation, safe redirects, 33 automated tests

## Tech stack
| Area | Choice |
|------|--------|
| Backend | Node.js 22.13+ and Express 4 |
| Database | SQLite through Node's built-in `node:sqlite` module |
| Frontend | Plain HTML, CSS and JavaScript (no build step) |
| Tests | Node's built-in test runner |

Only two packages are installed: `express` and `dotenv`. Both are plain JavaScript. SQLite comes with Node itself, so there are no native add-ons to compile or download. This also avoids problems on computers that block newly downloaded binary files.

## How to run

**You need Node.js 22.13 or newer** (check with `node -v`). Older versions do not include `node:sqlite`.

1. Unzip the project and open a terminal in its folder.
2. Install packages:
   ```bash
   npm install
   ```
3. Optional: copy `.env.example` to `.env` to change settings. The defaults work as they are.
4. Start the server:
   ```bash
   npm start
   ```
5. Open http://localhost:3000

**Try it:** paste a long URL, press **Shorten link**, then open the short link in a new tab. Go back and click **Analytics** to see the visit counted. Try a custom alias, an expiry of 1 hour, or a click limit of 2 and open the link three times.

| Command | What it does |
|---------|--------------|
| `npm start` | Runs the server |
| `npm run dev` | Runs the server and restarts it when you edit a file |
| `npm test` | Runs the 33 automated tests |

### Settings (`.env`)
| Variable | Default | Meaning |
|----------|---------|---------|
| `PORT` | `3000` | Port to listen on |
| `BASE_URL` | `http://localhost:3000` | The address shown in short links. Set it to your real domain when deployed |
| `DB_PATH` | `data/shortener.db` | Where the database file is stored |
| `SECRET` | dev value | Used when hashing visitor information. Use a long random string when deployed |
| `TRUST_PROXY` | `false` | Set `true` behind a proxy such as Render, so visitor IPs are read correctly |
| `RATE_LIMIT_PER_MINUTE` | `30` | Links one IP address may create per minute |

### Troubleshooting
- **`No such built-in module: node:sqlite`:** your Node.js is too old. Install the current LTS version from https://nodejs.org.
- **A warning about SQLite being experimental:** the scripts hide it. SQLite support in Node works well; the label is only about the module's future changes.
- **Port 3000 is busy:** set `PORT=3001` and `BASE_URL=http://localhost:3001` in `.env`.
- **Analytics show 0 after I tested with `curl` or a link preview:** robots are deliberately not counted. Open the link in a real browser.
- **Start with an empty database:** stop the server and delete the files in `data/` (keep `.gitkeep`).

## Project structure
```
url-shortener/
├── package.json
├── .env.example               Settings template
├── data/                      The SQLite database file is created here
├── server/
│   ├── index.js               Opens the database and starts the server
│   ├── app.js                 Express app: security headers, routes, error handling
│   ├── config.js              Reads settings from .env
│   ├── store.js               Database schema and every SQL query
│   ├── shortcode.js           The hashing algorithm (SHA-256 to base62)
│   ├── validate.js            URL, alias, expiry and click-limit checks
│   ├── ua.js                  Reads browser, OS, device and referrer from a visit
│   ├── rateLimit.js           Limits how fast links can be created
│   ├── pages.js               404 and 410 pages
│   └── routes/
│       ├── api.js             JSON API (create, list, edit, delete, stats)
│       └── redirect.js        GET /:code, the redirect itself
├── public/                    The web interface
│   ├── index.html, style.css, app.js
└── tests/                     api, shortcode, validate and user-agent tests
```

## How it works

### Creating a link
1. The browser sends `POST /api/links` with the URL and options, plus its private owner key.
2. `validate.js` cleans the URL (adds `https://` if missing) and refuses `javascript:` links, other schemes, links with passwords, and links back to the shortener itself.
3. With a custom alias, the alias is used as the code. Otherwise a code is generated by hashing (below).
4. The link is inserted. The database's `UNIQUE` rule on `code` guarantees two links never share a code.

### The hashing algorithm
```
code = last 7 characters of base62( first 8 bytes of SHA-256( url | attempt | random salt ) )
```
- **SHA-256** mixes its input so evenly that the output looks random.
- **Base62** (0-9, A-Z, a-z) turns the number into a short, URL-safe text.
- **The last characters are used**, because the first character of a base62 number made from 64 bits is biased towards small values. The last characters are evenly spread. A test checks this.
- **7 characters give 62^7, about 3.5 trillion codes.** A collision is very unlikely, and if one happens the `UNIQUE` rule rejects it and the code is regenerated with the next attempt number. After 5 failed attempts the code becomes 8 characters long.
- **The random salt** gives the same URL a new code each time, so each link has its own analytics. Remove the salt in `generateCode` if you want the same URL to always give the same code.

### Redirect flow (`GET /:code`)
1. Look up the code. Missing gives a 404 page.
2. Check the status: turned off, expired, or over its click limit gives a 410 page.
3. If the visitor is a real browser, record the click. Link-preview robots, crawlers, `curl` and `HEAD` requests are redirected but not counted.
4. Redirect with **302**. A 301 is cached by browsers, so later clicks would skip the server and never be counted.

### Click limit that cannot be exceeded
The checks (turned on, not expired, below the limit) and the `click_count + 1` happen in **one SQL statement** (`recordClick` in `store.js`). If two visitors arrive at the same moment, the limit still holds.

### Analytics and privacy
Each counted visit stores: time, referrer **host only**, browser, operating system, device type, and a short anonymous visitor fingerprint (a hash of IP address, browser and a secret). **IP addresses are never stored.** "Unique visitors" counts distinct fingerprints, which is an estimate: one person on two browsers counts twice. The charts come from SQL `GROUP BY` queries, and days with no visits are filled in as zero.

### Who owns a link?
There are no accounts. The browser creates a random 32-character key once, keeps it in localStorage, and sends it in the `X-Owner-Key` header. The server stores only a SHA-256 hash of it. Only the holder of the key can list, change, delete or see statistics of those links; other owners get a 404. The short links themselves are public. If you clear your browser data you lose access to the management screen, but the links keep working. Real login accounts would be a good extension.

## Database design
```
links                                   clicks
─────                                   ──────
id            INTEGER  PRIMARY KEY      id          INTEGER  PRIMARY KEY
code          TEXT     UNIQUE           link_id     INTEGER  → links.id  (ON DELETE CASCADE)
original_url  TEXT                      clicked_at  TEXT     (UTC, ISO 8601)
is_custom     INTEGER  (0 or 1)         referrer    TEXT     (host, or NULL = Direct)
owner_hash    TEXT                      browser     TEXT
created_at    TEXT                      os          TEXT
expires_at    TEXT     (NULL = never)   device      TEXT
max_clicks    INTEGER  (NULL = no limit) visitor    TEXT
click_count   INTEGER                   
is_active     INTEGER  (0 or 1)
```
One link has many clicks (one-to-many).
- `links.code` has a unique index, which is what makes redirect lookups fast and prevents duplicates.
- `idx_links_owner (owner_hash, created_at DESC)` serves the "Your links" list.
- `idx_clicks_link_time (link_id, clicked_at)` serves the per-day chart.
- `click_count` is kept in `links` on purpose (denormalisation): lists and click limits would otherwise need to count the `clicks` table every time.
- Deleting a link deletes its clicks automatically (`ON DELETE CASCADE`, with `PRAGMA foreign_keys = ON`).
- Times are stored as UTC ISO text, which sorts correctly as plain text.

## API reference
Every `/api/links...` request needs the header `X-Owner-Key: <your 24 to 64 character key>`.

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/links` | Create. Body: `url`, optional `alias`, `expiresIn` (`never`, `1h`, `1d`, `7d`, `30d`) or `expiresAt`, `maxClicks` |
| GET | `/api/links?page=&q=` | Your links, newest first, 20 per page, searchable |
| GET | `/api/links/:code` | One of your links |
| PATCH | `/api/links/:code` | Change `isActive`, expiry or `maxClicks` (only what you send) |
| DELETE | `/api/links/:code` | Delete the link and its clicks |
| GET | `/api/links/:code/stats` | Totals, 30-day series, referrers, browsers, OS, devices, recent visits |
| GET | `/api/check/:alias` | Is this alias free? (no key needed) |
| GET | `/:code` | The public redirect |
| GET | `/health` | `{ "ok": true }` |

Status codes used: `201` created, `400` invalid input, `401` missing key, `404` not found, `409` alias taken, `410` expired or off or over limit, `429` too many creations.

Example with curl:
```bash
curl -X POST http://localhost:3000/api/links \
  -H "Content-Type: application/json" \
  -H "X-Owner-Key: my-private-key-0123456789abcdef" \
  -d '{"url":"https://example.com/very/long/page","alias":"demo","expiresIn":"7d"}'
```

## Security notes
- Only `http` and `https` links are accepted, so `javascript:` and similar links are impossible.
- All SQL uses prepared statements with bound values, so SQL injection is not possible. Search text escapes `%` and `_`.
- The interface builds the page with text nodes, never raw HTML, so link text cannot inject scripts. The Content-Security-Policy header adds a second layer.
- Link creation is rate limited per IP address.
- Visitor data is limited to what the charts need, and IP addresses are not stored.
- This service redirects visitors to any website, like every shortener. For a public service you would also add malware and phishing checks, which is beyond this project.

## Deploy
1. Push the project to GitHub.
2. Create a **Web Service** on a Node host such as Render. Build command `npm install`, start command `npm start`.
3. Set environment variables: `BASE_URL` (your public address, without a trailing slash), `SECRET` (a long random string) and `TRUST_PROXY=true`.
4. SQLite stores everything in one file, so the host needs a **persistent disk**. Mount one (for example at `/var/data`) and set `DB_PATH=/var/data/shortener.db`. Without a disk, the data is wiped at every restart.

## Ideas to extend
- Login accounts and a proper dashboard per user
- QR code for each short link
- Country statistics using an offline IP database
- A "preview page" before redirecting, and blocking of known bad domains
- Bulk creation by CSV upload
- Moving from SQLite to PostgreSQL for several servers

## What I learned
_Add 3 to 4 lines in your own words: how the hashing and collision handling work, why the redirect uses 302, how the click limit stays exact, and what you would improve._
