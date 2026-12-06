import { Router } from 'express';
import Post from '../models/Post.js';
import Category from '../models/Category.js';
import { escapeRegex, wrap } from '../utils.js';

const router = Router();

// GET /api/categories : every category with its number of published posts
router.get('/categories', wrap(async (_req, res) => {
  const counts = await Post.aggregate([{ $match: { status: 'published' } }, { $group: { _id: '$category', count: { $sum: 1 } } }]);
  const byId = new Map(counts.map(c => [c._id.toString(), c.count]));
  const categories = await Category.find().sort('name').lean();
  res.json(categories.map(c => ({ ...c, count: byId.get(c._id.toString()) || 0 })));
}));

// GET /api/posts?q=&category=slug&page=&limit= : published posts only, no body text
router.get('/posts', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 6));
  const filter = { status: 'published' };

  if (req.query.category) {
    const cat = await Category.findOne({ slug: String(req.query.category) });
    if (!cat) return res.json({ posts: [], page, pages: 1, total: 0 });
    filter.category = cat._id;
  }
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).slice(0, 60)), 'i');
    filter.$or = [{ title: rx }, { excerpt: rx }];
  }

  const total = await Post.countDocuments(filter);
  const posts = await Post.find(filter)
    .select('-content')
    .sort('-publishedAt')
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('category', 'name slug')
    .populate('author', 'username')
    .lean();
  res.json({ posts, page, pages: Math.max(1, Math.ceil(total / limit)), total });
}));

// GET /api/posts/:slug : one published post (counts a view)
router.get('/posts/:slug', wrap(async (req, res) => {
  const post = await Post.findOneAndUpdate(
    { slug: req.params.slug, status: 'published' },
    { $inc: { views: 1 } },
    { new: true }
  )
    .populate('category', 'name slug')
    .populate('author', 'username')
    .lean();
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  res.json(post);
}));

export default router;
