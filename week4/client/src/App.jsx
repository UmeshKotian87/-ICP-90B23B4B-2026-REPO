import { useState } from 'react';
import AuthForm from './AuthForm.jsx';
import Chat from './Chat.jsx';

const KEY = 'chat.session';

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState(loadSession);

  function login(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
    setSession(data);
  }
  function logout() {
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    setSession(null);
  }

  return session ? <Chat session={session} onLogout={logout} /> : <AuthForm onAuth={login} />;
}
