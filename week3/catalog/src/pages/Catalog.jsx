import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProducts, DEMO } from '../api/products.js';
import ProductCard from '../components/ProductCard.jsx';

export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const category = params.get('category') || 'all';
  const [sort, setSort] = useState('default');
  const [state, setState] = useState({ loading: true, products: [], offline: false });

  useEffect(() => {
    let active = true;
    getProducts().then(r => active && setState({ loading: false, ...r }));
    return () => { active = false; };
  }, []);

  // Search and category live in the URL, so a filtered view can be shared or reloaded
  function updateParam(key, value) {
    const next = new URLSearchParams(params);
    if (value && value !== 'all') next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  }

  const categories = useMemo(() => [...new Set(state.products.map(p => p.category))].sort(), [state.products]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.products.filter(p =>
      (category === 'all' || p.category === category) &&
      (!q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
    );
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [state.products, query, category, sort]);

  return (
    <section>
      <h1>Catalog</h1>
      {state.offline && (
        <p className="notice">
          {DEMO
            ? 'Demo mode: showing sample products. The source code loads live data from the DummyJSON REST API.'
            : 'Could not reach the product API, so sample products are shown instead.'}
        </p>
      )}

      <div className="filters">
        <input type="search" value={query} onChange={e => updateParam('q', e.target.value)} placeholder="Search products" aria-label="Search products" />
        <select value={category} onChange={e => updateParam('category', e.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map(c => <option key={c} value={c}>{c.replace(/-/g, ' ')}</option>)}
        </select>
        <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort products">
          <option value="default">Featured</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="rating">Top rated</option>
        </select>
      </div>

      {state.loading ? (
        <p className="empty" role="status">Loading products...</p>
      ) : visible.length === 0 ? (
        <p className="empty">No products match your search. Try another word or category.</p>
      ) : (
        <>
          <p className="result-count">{visible.length} product{visible.length === 1 ? '' : 's'}</p>
          <div className="grid">{visible.map(p => <ProductCard key={p.id} product={p} />)}</div>
        </>
      )}
    </section>
  );
}
