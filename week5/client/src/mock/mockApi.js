// Demo only: a tiny in-browser version of the REST API, so the hosted demo works without a server.
// It follows the same routes and rules as the Express server and saves data in localStorage.
const KEY = 'blogdemo.v1';
const delay = ms => new Promise(r => setTimeout(r, ms));
const fail = (status, message) => Object.assign(new Error(message), { status });

const slugify = s => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
const textOf = html => String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const minutes = html => Math.max(1, Math.round(textOf(html).split(' ').filter(Boolean).length / 200));
const newId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ago = days => new Date(Date.now() - days * 86400000).toISOString();

function seed() {
  const cats = ['Web Development', 'Career', 'Tutorials'].map(name => ({ _id: newId(), name, slug: slugify(name) }));
  const c = n => cats.find(x => x.name === n)._id;
  const post = (title, cat, html, status, days, views) => ({
    _id: newId(), title, slug: slugify(title), content: html, excerpt: textOf(html).slice(0, 140),
    category: c(cat), status, readingTime: minutes(html), views,
    publishedAt: status === 'published' ? ago(days) : null, createdAt: ago(days), updatedAt: ago(days),
  });
  return {
    categories: cats,
    posts: [
      post('Why I started building in public', 'Career', '<p>Sharing progress early has helped me learn faster and meet other developers.</p><h2>What I share</h2><ul><li>Small wins every week</li><li>Mistakes and how I fixed them</li><li>Links to the code</li></ul><p>Start small. A short note about what you built today is enough.</p>', 'published', 0, 10),
      post('A beginner guide to REST APIs', 'Tutorials', '<p>A REST API lets a frontend ask a server for data using simple URLs.</p><h2>The four main actions</h2><ol><li><strong>GET</strong> reads data</li><li><strong>POST</strong> creates data</li><li><strong>PUT</strong> updates data</li><li><strong>DELETE</strong> removes data</li></ol><blockquote>Design the URLs first, then write the code.</blockquote>', 'published', 1, 17),
      post('React state in plain words', 'Web Development', '<p>State is data that changes over time and makes the screen update.</p><h2>Two rules</h2><p>Never change state directly, and keep it as small as you can. Use <code>useState</code> for simple values and <code>useReducer</code> when many actions change the same data.</p>', 'published', 2, 24),
      post('Draft: my 6-week internship plan', 'Career', '<p>This post is still a draft, so only the admin dashboard shows it.</p>', 'draft', 3, 0),
    ],
  };
}

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d) return d;
  } catch { /* fall through */ }
  const d = seed();
  save(d);
  return d;
}
function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ } }

function uniqueSlug(list, base, exceptId) {
  const root = slugify(base);
  let slug = root, n = 1;
  while (list.some(x => x.slug === slug && x._id !== exceptId)) slug = `${root}-${++n}`;
  return slug;
}

const shape = (p, d, withContent) => {
  const { content, category, ...rest } = p;
  const cat = d.categories.find(c => c._id === category);
  return { ...rest, category: cat ? { _id: cat._id, name: cat.name, slug: cat.slug } : null, author: { username: 'admin' }, ...(withContent ? { content } : {}) };
};

function list(d, q, publicOnly) {
  const page = Math.max(1, parseInt(q.get('page')) || 1);
  const limit = Math.min(publicOnly ? 20 : 50, Math.max(1, parseInt(q.get('limit')) || (publicOnly ? 6 : 10)));
  let posts = d.posts.filter(p => (publicOnly ? p.status === 'published' : !q.get('status') || p.status === q.get('status')));
  const cat = q.get('category') && d.categories.find(c => c.slug === q.get('category'));
  if (q.get('category')) posts = cat ? posts.filter(p => p.category === cat._id) : [];
  const term = (q.get('q') || '').toLowerCase();
  if (term) posts = posts.filter(p => p.title.toLowerCase().includes(term) || (publicOnly && p.excerpt.toLowerCase().includes(term)));
  posts.sort((a, b) => new Date(b[publicOnly ? 'publishedAt' : 'updatedAt']) - new Date(a[publicOnly ? 'publishedAt' : 'updatedAt']));
  const total = posts.length;
  return { posts: posts.slice((page - 1) * limit, page * limit).map(p => shape(p, d, false)), page, pages: Math.max(1, Math.ceil(total / limit)), total };
}

