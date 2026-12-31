import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setApiToken } from '../services/api';

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState({
    checked: false,
    dbConnected: true,
    dbError: null,
    needsAdminSetup: false,
  });

  const refreshHealth = useCallback(async () => {
    try {
      const { data } = await api.get('/health');
      setDbStatus({
        checked: true,
        dbConnected: Boolean(data.dbConnected),
        dbError: data.dbError || null,
        needsAdminSetup: Boolean(data.needsAdminSetup),
      });
    } catch {
      setDbStatus((prev) => ({ ...prev, checked: true, dbConnected: false }));
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      if (data.success && data.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refreshHealth();
      await refreshUser();
      setLoading(false);
    })();
  }, [refreshHealth, refreshUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setApiToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setApiToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const setupInitialAdmin = async (payload) => {
    const { data } = await api.post('/auth/setup-admin', payload);
    setApiToken(data.token);
    setToken(data.token);
    setUser(data.user);
    await refreshHealth();
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    setApiToken(null);
    setToken(null);
    setUser(null);
  };

  const updateLocalUser = (nextUser) => setUser(nextUser);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        dbStatus,
        refreshHealth,
        refreshUser,
        login,
        register,
        setupInitialAdmin,
        logout,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
