import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const TOKEN_KEY = 'blog.token';
const USER_KEY = 'blog.user';

function load() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    return token ? { token, user: JSON.parse(localStorage.getItem(USER_KEY)) } : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(load);

  const signIn = useCallback(({ token, user }) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch { /* storage blocked */ }
    setAuth({ token, user });
  }, []);

  const signOut = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch { /* ignore */ }
    setAuth(null);
  }, []);

  // api.js fires this when the server says the token is no longer valid
  useEffect(() => {
    window.addEventListener('auth:expired', signOut);
    return () => window.removeEventListener('auth:expired', signOut);
  }, [signOut]);

  const value = useMemo(() => ({ user: auth?.user, isAuthed: Boolean(auth), signIn, signOut }), [auth, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
