import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuthStore, usePresenceStore, OnlineUser } from '../lib/store';
import { usersApi } from '../lib/api';
import { getSocket, socketEvents } from '../lib/socket';
import ConstellationMap from '../components/ConstellationMap';

export default function ConstellationPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { onlineUsers, setOnline, setOffline, setOnlineUsers } = usePresenceStore();
  const [selectedUser, setSelectedUser] = useState<OnlineUser | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      void router.replace('/');
      return;
    }

    // Load all users
    usersApi.list().then((res) => {
      const users = (res.data as Array<{
        id: string;
        codeName: string;
        avatarUrl?: string;
        isOnline: boolean;
      }>).map((u) => ({
        userId: u.id,
        codeName: u.codeName,
        avatarUrl: u.avatarUrl,
        isOnline: u.isOnline,
      }));
      setOnlineUsers(users);
    }).catch(console.error);

    // Real-time presence
    const socket = getSocket();
    const handlePresence = (data: { userId: string; codeName: string; isOnline: boolean }) => {
      if (data.isOnline) {
        setOnline({ userId: data.userId, codeName: data.codeName, isOnline: true });
      } else {
        setOffline(data.userId);
      }
    };

    socket.on('presence:update', handlePresence);
    socketEvents.pingConstellation();

    return () => { socket.off('presence:update', handlePresence); };
  }, [isAuthenticated, router, setOnline, setOffline, setOnlineUsers]);

  const onlineList = Array.from(onlineUsers.values()).filter((u) => u.isOnline);
  const allList = Array.from(onlineUsers.values());

  return (
    <>
      <Head>
        <title>Constellation — Zoe</title>
      </Head>

      <div className="flex h-full">
        {/* Map */}
        <div className="flex-1 relative">
          <ConstellationMap className="w-full h-full" />

          {/* Overlay stats */}
          <div className="absolute top-4 left-4 glass rounded-xl px-4 py-3">
            <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
              ✨ {onlineList.length} online · {allList.length} total
            </p>
          </div>

          {/* Legend */}
          <div className="absolute bottom-4 left-4 glass rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              <div className="w-3 h-3 rounded-full animate-glow" style={{ background: '#F4CB66' }} />
              <span>Online user</span>
            </div>
          </div>
        </div>

        {/* Sidebar — user list */}
        <div className="w-64 border-l overflow-y-auto"
             style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="px-4 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <h2 className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
              🌐 Constellation
            </h2>
          </div>

          <div className="p-2 space-y-1">
            {allList.length === 0 ? (
              <p className="text-xs text-center py-4" style={{ color: 'var(--color-text-muted)' }}>
                Loading users...
              </p>
            ) : (
              allList.map((u) => (
                <button
                  key={u.userId}
                  onClick={() => setSelectedUser(selectedUser?.userId === u.userId ? null : u)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left transition-colors"
                  style={{
                    background: selectedUser?.userId === u.userId
                      ? 'rgba(244,203,102,0.1)'
                      : 'transparent',
                  }}
                >
                  <div className="relative flex-shrink-0">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                         style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
                      {u.codeName[0]?.toUpperCase()}
                    </div>
                    {u.isOnline && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400
                                       ring-1 ring-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate" style={{ color: 'var(--color-text)' }}>
                      {u.codeName}
                    </p>
                    <p className="text-xs" style={{ color: u.isOnline ? '#22C55E' : 'var(--color-text-muted)' }}>
                      {u.isOnline ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Selected user panel */}
          {selectedUser && (
            <div className="mx-2 mb-2 card p-3 animate-slide-up">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold"
                     style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
                  {selectedUser.codeName[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
                    {selectedUser.codeName}
                  </p>
                  <p className="text-xs" style={{ color: selectedUser.isOnline ? '#22C55E' : 'var(--color-text-muted)' }}>
                    {selectedUser.isOnline ? '🟢 Online' : '⚫ Offline'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => void router.push(`/messages/${selectedUser.userId}`)}
                className="btn-primary w-full text-xs py-2"
              >
                💬 Send Message
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
