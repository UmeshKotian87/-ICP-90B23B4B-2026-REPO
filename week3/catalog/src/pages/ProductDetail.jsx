import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProduct } from '../api/products.js';
import ProductImage from '../components/ProductImage.jsx';
import { useCart, money, MAX_QTY } from '../context/CartContext.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [state, setState] = useState({ loading: true, product: null });
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    setState({ loading: true, product: null });
    setQty(1);
    getProduct(id).then(r => active && setState({ loading: false, product: r.product }));
    return () => { active = false; };
  }, [id]);

  if (state.loading) return <p className="empty" role="status">Loading product...</p>;
  if (!state.product) {
    return <p className="empty">Product not found. <Link to="/">Back to catalog</Link></p>;
  }

  const p = state.product;
  function handleAdd() {
    addItem(p, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <section className="detail">
      <Link to="/" className="back">Back to catalog</Link>
      <div className="detail-grid">
        <ProductImage product={p} className="detail-img" />
        <div className="detail-info">
          <span className="category">{p.category.replace(/-/g, ' ')}</span>
          <h1>{p.title}</h1>
          <p className="rating">★ {p.rating.toFixed(1)}{p.brand && <span> by {p.brand}</span>}</p>
          <p className="price">{money(p.price)}</p>
          <p>{p.description}</p>
          {p.stock !== null && <p className="stock">{p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</p>}
          <div className="buy-row">
            <label>Quantity
              <select value={qty} onChange={e => setQty(Number(e.target.value))}>
                {Array.from({ length: MAX_QTY }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <button className="btn" onClick={handleAdd} disabled={p.stock === 0}>Add to cart</button>
          </div>
          <p className="added" role="status">{added ? 'Added to your cart.' : ''}</p>
        </div>
      </div>
    </section>
  );
}
