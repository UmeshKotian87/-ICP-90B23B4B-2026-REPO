const express = require('express'), multer = require('multer'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me', PORT = process.env.PORT || 3000;
const DB = path.join(__dirname, 'data', 'db.json'), UP = path.join(__dirname, 'uploads');
fs.mkdirSync(UP, { recursive: true }); fs.mkdirSync(path.dirname(DB), { recursive: true });

// ---- JSON file storage (swap for MongoDB/PostgreSQL in production) ----
let db = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB)) : null;
const save = () => fs.writeFileSync(DB, JSON.stringify(db, null, 2));
const uid = () => crypto.randomUUID();
const ago = h => new Date(Date.now() - h * 3600e3).toISOString();

if (!db) { // demo data (password for all: demo1234)
  const mk = (username, name, bio) => ({ id: uid(), username, name, email: username + '@demo.com', bio, avatar: '', password: bcrypt.hashSync('demo1234', 8), following: [], createdAt: ago(100) });
  const [a, b, c, d] = [mk('alice', 'Alice Rao', 'Frontend dev & coffee lover ☕'), mk('bob', 'Bob Shetty', 'Backend engineer. Node all day.'), mk('carol', 'Carol Dsouza', 'Designer. Sketching ideas daily.'), mk('dave', 'Dave Kumar', 'Photographer & traveller 📷')];
  a.following = [b.id, c.id]; b.following = [a.id]; c.following = [a.id, b.id, d.id];
  db = { users: [a, b, c, d], posts: [], comments: [] };
  [[b, 'Just shipped my first Express REST API! 🚀', 2, [a.id, c.id]], [c, 'Minimal UI beats a cluttered UI. Always.', 5, [a.id]], [d, 'Sunset by the sea today 🌅', 1, []],
   [a, 'Learning React hooks. useEffect finally clicked!', 8, [b.id, c.id, d.id]], [b, 'Tip: read the whole error message before googling it.', 30, [a.id, c.id, d.id]]]
    .forEach(([u, text, h, likes]) => db.posts.push({ id: uid(), userId: u.id, text, image: '', likes, createdAt: ago(h) }));
  db.comments.push({ id: uid(), postId: db.posts[0].id, userId: a.id, text: 'Congrats! Share the repo 👏', createdAt: ago(1) },
                   { id: uid(), postId: db.posts[3].id, userId: b.id, text: 'Hooks are great once they click.', createdAt: ago(6) });
  save();
}

// ---- uploads: images only, max 3MB, random filenames ----
const upload = multer({
  storage: multer.diskStorage({ destination: UP, filename: (r, f, cb) => cb(null, uid() + path.extname(f.originalname).toLowerCase()) }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (r, f, cb) => ['.png', '.jpg', '.jpeg', '.gif', '.webp'].includes(path.extname(f.originalname).toLowerCase()) ? cb(null, true) : cb(new Error('Only PNG, JPG, GIF or WEBP images are allowed')),
});
const rm = f => f && f.startsWith('/uploads/') && fs.unlink(path.join(UP, path.basename(f)), () => { });

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UP));

const sign = u => jwt.sign({ id: u.id }, SECRET, { expiresIn: '7d' });
const pub = u => ({ id: u.id, username: u.username, name: u.name, bio: u.bio, avatar: u.avatar });
const auth = (req, res, next) => {
  try {
    req.user = db.users.find(u => u.id === jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET).id);
    if (!req.user) throw 0; next();
  } catch { res.status(401).json({ error: 'Please log in' }); }
};
const followers = id => db.users.filter(u => u.following.includes(id)).length;
const counts = u => ({ posts: db.posts.filter(p => p.userId === u.id).length, followers: followers(u.id), following: u.following.length });
const postView = (p, me) => ({
  id: p.id, text: p.text, image: p.image, createdAt: p.createdAt, author: pub(db.users.find(u => u.id === p.userId)),
  likes: p.likes.length, liked: p.likes.includes(me.id), comments: db.comments.filter(c => c.postId === p.id).length,
});

// ---- auth ----
app.post('/api/register', (req, res) => {
  const { name, password } = req.body, email = String(req.body.email || '').trim(), username = String(req.body.username || '').trim().toLowerCase();
  if (!name || !email || !password || password.length < 6) return res.status(400).json({ error: 'Name, email and a 6+ character password are required' });
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: 'Username: 3-20 letters, numbers or underscore' });
  if (db.users.some(u => u.username === username || u.email === email.toLowerCase())) return res.status(409).json({ error: 'Username or email already taken' });
  const u = { id: uid(), username, name, email: email.toLowerCase(), bio: '', avatar: '', password: bcrypt.hashSync(password, 10), following: [], createdAt: new Date().toISOString() };
  db.users.push(u); save(); res.json({ token: sign(u), user: pub(u) });
});
app.post('/api/login', (req, res) => {
  const id = String(req.body.email || '').trim().toLowerCase(), u = db.users.find(x => x.email === id || x.username === id);
  if (!u || !bcrypt.compareSync(req.body.password || '', u.password)) return res.status(401).json({ error: 'Invalid credentials' });
  res.json({ token: sign(u), user: pub(u) });
});

// ---- profile ----
app.get('/api/me', auth, (req, res) => res.json({ ...pub(req.user), ...counts(req.user),
  likesReceived: db.posts.filter(p => p.userId === req.user.id).reduce((s, p) => s + p.likes.length, 0) }));
