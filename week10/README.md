# Social Media Dashboard Clone (Project 10)
A simplified social platform: authentication, profiles with avatars, image posts, likes, comments, follows and a ranked feed.

## Features
- Register / login (hashed passwords, JWT tokens); every page needs login except auth
- Profiles: name, bio, avatar upload, post/follower/following counts, follow/unfollow
- Posts: text up to 500 chars + optional image (PNG/JPG/GIF/WEBP, max 3MB), delete your own posts
- Likes (toggle), comments (inline thread), user search, "who to follow" suggestions
- Dashboard sidebar with your stats (posts, followers, following, likes received)
- **Feed system** with three tabs: *For you* (ranked), *Following* (chronological), *Latest* (everyone)

## Feed algorithm (basic)
```
score = (1 + likes + 2 x comments) / (hoursOld + 2)^1.5   x   3 if the post is yours or from someone you follow
```
Engagement pushes a post up, time decays it (gravity), and people you follow get a boost. Each ranked post shows why it appeared ("From someone you follow", "Trending"). See `/api/feed` in `server.js`.

## How to run
Requires **Node.js 18+** (https://nodejs.org).
```bash
cd social-dashboard
npm install
npm start
```
Open **http://localhost:3000**. Optional env vars: `PORT`, `JWT_SECRET`.

Demo accounts (seeded on first run, password `demo1234`): `alice`, `bob`, `carol`, `dave`.
Try: log in as alice, post with an image, like and comment, follow dave, open a profile, edit your profile picture.
To reset everything, stop the server and delete the `data/` and `uploads/` folders.

## Troubleshooting
- **Open http://localhost:3000 in your browser** (do not double-click `public/index.html`; the app needs the server).
- Keep the terminal running `npm start` open while you use the app.
- "Port 3000 is busy": run `PORT=4000 npm start` (Windows PowerShell: `$env:PORT=4000; npm start`) and open port 4000.
- Stuck on a stale login after resetting data? It now returns you to the login page automatically; or clear the site's local storage.
- Register: username needs 3-20 letters, numbers or underscore; password at least 6 characters.

## Architecture
- `server.js`: Express REST API, JWT auth middleware, Multer image uploads (saved in `uploads/`), JSON file storage (`data/db.json`).
- `public/`: vanilla JS single-page app (hash routing, event delegation, all user text HTML-escaped).

## API
| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/register, /api/login | auth |
| GET / PUT | /api/me | my stats / edit profile (multipart `avatar`) |
| GET | /api/users?q=, /api/suggestions, /api/users/:username | search, suggestions, profile |
| POST | /api/users/:username/follow | follow / unfollow |
| POST / DELETE | /api/posts, /api/posts/:id | create (multipart `image`) / delete |
| POST | /api/posts/:id/like | like / unlike |
| GET / POST | /api/posts/:id/comments | list / add |
| GET | /api/feed?mode=ranked\|following\|latest | feed |

## Deploy
Render/Railway: build `npm install`, start `npm start`, set `JWT_SECRET`. Free hosts erase local files, so move data to MongoDB/PostgreSQL and images to Cloudinary/S3 for real use.

## Next steps
Notifications, direct messages, pagination/infinite scroll, WebSockets for live updates, tests.
