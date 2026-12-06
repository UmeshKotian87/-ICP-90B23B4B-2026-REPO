import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, qs } from '../api.js';
import PostCard from '../components/PostCard.jsx';
import Pagination from '../components/Pagination.jsx';

export default function Home() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const page = Number(params.get('page')) || 1;

  const [search, setSearch] = useState(q);
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ posts: [], pages: 1, total: 0 });
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');

  useEffect(() => { api('GET', '/categories').then(setCategories).catch(() => {}); }, []);
  useEffect(() => setSearch(q), [q]);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    api('GET', `/posts?${qs({ q, category, page, limit: 6 })}`)
      .then(res => { if (active) { setData(res); setStatus('ready'); } })
      .catch(err => { if (active) { setError(err.message); setStatus('error'); } });
    return () => { active = false; };
  }, [q, category, page]);

  // Search, category and page live in the URL, so they survive a reload and can be shared
  function update(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  }

  return (
    <>
      <section className="intro">
        <h1>Stories and notes on building for the web</h1>
        <p>Tutorials, lessons and career notes from a developer in training.</p>
      </section>

      <form className="search" onSubmit={e => { e.preventDefault(); update({ q: search.trim(), page: '' }); }}>
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search posts" aria-label="Search posts" />
        <button className="btn">Search</button>
      </form>

      <div className="chips" role="group" aria-label="Categories">
        <button className={!category ? 'active' : ''} onClick={() => update({ category: '', page: '' })}>All</button>
        {categories.map(c => (
          <button key={c._id} className={category === c.slug ? 'active' : ''} onClick={() => update({ category: c.slug, page: '' })}>
            {c.name} ({c.count})
          </button>
        ))}
      </div>

      {status === 'loading' && <p className="empty" role="status">Loading posts...</p>}
      {status === 'error' && <p className="empty error" role="alert">{error}</p>}
      {status === 'ready' && data.posts.length === 0 && <p className="empty">No posts found.</p>}
      {status === 'ready' && data.posts.length > 0 && (
        <>
          <div className="grid">{data.posts.map(p => <PostCard key={p._id} post={p} />)}</div>
          <Pagination page={data.page} pages={data.pages} onChange={n => update({ page: n > 1 ? String(n) : '' })} />
        </>
      )}
    </>
  );
}