app.put('/api/me', auth, upload.single('avatar'), (req, res) => {
  const { name, bio } = req.body;
  if (!name || !name.trim()) { req.file && rm('/uploads/' + req.file.filename); return res.status(400).json({ error: 'Name is required' }); }
  req.user.name = name.trim(); req.user.bio = (bio || '').slice(0, 160);
  if (req.file) { rm(req.user.avatar); req.user.avatar = '/uploads/' + req.file.filename; }
  save(); res.json(pub(req.user));
});
app.get('/api/users', auth, (req, res) => {
  const q = (req.query.q || '').toLowerCase(); if (!q) return res.json([]);
  res.json(db.users.filter(u => u.id !== req.user.id && (u.username.includes(q) || u.name.toLowerCase().includes(q))).slice(0, 8)
    .map(u => ({ ...pub(u), isFollowing: req.user.following.includes(u.id) })));
});
app.get('/api/suggestions', auth, (req, res) =>
  res.json(db.users.filter(u => u.id !== req.user.id && !req.user.following.includes(u.id))
    .sort((a, b) => followers(b.id) - followers(a.id)).slice(0, 5).map(u => ({ ...pub(u), isFollowing: false }))));
app.get('/api/users/:username', auth, (req, res) => {
  const u = db.users.find(x => x.username === req.params.username);
  if (!u) return res.status(404).json({ error: 'User not found' });
  res.json({ user: { ...pub(u), ...counts(u), isMe: u.id === req.user.id, isFollowing: req.user.following.includes(u.id) },
    posts: db.posts.filter(p => p.userId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(p => postView(p, req.user)) });
});
app.post('/api/users/:username/follow', auth, (req, res) => {
  const u = db.users.find(x => x.username === req.params.username);
  if (!u || u.id === req.user.id) return res.status(400).json({ error: 'Cannot follow this user' });
  const i = req.user.following.indexOf(u.id);
  i >= 0 ? req.user.following.splice(i, 1) : req.user.following.push(u.id);
  save(); res.json({ following: i < 0 });
});

// ---- posts, likes, comments ----
app.post('/api/posts', auth, upload.single('image'), (req, res) => {
  const text = (req.body.text || '').trim();
  if (!text && !req.file) return res.status(400).json({ error: 'Write something or attach an image' });
  if (text.length > 500) { req.file && rm('/uploads/' + req.file.filename); return res.status(400).json({ error: 'Max 500 characters' }); }
  const p = { id: uid(), userId: req.user.id, text, image: req.file ? '/uploads/' + req.file.filename : '', likes: [], createdAt: new Date().toISOString() };
  db.posts.push(p); save(); res.json(postView(p, req.user));
});
app.delete('/api/posts/:id', auth, (req, res) => {
  const p = db.posts.find(x => x.id === req.params.id && x.userId === req.user.id);
  if (!p) return res.status(404).json({ error: 'Post not found' });
  rm(p.image); db.posts = db.posts.filter(x => x !== p); db.comments = db.comments.filter(c => c.postId !== p.id); save(); res.json({ ok: true });
});
app.post('/api/posts/:id/like', auth, (req, res) => {
  const p = db.posts.find(x => x.id === req.params.id); if (!p) return res.status(404).json({ error: 'Post not found' });
  const i = p.likes.indexOf(req.user.id); i >= 0 ? p.likes.splice(i, 1) : p.likes.push(req.user.id);
  save(); res.json({ liked: i < 0, likes: p.likes.length });
});
app.get('/api/posts/:id/comments', auth, (req, res) =>
  res.json(db.comments.filter(c => c.postId === req.params.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map(c => ({ id: c.id, text: c.text, createdAt: c.createdAt, author: pub(db.users.find(u => u.id === c.userId)) }))));
app.post('/api/posts/:id/comments', auth, (req, res) => {
  const text = (req.body.text || '').trim();
  if (!db.posts.some(p => p.id === req.params.id)) return res.status(404).json({ error: 'Post not found' });
  if (!text || text.length > 300) return res.status(400).json({ error: 'Comment must be 1-300 characters' });
  db.comments.push({ id: uid(), postId: req.params.id, userId: req.user.id, text, createdAt: new Date().toISOString() }); save(); res.json({ ok: true });
});

// ---- feed algorithm ----
// ranked ("For you"):  score = (1 + likes + 2*comments) / (hoursOld + 2)^1.5  x  3 if from you / people you follow
// Engagement raises a post, age decays it (gravity, like Hacker News), and people you follow get a boost.
app.get('/api/feed', auth, (req, res) => {
  const me = req.user, mode = req.query.mode || 'ranked', byDate = (a, b) => b.createdAt.localeCompare(a.createdAt);
  const mine = p => p.userId === me.id || me.following.includes(p.userId);
  let list;
  if (mode === 'following') list = db.posts.filter(mine).sort(byDate).map(p => postView(p, me));
  else if (mode === 'latest') list = [...db.posts].sort(byDate).map(p => postView(p, me));
  else list = db.posts.map(p => {
    const v = postView(p, me), hours = (Date.now() - new Date(p.createdAt)) / 3600e3;
    v.score = (1 + v.likes + 2 * v.comments) / Math.pow(hours + 2, 1.5) * (mine(p) ? 3 : 1);
    v.why = mine(p) ? (p.userId === me.id ? 'Your post' : 'From someone you follow') : 'Trending';
    return v;
  }).sort((a, b) => b.score - a.score);
  res.json(list.slice(0, 50));
});

app.use((err, req, res, next) => res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 3MB' : err.message }));
app.listen(PORT, () => console.log(`Social dashboard running at http://localhost:${PORT}`))
  .on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Try: PORT=4000 npm start` : e.message); process.exit(1); });
