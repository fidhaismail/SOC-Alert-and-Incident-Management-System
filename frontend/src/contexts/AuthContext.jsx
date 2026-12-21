import { createContext, useContext, useEffect, useState } from 'react';
import { login, logout, requireAuth, requireRole, readUser, setUser, clearSession, parseJwt } from '../auth.js';
import api from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(readUser());
  const [token, setTokenState] = useState(localStorage.getItem('token') || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (t) {
      try {
        const payload = parseJwt(t);
        if (payload && payload.exp * 1000 > Date.now()) {
          setUserState({ user_id: payload.user_id, role: payload.role });
          setTokenState(t);
        } else {
          clearSession();
          setUserState(null);
          setTokenState('');
        }
      } catch {
        clearSession();
        setUserState(null);
        setTokenState('');
      }
    }
    setLoading(false);
  }, []);

  const handleLogin = async (user_name, password) => {
    const data = await api.login(user_name, password);
    setTokenState(data.token);
    const payload = parseJwt(data.token) || {};
    const userObj = { user_id: payload.user_id, role: payload.role };
    setUserState(userObj);
    setUser(userObj);
    return data;
  };

  const handleLogout = () => {
    logout();
    setUserState(null);
    setTokenState('');
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token,
    login: handleLogin,
    logout: handleLogout,
    requireAuth,
    requireRole,
    api,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};