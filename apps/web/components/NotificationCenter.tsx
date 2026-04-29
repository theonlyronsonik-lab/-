import React, { useState, useRef, useEffect } from 'react';
import { useNotificationStore } from '../lib/store';
import { notificationsApi } from '../lib/api';

export default function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, markRead, markAllRead } = useNotificationStore();

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.readAll();
      markAllRead();
    } catch (err) {
      console.error('Mark all read error:', err);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await notificationsApi.read(id);
      markRead(id);
    } catch (err) {
      console.error('Mark read error:', err);
    }
  };

  const notifIcons: Record<string, string> = {
    message:   '💬',
    community: '🌐',
    quest:     '⚡',
    flare:     '🔥',
    system:    '🔔',
  };

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell button */}
      <button
        onClick={() => setOpen(!open)}
        className="relative btn-ghost p-2"
        aria-label="Notifications"
      >
        <span className="text-xl">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full text-xs font-bold
                           flex items-center justify-center"
                style={{ background: 'var(--color-accent)', color: 'white' }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 card shadow-lg z-50 animate-slide-up overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b"
               style={{ borderColor: 'var(--color-border)' }}>
            <h3 className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
              Notifications
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs"
                style={{ color: 'var(--color-primary)' }}
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="text-center py-8" style={{ color: 'var(--color-text-muted)' }}>
                <p className="text-2xl mb-2">🔔</p>
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && handleMarkRead(n.id)}
                  className={`flex items-start gap-3 px-4 py-3 border-b cursor-pointer
                              transition-colors hover:opacity-80 ${!n.isRead ? 'opacity-100' : 'opacity-60'}`}
                  style={{
                    borderColor: 'var(--color-border)',
                    background: !n.isRead ? 'rgba(244,203,102,0.05)' : 'transparent',
                  }}
                >
                  <span className="text-lg flex-shrink-0">
                    {notifIcons[n.type] ?? '🔔'}
                  </span>
                  <div className="flex-1 min-w-0">
                    {n.title && (
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text)' }}>
                        {n.title}
                      </p>
                    )}
                    {n.content && (
                      <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>
                        {n.content}
                      </p>
                    )}
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  {!n.isRead && (
                    <div className="w-2 h-2 rounded-full flex-shrink-0 mt-1"
                         style={{ background: 'var(--color-primary)' }} />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
