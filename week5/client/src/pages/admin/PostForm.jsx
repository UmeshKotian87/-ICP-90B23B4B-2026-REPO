import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { isEmptyHtml } from '../../format.js';
import RichEditor from '../../components/RichEditor.jsx';

export default function PostForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({ title: '', category: '', excerpt: '', status: 'draft', content: '' });
  const [categories, setCategories] = useState([]);
  const [loaded, setLoaded] = useState(false); // the editor mounts only after the post is loaded
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cats = await api('GET', '/admin/categories');
        const post = editing ? await api('GET', `/admin/posts/${id}`) : null;
        if (!active) return;
        setCategories(cats);
        if (post) setForm({ title: post.title, category: post.category, excerpt: post.excerpt || '', status: post.status, content: post.content });
        else if (cats[0]) setForm(f => ({ ...f, category: cats[0]._id }));
        setLoaded(true);
      } catch (err) {
        if (active) setError(err.message);
      }
    })();
    return () => { active = false; };
  }, [id, editing]);

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.title.trim().length < 3) return setError('Title must be at least 3 characters.');
    if (isEmptyHtml(form.content)) return setError('Write some content before saving.');
    if (!form.category) return setError('Choose a category. Create one first if the list is empty.');
    setSaving(true);
    try {
      await api(editing ? 'PUT' : 'POST', editing ? `/admin/posts/${id}` : '/admin/posts', form);
      navigate('/admin/posts');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (!loaded) return error ? <p className="error" role="alert">{error}</p> : <p className="empty" role="status">Loading...</p>;

  return (
    <form className="post-form" onSubmit={handleSubmit}>
      <div className="page-head">
        <h1>{editing ? 'Edit post' : 'New post'}</h1>
        <Link to="/admin/posts" className="muted">Cancel</Link>
      </div>

      <label>Title
        <input value={form.title} onChange={set('title')} maxLength={120} placeholder="A clear, specific title" />
      </label>

      <div className="two-col">
        <label>Category
          <select value={form.category} onChange={set('category')}>
            {categories.length === 0 && <option value="">No categories yet</option>}
            {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </label>
        <label>Status
          <select value={form.status} onChange={set('status')}>
            <option value="draft">Draft (hidden)</option>
            <option value="published">Published (public)</option>
          </select>
        </label>
      </div>

      <label>Excerpt <span className="muted">(optional, shown on the blog list; made from the text if empty)</span>
        <textarea rows="2" value={form.excerpt} onChange={set('excerpt')} maxLength={300} />
      </label>

      <div className="field">
        <span className="label">Content</span>
        <RichEditor value={form.content} onChange={html => setForm(f => ({ ...f, content: html }))} />
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Create post'}</button>
    </form>
  );
}
