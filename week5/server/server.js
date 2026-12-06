import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config.js';

try {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log(`Connected to MongoDB: ${config.mongoUri}`);
} catch (err) {
  console.error(`\nCould not connect to MongoDB at ${config.mongoUri}`);
  console.error('Make sure MongoDB is installed and running on your computer (see README, step 1).\n');
  console.error(err.message);
  process.exit(1);
}

app.listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));
