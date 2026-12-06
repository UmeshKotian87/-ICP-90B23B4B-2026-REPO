export const DEMO = import.meta.env.VITE_DEMO === '1';
const BASE = import.meta.env.VITE_API_URL || '';

// Same rules as the server, so the demo shows the same validation messages
function demoAuth(path, { username, password }) {
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    throw new Error('Username must be 3 to 20 letters, numbers or underscores.');
  }
  if (password.length < 6) {
    throw new Error(path === 'login' ? 'Wrong username or password.' : 'Password must be at least 6 characters.');
  }
  return { token: 'demo-token', user: { id: `demo-${username}`, username } };
}

// POST /api/register or /api/login -> { token, user }
export async function authRequest(path, body) {
  if (DEMO) return demoAuth(path, body);
  const res = await fetch(`${BASE}/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}
