import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { authRouter } from './auth.js';
import { setupSockets } from './sockets.js';

const PORT = process.env.PORT || 4000;
const ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
app.use(cors({ origin: ORIGIN }));
app.use(express.json({ limit: '10kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', authRouter);

// After `npm run build`, the server also serves the built React app (one deploy for everything)
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ORIGIN } });
setupSockets(io);

server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
