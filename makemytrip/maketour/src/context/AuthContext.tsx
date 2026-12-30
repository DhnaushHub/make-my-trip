import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import {
  fetchCurrentProfile,
  getCachedUser,
  LoginPayload,
  loginUser,
  logoutUser,
  ProfileUpdatePayload,
  SignupPayload,
  signupUser,
  updateUserProfile,
} from '../services/auth/authService';
import { checkBackendHealth, ensureCsrfToken } from '../services/mock-api/apiClient';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  backendOnline: boolean;
  login: (payload: LoginPayload) => Promise<{ mode: 'backend' }>;
  signup: (payload: SignupPayload) => Promise<{ mode: 'backend' }>;
  logout: () => Promise<void>;
  updateProfile: (updates: ProfileUpdatePayload) => Promise<User>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const BACKEND_RETRY_DELAY_MS = 5000;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => getCachedUser());
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);

  const refreshProfile = useCallback(async () => {
    const online = await checkBackendHealth();
    setBackendOnline(online);
    if (!online) {
      setUser(null);
      setIsAuthenticated(false);
      return;
    }

    await ensureCsrfToken();
    const profile = await fetchCurrentProfile();
    setUser(profile);
    setIsAuthenticated(Boolean(profile));
  }, []);

  useEffect(() => {
    let active = true;
    refreshProfile()
      .catch((error) => {
        console.error('Failed to refresh profile:', error);
        setUser(null);
        setIsAuthenticated(false);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  useEffect(() => {
    if (isLoading || backendOnline) return;

    let active = true;
    let retryTimer: number;
    const retryBackend = async () => {
      try {
        await refreshProfile();
      } catch (error) {
        console.warn('Backend reconnect check failed:', error);
      }
      if (active && !backendOnline) {
        retryTimer = window.setTimeout(() => void retryBackend(), BACKEND_RETRY_DELAY_MS);
      }
    };

    retryTimer = window.setTimeout(() => void retryBackend(), BACKEND_RETRY_DELAY_MS);
    return () => {
      active = false;
      window.clearTimeout(retryTimer);
    };
  }, [backendOnline, isLoading, refreshProfile]);

  const login = useCallback(async (payload: LoginPayload) => {
    const { auth } = await loginUser(payload);
    setUser(auth.user);
    setIsAuthenticated(true);
    setBackendOnline(true);
    return { mode: 'backend' as const };
  }, []);

  const signup = useCallback(async (payload: SignupPayload) => {
    const { auth } = await signupUser(payload);
    setUser(auth.user);
    setIsAuthenticated(true);
    setBackendOnline(true);
    return { mode: 'backend' as const };
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  const updateProfile = useCallback(async (updates: ProfileUpdatePayload) => {
    const updated = await updateUserProfile(updates);
    setUser(updated);
    return updated;
  }, []);

  const role = (user?.roll || user?.role || 'USER').toUpperCase();

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isAdmin: isAuthenticated && role === 'ADMIN',
        isLoading,
        backendOnline,
        login,
        signup,
        logout,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
