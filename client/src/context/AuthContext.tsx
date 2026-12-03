import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { apiRequest, tokenStorage } from '../lib/api';
import { User } from '../types';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
    phone: string;
  }) => Promise<{ message: string }>;
  confirmEmail: (email: string, otp: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    if (!tokenStorage.getAccess() && !tokenStorage.getRefresh()) {
      setUser(null);
      return null;
    }
    try {
      const profile = await apiRequest<User>('/users/profile');
      setUser(profile);
      return profile;
    } catch {
      tokenStorage.clear();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    refreshProfile().finally(() => setIsLoading(false));
  }, [refreshProfile]);

  useEffect(() => {
    const token = tokenStorage.getAccess();
    if (!user || !token) {
      return;
    }

    const socket: Socket = io('/notifications', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('order:status', (payload: { orderNumber?: string; status?: string }) => {
      if (payload?.orderNumber && payload?.status) {
        showToast(`Order ${payload.orderNumber} is now ${payload.status}`, 'info');
      }
    });

    socket.on('order:paid', (payload: { orderNumber?: string }) => {
      if (payload?.orderNumber) {
        showToast(`Payment confirmed for order ${payload.orderNumber}`, 'success');
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user, showToast]);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await apiRequest<{ accessToken: string; refreshToken: string }>(
        '/auth/login',
        {
          method: 'POST',
          body: { email, password },
          skipAuth: true,
        },
      );
      tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken);
      const profile = await apiRequest<User>('/users/profile');
      setUser(profile);
      return profile;
    },
    [],
  );

  const signup = useCallback(
    async (payload: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      confirmPassword: string;
      phone: string;
    }) => {
      return apiRequest<{ message: string }>('/auth/signup', {
        method: 'POST',
        body: payload,
        skipAuth: true,
      });
    },
    [],
  );

  const confirmEmail = useCallback(async (email: string, otp: string) => {
    await apiRequest('/auth/confirm-email', {
      method: 'POST',
      body: { email, otp },
      skipAuth: true,
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.getAccess()) {
        await apiRequest('/auth/logout', { method: 'POST' });
      }
    } catch {
      // ignore logout error if token expired
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        signup,
        confirmEmail,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
