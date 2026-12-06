import { Link } from 'react-router-dom';
import { formatDate } from '../format.js';

export default function PostCard({ post }) {
  return (
    <article className="post-card">
      {post.category && <Link to={`/?category=${post.category.slug}`} className="tag">{post.category.name}</Link>}
      <h2><Link to={`/post/${post.slug}`}>{post.title}</Link></h2>
      <p className="excerpt">{post.excerpt}</p>
      <p className="meta">{formatDate(post.publishedAt)} · {post.readingTime} min read · {post.author?.username}</p>
    </article>
  );
}
