import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { wrap } from '../utils.js';

const router = Router();
const USERNAME = /^[a-zA-Z0-9_]{3,20}$/;
const publicUser = u => ({ id: u._id, username: u.username });

// Tells the login page whether this is a fresh install (no admin yet)
router.get('/status', wrap(async (_req, res) => {
  res.json({ setupRequired: (await User.countDocuments()) === 0 });
}));

// First-run setup: creates the admin, then registration closes for good
router.post('/register', wrap(async (req, res) => {
  if ((await User.countDocuments()) > 0) {
    return res.status(403).json({ error: 'Setup is already complete. Please log in.' });
  }
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || !USERNAME.test(username)) {
    return res.status(400).json({ error: 'Username must be 3 to 20 letters, numbers or underscores.' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const user = await User.create({ username, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}));

router.post('/login', wrap(async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Enter your username and password.' });
  }
  const user = await User.findOne({ username: new RegExp(`^${username.replace(/[^a-zA-Z0-9_]/g, '')}$`, 'i') });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });
  res.json({ token: signToken(user), user: publicUser(user) });
}));

export default router;
