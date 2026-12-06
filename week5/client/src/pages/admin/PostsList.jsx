import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api.js';
import { formatDate } from '../../format.js';
import Pagination from '../../components/Pagination.jsx';

export default function PostsList() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ posts: [], pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    api('GET', `/admin/posts?${qs({ status, q, page, limit: 10 })}`)
      .then(res => { setData(res); setError(''); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [status, q, page]);

  useEffect(load, [load]);

  async function remove(post) {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    try { await api('DELETE', `/admin/posts/${post._id}`); load(); } catch (err) { setError(err.message); }
  }

  // Publish or unpublish without opening the editor
  async function toggle(post) {
    try {
      const full = await api('GET', `/admin/posts/${post._id}`);
      await api('PUT', `/admin/posts/${post._id}`, { ...full, status: full.status === 'published' ? 'draft' : 'published' });
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <>
      <div className="page-head">
        <h1>All posts</h1>
        <Link className="btn" to="/admin/posts/new">New post</Link>
      </div>

      <form className="toolbar-row" onSubmit={e => { e.preventDefault(); setPage(1); setQ(search.trim()); }}>
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title" aria-label="Search by title" />
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>
        <button className="btn ghost">Search</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {loading ? <p className="empty" role="status">Loading...</p> : data.posts.length === 0 ? (
        <p className="empty">No posts match.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Updated</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.posts.map(p => (
                <tr key={p._id}>
                  <td data-label="Title"><Link to={`/admin/posts/${p._id}/edit`}>{p.title}</Link></td>
                  <td data-label="Category">{p.category?.name}</td>
                  <td data-label="Status"><span className={`badge ${p.status}`}>{p.status}</span></td>
                  <td data-label="Updated">{formatDate(p.updatedAt)}</td>
                  <td className="actions">
                    <Link className="link" to={`/admin/posts/${p._id}/edit`}>Edit</Link>
                    <button className="link" onClick={() => toggle(p)}>{p.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                    <button className="link danger" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={data.page} pages={data.pages} onChange={setPage} />
    </>
  );
}
