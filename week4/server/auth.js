import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as store from './store.js';

const SECRET = process.env.JWT_SECRET || 'dev-only-secret';
if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET is not set. Using an insecure development secret.');
}

export const signToken = user =>
  jwt.sign({ sub: user.id, username: user.username }, SECRET, { expiresIn: '7d' });
export const verifyToken = token => jwt.verify(token, SECRET);

const USERNAME = /^[a-zA-Z0-9_]{3,20}$/;
const publicUser = u => ({ id: u.id, username: u.username });

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || !USERNAME.test(username)) {
    return res.status(400).json({ error: 'Username must be 3 to 20 letters, numbers or underscores.' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (store.findUser(username)) {
    return res.status(409).json({ error: 'That username is already taken.' });
  }
  const user = store.createUser(username, await bcrypt.hash(password, 10));
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

authRouter.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  const user = typeof username === 'string' ? store.findUser(username) : null;
  const ok = user && typeof password === 'string' && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });
  res.json({ token: signToken(user), user: publicUser(user) });
});
