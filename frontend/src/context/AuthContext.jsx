import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);

const TOKEN_KEY = 'cfo_service_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const fetchMe = useCallback(
    async (activeToken) => {
      if (!activeToken) {
        setLoading(false);
        return;
      }
      try {
        const res = await apiRequest('/auth/me', { token: activeToken });
        setUser(res.data);
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    },
    [clearSession]
  );

  useEffect(() => {
    fetchMe(token);
  }, [token, fetchMe]);

  const setSession = (accessToken, userData) => {
    localStorage.setItem(TOKEN_KEY, accessToken);
    setToken(accessToken);
    setUser(userData);
  };

  const logout = async () => {
    if (token) {
      await apiRequest('/auth/logout', { method: 'POST', token }).catch(() => {});
    }
    clearSession();
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, setSession, logout, clearSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
