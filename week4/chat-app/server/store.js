import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Simple file-based storage (users, rooms, messages) so the app runs with no database install.
// Everything is read once at startup and saved to data/db.json after each change.
// To move to MongoDB or PostgreSQL later, keep these function names and replace the insides.
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const FILE = path.join(DIR, 'db.json');

const DEFAULTS = {
  users: [],
  rooms: ['general', 'tech', 'random'].map(name => ({ id: name, name, createdAt: Date.now() })),
  messages: [],
};

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

const db = load();
let timer = null;

function flush() {
  fs.mkdirSync(DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, FILE); // write-then-rename avoids a half-written file
}
function save() {
  clearTimeout(timer);
  timer = setTimeout(flush, 200);
}
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => { flush(); process.exit(0); });
}

export const findUser = username =>
  db.users.find(u => u.username.toLowerCase() === username.toLowerCase());

export function createUser(username, passwordHash) {
  const user = { id: crypto.randomUUID(), username, passwordHash, createdAt: Date.now() };
  db.users.push(user);
  save();
  return user;
}

export const getRooms = () => db.rooms;
export const roomExists = id => db.rooms.some(r => r.id === id);

export function createRoom(name) {
  const room = { id: name, name, createdAt: Date.now() };
  db.rooms.push(room);
  save();
  return room;
}

export const getMessages = (room, limit = 50) =>
  db.messages.filter(m => m.room === room).slice(-limit);

export function addMessage(room, user, text) {
  const msg = { id: crypto.randomUUID(), room, user, text, ts: Date.now() };
  db.messages.push(msg);
  save();
  return msg;
}