function parsePost(body, d) {
  const title = String(body.title || '').trim();
  if (title.length < 3 || title.length > 120) throw fail(400, 'Title must be 3 to 120 characters.');
  if (!textOf(body.content)) throw fail(400, 'Write some content before saving.');
  if (!d.categories.some(c => c._id === body.category)) throw fail(400, 'Choose a category.');
  const excerpt = String(body.excerpt || '').trim() || textOf(body.content).slice(0, 160);
  if (excerpt.length > 300) throw fail(400, 'Excerpt must be 300 characters or fewer.');
  return { title, content: body.content, category: body.category, excerpt, status: body.status === 'published' ? 'published' : 'draft', readingTime: minutes(body.content) };
}

const withCounts = (d, all) => d.categories.map(c => ({ ...c, count: d.posts.filter(p => p.category === c._id && (all || p.status === 'published')).length })).sort((a, b) => a.name.localeCompare(b.name));

export async function mockRequest(method, fullPath, body = {}) {
  await delay(80);
  const [path, query] = fullPath.split('?');
  const q = new URLSearchParams(query || '');
  const d = load();
  let m;

  if (path === '/auth/status') return { setupRequired: false };
  if (path === '/auth/login' && method === 'POST') {
    if (body.username?.toLowerCase() === 'admin' && body.password === 'admin123') return { token: 'demo-token', user: { id: 'u1', username: 'admin' } };
    throw fail(401, 'Wrong username or password.');
  }

  if (path.startsWith('/admin')) {
    let token = null;
    try { token = localStorage.getItem('blog.token'); } catch { /* ignore */ }
    if (token !== 'demo-token') throw fail(401, 'Please log in.');
  }

  // ----- public -----
  if (path === '/categories' && method === 'GET') return withCounts(d, false);
  if (path === '/posts' && method === 'GET') return list(d, q, true);
  if ((m = path.match(/^\/posts\/([^/]+)$/)) && method === 'GET') {
    const p = d.posts.find(x => x.slug === m[1] && x.status === 'published');
    if (!p) throw fail(404, 'Post not found.');
    p.views += 1; save(d);
    return shape(p, d, true);
  }

  // ----- admin: stats and posts -----
  if (path === '/admin/stats') {
    const published = d.posts.filter(p => p.status === 'published').length;
    return { total: d.posts.length, published, drafts: d.posts.length - published, categories: d.categories.length, views: d.posts.reduce((s, p) => s + p.views, 0) };
  }
  if (path === '/admin/posts' && method === 'GET') return list(d, q, false);
  if (path === '/admin/posts' && method === 'POST') {
    const data = parsePost(body, d);
    const now = new Date().toISOString();
    const p = { _id: newId(), ...data, slug: uniqueSlug(d.posts, data.title), views: 0, publishedAt: data.status === 'published' ? now : null, createdAt: now, updatedAt: now };
    d.posts.push(p); save(d);
    return p;
  }
  if ((m = path.match(/^\/admin\/posts\/([^/]+)$/))) {
    const p = d.posts.find(x => x._id === m[1]);
    if (!p) throw fail(404, 'Post not found.');
    if (method === 'GET') return p;
    if (method === 'PUT') {
      const data = parsePost(body, d);
      Object.assign(p, data, { updatedAt: new Date().toISOString() });
      if (data.status === 'published' && !p.publishedAt) p.publishedAt = new Date().toISOString();
      if (data.status === 'draft') p.publishedAt = null;
      save(d);
      return p;
    }
    if (method === 'DELETE') { d.posts = d.posts.filter(x => x._id !== p._id); save(d); return { ok: true }; }
  }

  // ----- admin: categories -----
  const catName = () => {
    const name = String(body.name || '').trim();
    if (name.length < 2 || name.length > 40) throw fail(400, 'Category name must be 2 to 40 characters.');
    return name;
  };
  if (path === '/admin/categories' && method === 'GET') return withCounts(d, true);
  if (path === '/admin/categories' && method === 'POST') {
    const name = catName();
    if (d.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) throw fail(409, 'That category already exists.');
    const c = { _id: newId(), name, slug: uniqueSlug(d.categories, name) };
    d.categories.push(c); save(d);
    return c;
  }
  if ((m = path.match(/^\/admin\/categories\/([^/]+)$/))) {
    const c = d.categories.find(x => x._id === m[1]);
    if (!c) throw fail(404, 'Category not found.');
    if (method === 'PUT') {
      const name = catName();
      if (d.categories.some(x => x._id !== c._id && x.name.toLowerCase() === name.toLowerCase())) throw fail(409, 'That category already exists.');
      c.name = name; c.slug = uniqueSlug(d.categories, name, c._id); save(d);
      return c;
    }
    if (method === 'DELETE') {
      if (d.posts.some(p => p.category === c._id)) throw fail(409, 'This category still has posts. Move or delete them first.');
      d.categories = d.categories.filter(x => x._id !== c._id); save(d);
      return { ok: true };
    }
  }
  throw fail(404, 'Not found.');
}
