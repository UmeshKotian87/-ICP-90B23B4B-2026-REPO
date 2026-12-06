# Gold Chat: Real-Time Chat Application

A real-time messaging app built with Node.js, Express, Socket.io and React, for the InternCareerPath Full Stack Web Development internship (Project 4).

**Live demo:** _add your deployed URL here_

## Features
- Sign up and log in (passwords hashed with bcrypt, sessions use JWT)
- Chat rooms: join any room, create new ones, switch instantly
- Real-time messages for everyone in the room (WebSockets via Socket.io)
- Typing indicators ("Aria is typing...")
- Online users list, updated live
- Message history saved on the server, so it is still there after a refresh or restart
- Connection status, automatic reconnect and re-join
- Input validation on both client and server
- Responsive layout with a slide-in rooms menu on phones

## Tech stack
| Area | Choice |
|------|--------|
| Frontend | React 18 + Vite |
| Backend | Node.js + Express 4 |
| Real-time | Socket.io 4 |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Storage | JSON file (`server/data/db.json`), no database install needed |

## How to run

**You need:** [Node.js](https://nodejs.org) 18.11 or newer (check with `node -v`).

1. Unzip the project and open the folder in a terminal.
2. Install everything (root, server and client) with one command:
   ```bash
   npm run setup
   ```
3. Start the server and client together:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173`.

**Try it with two users:** open the site in a normal window and a private window, create two accounts, join the same room and chat. You will see messages and typing indicators appear instantly in both.

| Command | What it does |
|---------|--------------|
| `npm run setup` | Installs dependencies for root, server and client |
| `npm run dev` | Runs server (port 4000) and client (port 5173) with live reload |
| `npm run build` | Builds the React app into `client/dist` |
| `npm start` | Runs the server; if `client/dist` exists it serves the app too |

### Settings (optional)
Copy `server/.env.example` to `server/.env` and set `JWT_SECRET` to a long random string before deploying. Defaults work for local development.

| Variable | Default | Meaning |
|----------|---------|---------|
| `PORT` | `4000` | Server port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Address allowed to call the API (CORS) |
| `JWT_SECRET` | dev-only value | Secret used to sign login tokens |

### Troubleshooting
- **`npm: command not found`:** install Node.js, then reopen the terminal.
- **Port 4000 already in use:** stop the other program, or set `PORT=4001` and update the proxy target in `client/vite.config.js`.
- **Stuck on "Reconnecting...":** make sure `npm run dev` shows both `[server]` and `[client]` running.
- **Login screen again after a restart:** if you changed `JWT_SECRET`, old tokens are invalid. Log in again.
- **Reset all data:** stop the server and delete `server/data/`.

## Project structure
```
chat-app/
├── package.json            Root scripts (setup, dev, build, start)
├── server/
│   ├── index.js            Express app, CORS, serves built client, starts Socket.io
│   ├── auth.js             Register and login routes, JWT helpers
│   ├── sockets.js          Socket auth, rooms, messages, typing, presence
│   ├── store.js            Saves users, rooms and messages to data/db.json
│   └── .env.example        Settings template
└── client/
    ├── index.html
    ├── vite.config.js      Dev proxy to the server (API + WebSocket)
    └── src/
        ├── main.jsx        Starts React
        ├── App.jsx         Chooses login screen or chat, keeps the session
        ├── AuthForm.jsx    Log in / create account
        ├── Chat.jsx        Sidebar, message list, typing, composer
        ├── api.js          Login and register requests
        ├── socket.js       Opens the Socket.io connection with the token
        ├── mock/           Fake socket used only by the hosted demo
        └── App.css         All styles
```

## How it works

### Login flow
1. `POST /api/register` or `/api/login` checks the input and returns a JWT plus the user.
2. The client stores it in localStorage and opens a Socket.io connection with `auth: { token }`.
3. In `sockets.js`, a middleware verifies the token. A bad token is rejected with an `AUTH` error and the client returns to the login screen.

### Socket events
| Direction | Event | Data | Purpose |
|-----------|-------|------|---------|
| client to server | `room:join` | room id (+ ack) | Join a room, get its saved history |
| client to server | `message:send` | `{ room, text }` (+ ack) | Send a message (1 to 500 characters) |
| client to server | `typing` | `{ room, isTyping }` | Start or stop typing |
| client to server | `room:create` | name (+ ack) | Create a room |
| server to client | `rooms:list` | rooms | Sent once on connect |
| server to client | `room:created` | room | A new room appeared |
| server to client | `message:new` | message | New message in your room |
| server to client | `typing` | `{ room, user, isTyping }` | Someone else started or stopped typing |
| server to client | `presence` | usernames | Who is online |

### Typing indicator
The client sends `typing: true` on the first keystroke, then `typing: false` after 1.5 seconds without typing (or when the message is sent). The server forwards it to everyone else in the room.

### Persistence
Each message is saved in `store.js` before it is broadcast. When you join a room, the server returns its last 50 messages. `store.js` is the only file that touches storage, so you can replace it with MongoDB or PostgreSQL without changing the rest.

### REST endpoints
| Method | Path | Body | Result |
|--------|------|------|--------|
| POST | `/api/register` | `{ username, password }` | `201` token and user |
| POST | `/api/login` | `{ username, password }` | `200` token and user |
| GET | `/api/health` | none | `{ ok: true }` |

## Deploy
Chat needs a Node server that keeps connections open, so static hosts such as GitHub Pages or Netlify cannot run the backend.
1. Push the project to GitHub.
2. Create a Node web service on a host such as Render or Railway.
   - Build command: `npm run setup && npm run build`
   - Start command: `npm start`
   - Environment: set `JWT_SECRET` to a long random string.
3. Open the URL the host gives you. The server serves the React app too, so no extra setup is needed.

Free hosts may reset local files on restart. For long-term message history, move `store.js` to a hosted database (for example MongoDB Atlas).

## Ideas to extend
- Private direct messages
- Unread counts per room
- Message edit and delete
- Image sharing
- MongoDB storage and rate limiting
- Tests for the socket events

## What I learned
_Add 3 to 4 lines in your own words: how rooms and typing events work, why the token is checked on the socket, what was hardest, and what you would improve._
