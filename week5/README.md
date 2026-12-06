# Inkwell: Blog Platform with CMS

A full-stack blogging platform (MongoDB, Express, React, Node.js) with a public blog and an admin dashboard, built for the InternCareerPath Full Stack Web Development internship (Project 5).

**Live demo:** _add your deployed URL here_

## Features

**Public blog**
- Post list with pagination, search and category filter (all kept in the URL)
- Post pages with reading time, view counter and clean typography
- Only published posts are visible; drafts stay hidden

**Admin dashboard (login required)**
- Login with JWT. First-run setup creates the admin account, then registration closes
- Dashboard with totals: posts, published, drafts, categories, views
- Create, edit, delete, publish and unpublish posts
- Rich text editor (TipTap): bold, italic, strikethrough, headings, lists, quotes, code blocks, links, undo and redo
- Category management: add, rename, delete (blocked while posts still use it)
- Search and filter posts by title and status

**Quality**
- Post HTML is cleaned on the server (sanitize-html), so scripts cannot be stored
- Passwords hashed with bcrypt; admin routes protected by a token check
- Validation on both client and server, friendly error messages
- Responsive layout: admin tables become cards on phones

## Tech stack
| Area | Choice |
|------|--------|
| Frontend | React 18, React Router 6, Vite |
| Editor | TipTap (StarterKit, Link, Placeholder) |
| Backend | Node.js, Express 4 |
| Database | MongoDB (local) with Mongoose 8 |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Security | sanitize-html, CORS |

## How to run

### Step 1: Install MongoDB on your computer (local, no Atlas needed)

You need the free **MongoDB Community Server**. Follow your system:

**Windows**
1. Download the MSI installer from https://www.mongodb.com/try/download/community
2. Choose **Complete** setup and keep **Install MongoDB as a Service** ticked. This starts MongoDB automatically whenever Windows starts.
3. Optional: keep **MongoDB Compass** ticked. It is a window where you can see your data.

**macOS (Homebrew)**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Ubuntu / Linux**
Follow the official steps for your version: https://www.mongodb.com/docs/manual/administration/install-community/ then:
```bash
sudo systemctl start mongod
sudo systemctl enable mongod
```

**Check that it is running:** MongoDB listens on port `27017`. In Compass, click **Connect** with `mongodb://127.0.0.1:27017`. If it connects, you are ready. (On Windows you can also open **Services** and look for "MongoDB Server" with status Running.)

### Step 2: Install Node.js
Install Node.js 18 or newer from https://nodejs.org and check with `node -v`.

### Step 3: Set up the project
Unzip the project, open a terminal in its folder, then:
```bash
npm run setup
```
Create the settings file by copying `server/.env.example` to `server/.env`. The defaults already point to your local MongoDB:
```
MONGODB_URI=mongodb://127.0.0.1:27017/blog_cms
```
The database `blog_cms` is created automatically the first time data is saved.

### Step 4: Add sample data (optional but recommended)
```bash
npm run seed
```
This creates an admin (`admin` / `admin123`), 3 categories and 4 sample posts. You can run it again safely; it only fills empty collections. Skip this step if you prefer to create your own admin: the login page will ask you to on first visit.

### Step 5: Start the app
```bash
npm run dev
```
- Blog: http://localhost:5173
- Admin: http://localhost:5173/admin (log in with `admin` / `admin123` if you ran the seed)
- API: http://localhost:5000/api/health

| Command | What it does |
|---------|--------------|
| `npm run setup` | Installs dependencies for root, server and client |
| `npm run seed` | Adds sample admin, categories and posts |
| `npm run dev` | Runs API (port 5000) and client (port 5173) with live reload |
| `npm run build` | Builds the React app into `client/dist` |
| `npm start` | Runs the API; if `client/dist` exists it serves the blog too |

### Settings
Edit `server/.env`:
| Variable | Default | Meaning |
|----------|---------|---------|
| `PORT` | `5000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/blog_cms` | Database address |
| `JWT_SECRET` | dev-only value | Secret used to sign login tokens (change it) |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Address allowed to call the API |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | `admin`, `admin123` | Used only by the seed script |

