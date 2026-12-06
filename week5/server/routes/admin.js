import { Router } from 'express';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import Category from '../models/Category.js';
import { requireAuth } from '../middleware/auth.js';
import { cleanHtml, textOf, readingTime, slugify, uniqueSlug, escapeRegex, wrap } from '../utils.js';

const router = Router();
router.use(requireAuth); // everything below needs a valid login

const validId = id => mongoose.isValidObjectId(id);

/* ---------- Dashboard ---------- */
router.get('/stats', wrap(async (_req, res) => {
  const [total, published, categories, views] = await Promise.all([
    Post.countDocuments(),
    Post.countDocuments({ status: 'published' }),
    Category.countDocuments(),
    Post.aggregate([{ $group: { _id: null, views: { $sum: '$views' } } }]),
  ]);
  res.json({ total, published, drafts: total - published, categories, views: views[0]?.views || 0 });
}));

/* ---------- Posts ---------- */
// Checks the request body and returns clean data, or { error }
async function parsePost(body = {}) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (title.length < 3 || title.length > 120) return { error: 'Title must be 3 to 120 characters.' };

  const content = cleanHtml(body.content);
  if (!textOf(content)) return { error: 'Write some content before saving.' };

  if (!validId(body.category) || !(await Category.exists({ _id: body.category }))) {
    return { error: 'Choose a category.' };
  }
  const status = body.status === 'published' ? 'published' : 'draft';
  const excerpt = (typeof body.excerpt === 'string' && body.excerpt.trim()) || textOf(content).slice(0, 160);
  if (excerpt.length > 300) return { error: 'Excerpt must be 300 characters or fewer.' };

  return { data: { title, content, category: body.category, status, excerpt, readingTime: readingTime(content) } };
}

// GET /api/admin/posts?status=&q=&page=&limit= : drafts and published
router.get('/posts', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
  const filter = {};
  if (['draft', 'published'].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.q) filter.title = new RegExp(escapeRegex(String(req.query.q).slice(0, 60)), 'i');

  const total = await Post.countDocuments(filter);
  const posts = await Post.find(filter)
    .select('-content')
    .sort('-updatedAt')
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('category', 'name slug')
    .lean();
  res.json({ posts, page, pages: Math.max(1, Math.ceil(total / limit)), total });
}));

router.get('/posts/:id', wrap(async (req, res) => {
  const post = validId(req.params.id) ? await Post.findById(req.params.id).lean() : null;
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  res.json(post); // category stays an id so the edit form can preselect it
}));

router.post('/posts', wrap(async (req, res) => {
  const { data, error } = await parsePost(req.body);
  if (error) return res.status(400).json({ error });
  const post = await Post.create({
    ...data,
    slug: await uniqueSlug(Post, data.title),
    author: req.user.id,
    publishedAt: data.status === 'published' ? new Date() : null,
  });
  res.status(201).json(post);
}));

router.put('/posts/:id', wrap(async (req, res) => {
  const post = validId(req.params.id) ? await Post.findById(req.params.id) : null;
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  const { data, error } = await parsePost(req.body);
  if (error) return res.status(400).json({ error });

  Object.assign(post, data); // the slug is kept, so published links never break
  if (data.status === 'published' && !post.publishedAt) post.publishedAt = new Date();
  if (data.status === 'draft') post.publishedAt = null;
  await post.save();
  res.json(post);
}));

router.delete('/posts/:id', wrap(async (req, res) => {
  const post = validId(req.params.id) ? await Post.findByIdAndDelete(req.params.id) : null;
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  res.json({ ok: true });
}));

/* ---------- Categories ---------- */
router.get('/categories', wrap(async (_req, res) => {
  const counts = await Post.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const byId = new Map(counts.map(c => [c._id.toString(), c.count]));
  const categories = await Category.find().sort('name').lean();
  res.json(categories.map(c => ({ ...c, count: byId.get(c._id.toString()) || 0 })));
}));

function parseName(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  return name.length >= 2 && name.length <= 40 ? name : null;
}

router.post('/categories', wrap(async (req, res) => {
  const name = parseName(req.body);
  if (!name) return res.status(400).json({ error: 'Category name must be 2 to 40 characters.' });
  if (await Category.exists({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') })) {
    return res.status(409).json({ error: 'That category already exists.' });
  }
  res.status(201).json(await Category.create({ name, slug: await uniqueSlug(Category, name) }));
}));

router.put('/categories/:id', wrap(async (req, res) => {
  const name = parseName(req.body);
  if (!name) return res.status(400).json({ error: 'Category name must be 2 to 40 characters.' });
  const cat = validId(req.params.id) ? await Category.findById(req.params.id) : null;
  if (!cat) return res.status(404).json({ error: 'Category not found.' });
  const clash = await Category.exists({ _id: { $ne: cat._id }, name: new RegExp(`^${escapeRegex(name)}$`, 'i') });
  if (clash) return res.status(409).json({ error: 'That category already exists.' });
  cat.name = name;
  cat.slug = await uniqueSlug(Category, name, cat._id);
  res.json(await cat.save());
}));

router.delete('/categories/:id', wrap(async (req, res) => {
  const cat = validId(req.params.id) ? await Category.findById(req.params.id) : null;
  if (!cat) return res.status(404).json({ error: 'Category not found.' });
  if (await Post.exists({ category: cat._id })) {
    return res.status(409).json({ error: 'This category still has posts. Move or delete them first.' });
  }
  await cat.deleteOne();
  res.json({ ok: true });
}));

export default router;
