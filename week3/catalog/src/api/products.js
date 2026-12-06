import { FALLBACK_PRODUCTS } from '../data/fallbackProducts.js';

const BASE = 'https://dummyjson.com';

// Set VITE_DEMO=1 (see .env.demo) to skip the network and use the sample data only.
export const DEMO = import.meta.env.VITE_DEMO === '1';

// Convert the API's shape into the one the UI uses, so the UI never depends on API field names.
function normalize(p) {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    category: p.category,
    price: p.price,
    rating: p.rating,
    image: p.thumbnail || '',
    stock: p.stock ?? null,
    brand: p.brand || '',
    emoji: '🛍️',
  };
}

async function request(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(BASE + path, { signal: controller.signal });
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// GET /products
export async function getProducts() {
  if (DEMO) return { products: FALLBACK_PRODUCTS, offline: true };
  try {
    const data = await request('/products?limit=100');
    return { products: data.products.map(normalize), offline: false };
  } catch {
    return { products: FALLBACK_PRODUCTS, offline: true };
  }
}

// GET /products/:id
export async function getProduct(id) {
  if (!DEMO) {
    try {
      return { product: normalize(await request(`/products/${id}`)), offline: false };
    } catch {
      /* fall through to sample data */
    }
  }
  const product = FALLBACK_PRODUCTS.find(p => String(p.id) === String(id)) || null;
  return { product, offline: true };
}
