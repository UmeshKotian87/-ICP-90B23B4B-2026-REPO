import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { formatDate } from '../../format.js';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('GET', '/admin/stats'), api('GET', '/admin/posts?limit=5')])
      .then(([s, p]) => { setStats(s); setRecent(p.posts); })
      .catch(err => setError(err.message));
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!stats) return <p className="empty" role="status">Loading...</p>;

  const cards = [['Total posts', stats.total], ['Published', stats.published], ['Drafts', stats.drafts], ['Categories', stats.categories], ['Total views', stats.views]];
  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link className="btn" to="/admin/posts/new">New post</Link>
      </div>
      <div className="stats">
        {cards.map(([label, value]) => (
          <div key={label} className="stat"><strong>{value}</strong><span>{label}</span></div>
        ))}
      </div>
      <h2>Recently updated</h2>
      <ul className="recent">
        {recent.map(p => (
          <li key={p._id}>
            <Link to={`/admin/posts/${p._id}/edit`}>{p.title}</Link>
            <span className={`badge ${p.status}`}>{p.status}</span>
            <span className="muted">{formatDate(p.updatedAt)}</span>
          </li>
        ))}
        {recent.length === 0 && <li className="muted">No posts yet.</li>}
      </ul>
    </>
  );
}
