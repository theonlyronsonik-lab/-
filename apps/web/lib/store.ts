import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ── Types ──────────────────────────────────────────────────────
export interface User {
  id: string;
  codeName: string;
  email: string;
  bio?: string;
  avatarUrl?: string;
  vibrancy: number;
  joyScore: number;
  isAdmin: boolean;
}

export interface Message {
  id: string;
  senderId: string;
  senderCodeName: string;
  senderAvatarUrl?: string;
  recipientId?: string;
  communityId?: string;
  content?: string;
  mediaUrl?: string;
  mediaType?: string;
  isRead?: boolean;
  timestamp: string;
  tempId?: string;
}

export interface Note {
  id: string;
  userId: string;
  codeName: string;
  avatarUrl?: string;
  content: string;
  createdAt: string;
  expiresAt: string;
}

export interface Flare {
  id: string;
  userId: string;
  codeName: string;
  avatarUrl?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  description: string;
  maxGuests: number;
  expiresAt: string;
  createdAt: string;
}

export interface Quest {
  id: string;
  userId: string;
  type: string;
  title: string;
  description: string;
  xpReward: number;
  completed: boolean;
  completedAt?: string;
  expiresAt: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: string;
  title?: string;
  content?: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
}

export interface OnlineUser {
  userId: string;
  codeName: string;
  isOnline: boolean;
  avatarUrl?: string;
}

// ── Auth Store ─────────────────────────────────────────────────
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
  updateUser: (updates: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: (user, token) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('zoe_token', token);
        }
        set({ user, token, isAuthenticated: true });
      },
      clearAuth: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('zoe_token');
          localStorage.removeItem('zoe_user');
        }
        set({ user: null, token: null, isAuthenticated: false });
      },
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
    }),
    {
      name: 'zoe-auth',
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
);

// ── UI Store ───────────────────────────────────────────────────
interface UIState {
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleSidebar: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarOpen: true,
      toggleTheme: () =>
        set((state) => {
          const next = state.theme === 'dark' ? 'light' : 'dark';
          if (typeof document !== 'undefined') {
            document.documentElement.classList.toggle('dark', next === 'dark');
          }
          return { theme: next };
        }),
      setTheme: (theme) => {
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', theme === 'dark');
        }
        set({ theme });
      },
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    }),
    { name: 'zoe-ui' }
  )
);

// ── Presence Store ─────────────────────────────────────────────
interface PresenceState {
  onlineUsers: Map<string, OnlineUser>;
  setOnline: (user: OnlineUser) => void;
  setOffline: (userId: string) => void;
  setOnlineUsers: (users: OnlineUser[]) => void;
}

export const usePresenceStore = create<PresenceState>()((set) => ({
  onlineUsers: new Map(),
  setOnline: (user) =>
    set((state) => {
      const next = new Map(state.onlineUsers);
      next.set(user.userId, { ...user, isOnline: true });
      return { onlineUsers: next };
    }),
  setOffline: (userId) =>
    set((state) => {
      const next = new Map(state.onlineUsers);
      const user = next.get(userId);
      if (user) next.set(userId, { ...user, isOnline: false });
      return { onlineUsers: next };
    }),
  setOnlineUsers: (users) =>
    set(() => ({
      onlineUsers: new Map(users.map((u) => [u.userId, u])),
    })),
}));

// ── Notification Store ─────────────────────────────────────────
interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (n: Notification) => void;
  setNotifications: (ns: Notification[]) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: [],
  unreadCount: 0,
  addNotification: (n) =>
    set((state) => ({
      notifications: [n, ...state.notifications].slice(0, 50),
      unreadCount: state.unreadCount + (n.isRead ? 0 : 1),
    })),
  setNotifications: (ns) =>
    set(() => ({
      notifications: ns,
      unreadCount: ns.filter((n) => !n.isRead).length,
    })),
  markRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    })),
}));
