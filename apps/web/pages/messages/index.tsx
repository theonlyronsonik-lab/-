import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuthStore } from '../../lib/store';
import { messagesApi } from '../../lib/api';

interface Conversation {
  otherUserId: string;
  otherCodeName: string;
  otherAvatarUrl?: string;
  otherIsOnline: boolean;
  lastMessage?: string;
  lastTimestamp?: string;
  unreadCount: number;
}

export default function MessagesPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      void router.replace('/');
      return;
    }

    messagesApi.conversations()
      .then((res) => setConversations(res.data as Conversation[]))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, router]);

  return (
    <>
      <Head>
        <title>Messages — Zoe</title>
      </Head>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
            💬 Messages
          </h1>
          <Link href="/constellation" className="btn-primary text-sm px-4 py-2">
            + New Message
          </Link>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-6 h-6 border-2 rounded-full animate-spin"
                   style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
              <p className="text-4xl mb-3">💬</p>
              <p className="text-sm mb-4">No conversations yet</p>
              <Link href="/constellation" className="btn-primary text-sm">
                Find people on the Constellation ✨
              </Link>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
              {conversations.map((conv) => (
                <Link
                  key={conv.otherUserId}
                  href={`/messages/${conv.otherUserId}`}
                  className="flex items-center gap-3 px-4 py-4 hover:opacity-80 transition-opacity"
                  style={{ background: conv.unreadCount > 0 ? 'rgba(244,203,102,0.04)' : 'transparent' }}
                >
                  <div className="relative flex-shrink-0">
                    <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold"
                         style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
                      {conv.otherCodeName[0]?.toUpperCase()}
                    </div>
                    {conv.otherIsOnline && (
                      <span className="online-dot absolute -bottom-0.5 -right-0.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
                        {conv.otherCodeName}
                      </p>
                      {conv.lastTimestamp && (
                        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                          {new Date(conv.lastTimestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>
                        {conv.lastMessage ?? 'No messages yet'}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 ml-2"
                              style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
