import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api('GET', '/admin/categories').then(setCategories).catch(err => setError(err.message));
  }, []);
  useEffect(load, [load]);

  async function run(action) {
    setError('');
    try { await action(); load(); } catch (err) { setError(err.message); }
  }

  const add = e => { e.preventDefault(); run(async () => { await api('POST', '/admin/categories', { name }); setName(''); }); };
  const save = id => run(async () => { await api('PUT', `/admin/categories/${id}`, { name: editName }); setEditId(null); });
  const remove = c => window.confirm(`Delete the category "${c.name}"?`) && run(() => api('DELETE', `/admin/categories/${c._id}`));

  return (
    <>
      <div className="page-head"><h1>Categories</h1></div>
      <form className="toolbar-row" onSubmit={add}>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="New category name" aria-label="New category name" maxLength={40} />
        <button className="btn">Add category</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}

      <ul className="cat-list">
        {categories.map(c => (
          <li key={c._id}>
            {editId === c._id ? (
              <>
                <input value={editName} onChange={e => setEditName(e.target.value)} aria-label="Category name" maxLength={40} />
                <button className="link" onClick={() => save(c._id)}>Save</button>
                <button className="link" onClick={() => setEditId(null)}>Cancel</button>
              </>
            ) : (
              <>
                <span className="cat-name">{c.name} <span className="muted">/{c.slug}</span></span>
                <span className="muted">{c.count} post{c.count === 1 ? '' : 's'}</span>
                <button className="link" onClick={() => { setEditId(c._id); setEditName(c.name); }}>Rename</button>
                <button className="link danger" onClick={() => remove(c)}>Delete</button>
              </>
            )}
          </li>
        ))}
        {categories.length === 0 && <li className="muted">No categories yet. Add your first one above.</li>}
      </ul>
    </>
  );
}
