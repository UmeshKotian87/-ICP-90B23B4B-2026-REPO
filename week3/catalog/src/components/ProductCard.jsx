import { Link } from 'react-router-dom';
import ProductImage from './ProductImage.jsx';
import { useCart, money } from '../context/CartContext.jsx';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  return (
    <article className="card">
      <Link to={`/product/${product.id}`} className="card-media" aria-label={`View ${product.title}`}>
        <ProductImage product={product} />
      </Link>
      <div className="card-body">
        <span className="category">{product.category.replace(/-/g, ' ')}</span>
        <h3><Link to={`/product/${product.id}`}>{product.title}</Link></h3>
        <p className="rating" aria-label={`Rated ${product.rating} out of 5`}>★ {product.rating.toFixed(1)}</p>
        <div className="card-foot">
          <strong>{money(product.price)}</strong>
          <button className="btn small" onClick={() => addItem(product)}>Add to cart</button>
        </div>
      </div>
    </article>
  );
}
