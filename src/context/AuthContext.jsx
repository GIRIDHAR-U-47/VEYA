import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [caregiver, setCaregiver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [systemStatus, setSystemStatus] = useState(null);

  const loadSession = useCallback(async () => {
    try {
      const status = await apiRequest('/api/status');
      setSystemStatus(status);
    } catch {
      setSystemStatus(null);
    }

    const token = getStoredToken();
    if (!token) {
      setCaregiver(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest('/api/auth/me');
      setCaregiver(data.caregiver);
    } catch {
      setStoredToken('');
      setCaregiver(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async ({ email, password, rememberMe = true }) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, rememberMe })
    });
    setStoredToken(data.token, rememberMe);
    setCaregiver(data.caregiver);
    return data.caregiver;
  };

  const register = async ({ fullName, email, mobileNumber, password }) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, mobileNumber, password })
    });
    setStoredToken(data.token, true);
    setCaregiver(data.caregiver);
    return data.caregiver;
  };

  const loginDemo = async () => {
    const data = await apiRequest('/api/auth/demo-login', { method: 'POST' });
    setStoredToken(data.token, true);
    setCaregiver(data.caregiver);
    return data.caregiver;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken('');
    setCaregiver(null);
  };

  const refreshCaregiver = async () => {
    const data = await apiRequest('/api/auth/me');
    setCaregiver(data.caregiver);
    return data.caregiver;
  };

  return (
    <AuthContext.Provider
      value={{
        caregiver,
        loading,
        systemStatus,
        login,
        register,
        loginDemo,
        logout,
        refreshCaregiver
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
