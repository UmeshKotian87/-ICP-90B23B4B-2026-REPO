import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, DEMO } from '../../api.js';
import { useAuth } from '../../auth.jsx';

export default function Login() {
  const { isAuthed, signIn } = useAuth();
  const navigate = useNavigate();
  const [setup, setSetup] = useState(false); // true on a fresh install: create the first admin
  const [username, setUsername] = useState(DEMO ? 'admin' : '');
  const [password, setPassword] = useState(DEMO ? 'admin123' : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api('GET', '/auth/status').then(r => setSetup(r.setupRequired)).catch(err => setError(err.message)); }, []);

  if (isAuthed) return <Navigate to="/admin" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      signIn(await api('POST', setup ? '/auth/register' : '/auth/login', { username: username.trim(), password }));
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>{setup ? 'Create the admin account' : 'Admin login'}</h1>
        {setup && <p className="muted">First time here? This account becomes the site admin. Registration closes afterwards.</p>}
        {DEMO && <p className="notice">Demo login is filled in: admin / admin123.</p>}
        <label>Username
          <input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label>Password
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={setup ? 'new-password' : 'current-password'} required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Please wait...' : setup ? 'Create account' : 'Log in'}</button>
        <Link to="/" className="muted">Back to the blog</Link>
      </form>
    </main>
  );
}
