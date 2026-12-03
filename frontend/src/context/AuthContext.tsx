import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';
import type { NotificationItem, TalentProfile, User } from '../types';

interface AuthState {
  user: User | null;
  profile: TalentProfile | Record<string, unknown> | null;
  unreadNotifications: number;
  unreadMessages: number;
  notifications: NotificationItem[];
  loading: boolean;
  refreshSession: () => Promise<void>;
  loginWithToken: (token: string, user: User) => Promise<void>;
  logout: () => void;
  markAllNotificationsRead: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<TalentProfile | Record<string, unknown> | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setUnreadNotifications(0);
      setUnreadMessages(0);
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{
        user: User;
        profile: TalentProfile | Record<string, unknown> | null;
        unreadNotifications: number;
        unreadMessages: number;
      }>('/auth/me');
      setUser(data.user);
      setProfile(data.profile);
      setUnreadNotifications(data.unreadNotifications);
      setUnreadMessages(data.unreadMessages);

      const notifRes = await apiRequest<{ notifications: NotificationItem[] }>(
        '/messages/notifications'
      );
      setNotifications(notifRes.notifications);
    } catch {
      setStoredToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const loginWithToken = async (token: string, nextUser: User) => {
    setStoredToken(token);
    setUser(nextUser);
    await refreshSession();
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setProfile(null);
    setNotifications([]);
    setUnreadNotifications(0);
    setUnreadMessages(0);
  };

  const markAllNotificationsRead = async () => {
    await apiRequest('/messages/notifications/read-all', { method: 'POST' });
    setUnreadNotifications(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        unreadNotifications,
        unreadMessages,
        notifications,
        loading,
        refreshSession,
        loginWithToken,
        logout,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
