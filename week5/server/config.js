import 'dotenv/config';

export const config = {
  port: process.env.PORT || 5000,
  // 127.0.0.1 (not "localhost") avoids IPv6 lookup problems on newer Node versions
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/blog_cms',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};
