import { Route, Routes, Link } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Catalog from './pages/Catalog.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="page">
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="*" element={<p className="empty">Page not found. <Link to="/">Go to the catalog</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
