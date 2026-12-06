import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { formatDate } from '../format.js';

export default function PostPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setPost(null);
    setError('');
    api('GET', `/posts/${slug}`)
      .then(p => { if (active) { setPost(p); document.title = `${p.title} | Inkwell`; } })
      .catch(err => active && setError(err.status === 404 ? 'This post does not exist.' : err.message));
    return () => { active = false; document.title = 'Inkwell | Blog'; };
  }, [slug]);

  if (error) return <p className="empty">{error} <Link to="/">Back to the blog</Link></p>;
  if (!post) return <p className="empty" role="status">Loading...</p>;

  return (
    <article className="article">
      <Link to="/" className="back">Back to the blog</Link>
      {post.category && <Link to={`/?category=${post.category.slug}`} className="tag">{post.category.name}</Link>}
      <h1>{post.title}</h1>
      <p className="meta">{formatDate(post.publishedAt)} · {post.readingTime} min read · by {post.author?.username} · {post.views} views</p>
      {/* The server removes every tag except safe formatting tags before saving */}
      <div className="prose" dangerouslySetInnerHTML={{ __html: post.content }} />
    </article>
  );
}
