import { Link, NavLink, Outlet } from 'react-router-dom';

export default function PublicLayout() {
  return (
    <div className="site">
      <header className="site-header">
        <Link to="/" className="brand">Inkwell</Link>
        <nav>
          <NavLink to="/" end>Blog</NavLink>
          <NavLink to="/admin">Admin</NavLink>
        </nav>
      </header>
      <main className="container"><Outlet /></main>
      <footer className="site-footer">
        <p>Inkwell: a blog platform built with the MERN stack.</p>
      </footer>
    </div>
  );
}
