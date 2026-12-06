import { mockRequest } from './mock/mockApi.js';

export const DEMO = import.meta.env.VITE_DEMO === '1';
const BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'blog.token';

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };

// Builds "a=1&b=2", leaving out empty values
export const qs = obj =>
  new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== '' && v != null)).toString();

// One function for every request: api('GET', '/posts?page=2'), api('POST', '/admin/posts', body)
export async function api(method, path, body) {
  if (DEMO) return mockRequest(method, path, body);

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is it running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && getToken()) window.dispatchEvent(new Event('auth:expired'));
    throw Object.assign(new Error(data.error || 'Request failed.'), { status: res.status });
  }
  return data;
}
