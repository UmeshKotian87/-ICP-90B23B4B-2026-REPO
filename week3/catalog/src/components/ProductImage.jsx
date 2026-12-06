import { useState } from 'react';

// Shows the product photo, or an emoji tile if there is no image or it fails to load.
export default function ProductImage({ product, className = '' }) {
  const [failed, setFailed] = useState(false);
  if (product.image && !failed) {
    return <img className={className} src={product.image} alt={product.title} loading="lazy" onError={() => setFailed(true)} />;
  }
  return <div className={`img-fallback ${className}`} role="img" aria-label={product.title}>{product.emoji}</div>;
}
