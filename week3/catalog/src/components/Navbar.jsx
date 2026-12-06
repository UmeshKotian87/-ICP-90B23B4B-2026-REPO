import { Link, NavLink } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';

export default function Navbar() {
  const { count } = useCart();
  return (
    <header className="navbar">
      <Link to="/" className="brand">Aurum Store</Link>
      <nav>
        <NavLink to="/" end>Catalog</NavLink>
        <NavLink to="/cart">Cart <span className="badge" aria-label={`${count} items in cart`}>{count}</span></NavLink>
      </nav>
    </header>
  );
}
