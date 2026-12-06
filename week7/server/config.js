import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 3000;

export const config = {
  root,
  port,
  baseUrl: (process.env.BASE_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  dbPath: path.resolve(root, process.env.DB_PATH || 'data/shortener.db'),
  secret: process.env.SECRET || 'dev-secret-change-me',
  trustProxy: process.env.TRUST_PROXY === 'true',
  rateLimitPerMinute: Number(process.env.RATE_LIMIT_PER_MINUTE) || 30,
};
