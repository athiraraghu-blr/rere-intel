import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { login as apiLogin, register as apiRegister, logout as apiLogout } from '../api/auth.js';
import { onUnauthorized } from '../api/client.js';
import { readSession, clearSession } from '../lib/session.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSession());

  // If the server rejects the saved sign-in (expired or unknown token),
  // drop the session so the guard sends the visitor back to the login page.
  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      clearSession();
      setSession(null);
    });
    return unsubscribe;
  }, []);

  const signIn = useCallback(async (credentials, mode = 'login') => {
    const next = mode === 'register' ? await apiRegister(credentials) : await apiLogin(credentials);
    setSession(next);
    return next;
  }, []);

  const signOut = useCallback(() => {
    apiLogout();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || null,
      isSignedIn: Boolean(session),
      signIn,
      signOut,
    }),
    [session, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider');
  return context;
}

export default AuthProvider;
