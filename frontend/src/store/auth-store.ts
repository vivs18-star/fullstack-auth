'use client';

import { create } from 'zustand';
import { ApiError, apiRequest } from '@/lib/api-client';
import { UserProfile } from '@/types/auth';

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  fetchMe: () => Promise<UserProfile | null>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  verifyEmail: (email: string, otp: string) => Promise<boolean>;
  resendVerification: (email: string) => Promise<string | null>;
  forgotPassword: (email: string) => Promise<string | null>;
  resetPassword: (token: string, newPassword: string) => Promise<boolean>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchMe: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiRequest<{ user: UserProfile }>('/users/me');
      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
        isInitialized: true,
      });
      return data.user;
    } catch {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        isInitialized: true,
      });
      return null;
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiRequest<{ user: UserProfile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
        isInitialized: true,
        error: null,
      });
      return true;
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Unable to sign in right now';
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: message,
      });
      return false;
    }
  },

  register: async (name, email, password) => {
    set({ isLoading: true, error: null });
    try {
      await apiRequest<{ user: UserProfile }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      set({ isLoading: false, error: null });
      return true;
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Unable to register right now';
      set({ isLoading: false, error: message });
      return false;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        isInitialized: true,
        error: null,
      });
    }
  },

  verifyEmail: async (email, otp) => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiRequest<{ user: UserProfile }>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      });
      set((state) => ({
        user: state.user ? data.user : state.user,
        isLoading: false,
        error: null,
      }));
      return true;
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Email verification failed';
      set({ isLoading: false, error: message });
      return false;
    }
  },

  resendVerification: async (email) => {
    set({ error: null });
    try {
      const data = await apiRequest<{ message: string }>(
        '/auth/resend-verification',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        },
      );
      return data.message;
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to resend verification OTP';
      set({ error: message });
      return null;
    }
  },

  forgotPassword: async (email) => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiRequest<{ message: string }>(
        '/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        },
      );
      set({ isLoading: false, error: null });
      return data.message;
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to process password reset request';
      set({ isLoading: false, error: message });
      return null;
    }
  },

  resetPassword: async (token, newPassword) => {
    set({ isLoading: true, error: null });
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      set({ isLoading: false, error: null });
      return true;
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Unable to reset password';
      set({ isLoading: false, error: message });
      return false;
    }
  },
}));
