import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const signToken = user =>
  jwt.sign({ sub: user._id.toString(), username: user.username }, config.jwtSecret, { expiresIn: '7d' });

// Protects admin routes: needs "Authorization: Bearer <token>"
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = { id: payload.sub, username: payload.username };
    next();
  } catch {
    res.status(401).json({ error: 'Please log in.' });
  }
}
