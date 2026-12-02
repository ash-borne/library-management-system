import { createContext, useContext, useState } from 'react';

const STORAGE_KEY = 'auth';
const AuthContext = createContext(null);

// Reads the saved session from localStorage, dropping it if the JWT has expired
function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved?.token) return null;

    // The middle part of a JWT is base64url-encoded JSON with an `exp` time
    const base64 = saved.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(base64));
    if (exp * 1000 <= Date.now()) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  // Called with the { access_token, user } reply from /auth/login or /auth/register
  function login({ access_token, user }) {
    const next = { token: access_token, user };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }

  const value = {
    token: session?.token ?? null,
    user: session?.user ?? null,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
