import { Link } from 'react-router-dom';

export default function NotFound() {
  return <p className="empty">Page not found. <Link to="/">Back to the blog</Link></p>;
}