### Troubleshooting
- **"Could not connect to MongoDB":** MongoDB is not running. Start the service (Windows: Services, "MongoDB Server", Start; macOS: `brew services start mongodb-community`; Linux: `sudo systemctl start mongod`).
- **Connection refused on `::1`:** use `127.0.0.1` instead of `localhost` in `MONGODB_URI` (already the default).
- **Blank blog with "Cannot reach the server":** the API is not running. Check that `npm run dev` shows both `[server]` and `[client]`.
- **Port 5000 busy (common on macOS):** set `PORT=5001` in `server/.env` and change the proxy target in `client/vite.config.js` to match.
- **Wrong password after the seed:** the seed does not change an existing admin. Delete the `users` collection in Compass and run `npm run seed` again.
- **Start fresh:** in a terminal run `mongosh blog_cms --eval "db.dropDatabase()"`, or drop `blog_cms` in Compass, then seed again.

## Project structure
```
blog-cms/
├── package.json              Root scripts (setup, seed, dev, build, start)
├── server/
│   ├── server.js             Connects to MongoDB, starts the API
│   ├── app.js                Express app, routes, error handling, serves built client
│   ├── config.js             Reads settings from .env
│   ├── seed.js               Sample data script
│   ├── utils.js              Slugs, HTML cleaning, reading time helpers
│   ├── models/
│   │   ├── User.js           username, passwordHash
│   │   ├── Category.js       name, slug
│   │   └── Post.js           title, slug, content, category, status, views...
│   ├── middleware/auth.js    JWT creation and requireAuth check
│   └── routes/
│       ├── auth.js           status, first-run register, login
│       ├── public.js         Published posts and categories
│       └── admin.js          Protected post and category management, stats
└── client/
    ├── vite.config.js        Dev proxy: /api goes to the server
    └── src/
        ├── main.jsx          Starts React with router and auth
        ├── App.jsx           Route table and the login guard
        ├── api.js            One fetch helper for every request
        ├── auth.jsx          Login state shared across pages
        ├── format.js         Date and empty-HTML helpers
        ├── mock/             In-browser fake API used only by the hosted demo
        ├── components/       PublicLayout, AdminLayout, PostCard, RichEditor, Pagination
        └── pages/
            ├── Home.jsx, PostPage.jsx, NotFound.jsx
            └── admin/        Login, Dashboard, PostsList, PostForm, Categories
```

## How it works

### Data (collections in MongoDB)
| Collection | Fields |
|------------|--------|
| `users` | username, passwordHash, role |
| `categories` | name, slug |
| `posts` | title, slug, excerpt, content (HTML), category (reference), author (reference), status (`draft` or `published`), publishedAt, readingTime, views |

### Login flow
1. The login page asks `GET /api/auth/status` whether an admin exists. On a fresh database it shows "Create the admin account"; otherwise a normal login form.
2. The server returns a JWT. The client keeps it and sends `Authorization: Bearer <token>` on admin requests.
3. `requireAuth` checks the token on every `/api/admin` route. If it expires, the client logs you out.

### Writing and publishing a post
1. The editor produces HTML. The server cleans it, keeping only safe tags (headings, lists, quotes, code, links).
2. A unique URL slug is made from the title (`my-post`, then `my-post-2` for duplicates). The slug never changes after that, so published links do not break.
3. Setting the status to **published** stores the publish date; **draft** hides the post from the public API.

### REST API
Public:
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/posts?q=&category=&page=&limit=` | Published posts (no body text) |
| GET | `/api/posts/:slug` | One published post, counts a view |
| GET | `/api/categories` | Categories with published post counts |

Auth:
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/auth/status` | Is first-run setup needed? |
| POST | `/api/auth/register` | Create the first admin (only when no users exist) |
| POST | `/api/auth/login` | Log in, returns token |

Admin (token required):
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/stats` | Dashboard numbers |
| GET, POST | `/api/admin/posts` | List (any status) or create |
| GET, PUT, DELETE | `/api/admin/posts/:id` | Read, update or delete |
| GET, POST | `/api/admin/categories` | List with counts or create |
| PUT, DELETE | `/api/admin/categories/:id` | Rename or delete |

## Deploy
Local MongoDB is for development. A hosted server cannot reach the MongoDB on your laptop, so when you deploy (for example on Render), set `MONGODB_URI` to a database that server can reach, and set a strong `JWT_SECRET`. Build with `npm run setup && npm run build` and start with `npm start`; the server also serves the React app.

## Ideas to extend
- Cover images and image upload
- Tags, comments, and an author profile page
- Several users with roles (admin and editor)
- Scheduled publishing and SEO fields
- Automated tests for the API

## What I learned
_Add 3 to 4 lines in your own words: how the editor output is cleaned and saved, how the token protects admin routes, why slugs stay fixed, and what was hardest._
