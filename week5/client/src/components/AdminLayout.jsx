import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    signOut();
    navigate('/admin/login');
  }

  return (
    <div className="admin">
      <aside className="admin-side">
        <Link to="/admin" className="brand">Inkwell CMS</Link>
        <nav>
          <NavLink to="/admin" end>Dashboard</NavLink>
          <NavLink to="/admin/posts" end>All posts</NavLink>
          <NavLink to="/admin/posts/new">New post</NavLink>
          <NavLink to="/admin/categories">Categories</NavLink>
          <Link to="/">View site</Link>
        </nav>
        <div className="admin-user">
          <span>Signed in as <strong>{user?.username}</strong></span>
          <button className="link" onClick={handleLogout}>Log out</button>
        </div>
      </aside>
      <section className="admin-main"><Outlet /></section>
    </div>
  );
}
