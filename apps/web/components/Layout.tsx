import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuthStore, useUIStore, useNotificationStore } from '../lib/store';
import { connectSocket, disconnectSocket, getSocket } from '../lib/socket';
import { notificationsApi } from '../lib/api';
import NotificationCenter from './NotificationCenter';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { href: '/dashboard',     label: 'Dashboard',     icon: '🏠' },
  { href: '/constellation', label: 'Constellation',  icon: '✨' },
  { href: '/messages',      label: 'Messages',       icon: '💬' },
  { href: '/communities',   label: 'Communities',    icon: '🌐' },
  { href: '/quests',        label: 'Quests',         icon: '⚡' },
  { href: '/settings',      label: 'Settings',       icon: '⚙️' },
];

export default function Layout({ children }: LayoutProps) {
  const router = useRouter();
  const { user, token, isAuthenticated, clearAuth } = useAuthStore();
  const { theme, toggleTheme, sidebarOpen, toggleSidebar } = useUIStore();
  const { setNotifications, addNotification, unreadCount } = useNotificationStore();

  // Apply theme on mount
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Connect socket and load notifications
  useEffect(() => {
    if (!isAuthenticated || !token) return;

    const socket = connectSocket(token);

    // Real-time notification handler
    socket.on('notification:new', (data: { type: string; title: string; content: string }) => {
      addNotification({
        id: Date.now().toString(),
        type: data.type,
        title: data.title,
        content: data.content,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    });

    // Load existing notifications
    notificationsApi.list({ limit: 20 }).then((res) => {
      setNotifications(res.data as Parameters<typeof setNotifications>[0]);
    }).catch(console.error);

    return () => {
      socket.off('notification:new');
    };
  }, [isAuthenticated, token, addNotification, setNotifications]);

  const handleLogout = async () => {
    disconnectSocket();
    clearAuth();
    await router.push('/');
  };

  if (!isAuthenticated) return <>{children}</>;

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--color-bg)' }}>
      {/* ── Sidebar ─────────────────────────────────────────── */}
      <aside
        className={`flex flex-col transition-all duration-300 ${
          sidebarOpen ? 'w-64' : 'w-16'
        } border-r`}
        style={{
          background: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <div className="w-8 h-8 rounded-full animate-glow flex-shrink-0"
               style={{ background: 'var(--color-primary)' }} />
          {sidebarOpen && (
            <span className="font-display font-bold text-xl text-gradient">Zoe</span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = router.pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${isActive ? 'active' : ''}`}
                title={!sidebarOpen ? item.label : undefined}
              >
                <span className="text-lg flex-shrink-0">{item.icon}</span>
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}

          {user?.isAdmin && (
            <Link
              href="/admin"
              className={`nav-link ${router.pathname === '/admin' ? 'active' : ''}`}
              title={!sidebarOpen ? 'Admin' : undefined}
            >
              <span className="text-lg flex-shrink-0">🛡️</span>
              {sidebarOpen && <span>Admin</span>}
            </Link>
          )}
        </nav>

        {/* User profile */}
        <div className="px-2 py-4 border-t space-y-2" style={{ borderColor: 'var(--color-border)' }}>
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="nav-link w-full"
            title="Toggle theme"
          >
            <span className="text-lg">{theme === 'dark' ? '☀️' : '🌙'}</span>
            {sidebarOpen && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>

          {/* User info */}
          {sidebarOpen && user && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
                 style={{ background: 'var(--color-surface-2)' }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                   style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
                {user.codeName[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text)' }}>
                  {user.codeName}
                </p>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  ⚡ {user.vibrancy} vibrancy
                </p>
              </div>
            </div>
          )}

          <button onClick={handleLogout} className="nav-link w-full text-red-400 hover:text-red-500">
            <span className="text-lg">🚪</span>
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* ── Main content ─────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-3 border-b"
                style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <button onClick={toggleSidebar} className="btn-ghost p-2">
            <span className="text-lg">☰</span>
          </button>

          <div className="flex items-center gap-3">
            <NotificationCenter />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
