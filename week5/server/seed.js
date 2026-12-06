import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config } from './config.js';
import User from './models/User.js';
import Category from './models/Category.js';
import Post from './models/Post.js';
import { slugify, textOf, readingTime } from './utils.js';

// Adds an admin, categories and sample posts. Safe to run again: it only fills what is empty.
await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 }).catch(err => {
  console.error(`Could not connect to MongoDB at ${config.mongoUri}. Is it running?\n${err.message}`);
  process.exit(1);
});

let admin = await User.findOne();
if (!admin) {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  admin = await User.create({ username, passwordHash: await bcrypt.hash(password, 10) });
  console.log(`Created admin "${username}" (password: ${password}). Change it before deploying.`);
}

if ((await Category.countDocuments()) === 0) {
  await Category.insertMany(['Web Development', 'Career', 'Tutorials'].map(name => ({ name, slug: slugify(name) })));
  console.log('Created 3 categories.');
}

if ((await Post.countDocuments()) === 0) {
  const cat = async name => (await Category.findOne({ name }))._id;
  const samples = [
    ['Why I started building in public', 'Career',
      '<p>Sharing progress early has helped me learn faster and meet other developers.</p><h2>What I share</h2><ul><li>Small wins every week</li><li>Mistakes and how I fixed them</li><li>Links to the code</li></ul><p>Start small. A short note about what you built today is enough.</p>'],
    ['A beginner guide to REST APIs', 'Tutorials',
      '<p>A REST API lets a frontend ask a server for data using simple URLs.</p><h2>The four main actions</h2><ol><li><strong>GET</strong> reads data</li><li><strong>POST</strong> creates data</li><li><strong>PUT</strong> updates data</li><li><strong>DELETE</strong> removes data</li></ol><blockquote>Design the URLs first, then write the code.</blockquote>'],
    ['React state in plain words', 'Web Development',
      '<p>State is data that changes over time and makes the screen update.</p><h2>Two rules</h2><p>Never change state directly, and keep it as small as you can. Use <code>useState</code> for simple values and <code>useReducer</code> when many actions change the same data.</p>'],
    ['Draft: my 6-week internship plan', 'Career',
      '<p>This post is still a draft, so only the admin dashboard shows it.</p>'],
  ];
  for (const [i, [title, category, content]] of samples.entries()) {
    const published = i < 3;
    await Post.create({
      title, slug: slugify(title), content, category: await cat(category), author: admin._id,
      excerpt: textOf(content).slice(0, 140), readingTime: readingTime(content),
      status: published ? 'published' : 'draft',
      publishedAt: published ? new Date(Date.now() - i * 86400000) : null,
      views: published ? 10 + i * 7 : 0,
    });
  }
  console.log('Created 4 sample posts (3 published, 1 draft).');
}

await mongoose.disconnect();
console.log('Seed complete.');
