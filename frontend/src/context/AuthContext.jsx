import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { tokenStore } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setOrg(null);
  }, []);

  // On page load, restore the session from the saved token
  useEffect(() => {
    if (!tokenStore.get()) return;
    api
      .get('/auth/me')
      .then(({ data }) => setOrg(data.organization))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when any request returns 401
  useEffect(() => {
    window.addEventListener('auth:logout', logout);
    return () => window.removeEventListener('auth:logout', logout);
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    tokenStore.set(data.token);
    setOrg(data.organization);
  }, []);

  /** formData: FormData with name, email, phone, password, description, logo */
  const signup = useCallback(async (formData) => {
    const { data } = await api.post('/auth/signup', formData);
    tokenStore.set(data.token);
    setOrg(data.organization);
  }, []);

  const value = useMemo(() => ({ org, loading, login, signup, logout }), [org, loading, login, signup, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
