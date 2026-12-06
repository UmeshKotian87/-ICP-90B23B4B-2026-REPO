import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage.jsx';
import { useCart, money, MAX_QTY } from '../context/CartContext.jsx';

export default function Cart() {
  const { items, total, setQty, removeItem, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <section>
        <h1>Your cart</h1>
        <p className="empty">Your cart is empty. <Link to="/">Browse the catalog</Link></p>
      </section>
    );
  }

  return (
    <section>
      <h1>Your cart</h1>
      <ul className="cart-list">
        {items.map(i => (
          <li key={i.id} className="cart-row">
            <ProductImage product={i} className="cart-img" />
            <div className="cart-info">
              <Link to={`/product/${i.id}`}>{i.title}</Link>
              <span>{money(i.price)} each</span>
            </div>
            <div className="qty" role="group" aria-label={`Quantity for ${i.title}`}>
              <button onClick={() => setQty(i.id, i.qty - 1)} disabled={i.qty <= 1} aria-label="Decrease quantity">-</button>
              <span>{i.qty}</span>
              <button onClick={() => setQty(i.id, i.qty + 1)} disabled={i.qty >= MAX_QTY} aria-label="Increase quantity">+</button>
            </div>
            <strong className="line-total">{money(i.price * i.qty)}</strong>
            <button className="link" onClick={() => removeItem(i.id)}>Remove</button>
          </li>
        ))}
      </ul>
      <div className="summary">
        <button className="link" onClick={clearCart}>Clear cart</button>
        <p>Total <strong>{money(total)}</strong></p>
        <button className="btn" onClick={() => alert('This is a demo store, so checkout is not connected.')}>Checkout</button>
      </div>
    </section>
  );
}
