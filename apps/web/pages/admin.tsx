import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuthStore } from '../lib/store';
import { adminApi, communitiesApi } from '../lib/api';

interface PendingCommunity {
  id: string;
  name: string;
  description?: string;
  adminId: string;
  adminCodeName: string;
  memberCount: number;
  createdAt: string;
}

interface PlatformStats {
  users: { total: number; online: number };
  communities: { total: number; approved: number };
  messages: { total: number; today: number };
}

export default function AdminPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [pending, setPending] = useState<PendingCommunity[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || !user?.isAdmin) {
      void router.replace('/dashboard');
      return;
    }

    Promise.all([
      adminApi.pendingCommunities(),
      adminApi.stats(),
    ]).then(([pendingRes, statsRes]) => {
      setPending(pendingRes.data as PendingCommunity[]);
      setStats(statsRes.data as PlatformStats);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, user, router]);

  const approveCommunity = async (id: string) => {
    try {
      await communitiesApi.approve(id);
      setPending((prev) => prev.filter((c) => c.id !== id));
      if (stats) {
        setStats({
          ...stats,
          communities: {
            ...stats.communities,
            approved: stats.communities.approved + 1,
          },
        });
      }
    } catch (err) {
      console.error('Approve error:', err);
    }
  };

  if (!user?.isAdmin) return null;

  return (
    <>
      <Head>
        <title>Admin Portal — Zoe</title>
      </Head>

      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <span className="text-2xl">🛡️</span>
          <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
            Founder Portal
          </h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 rounded-full animate-spin"
                 style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
          </div>
        ) : (
          <>
            {/* Platform stats */}
            {stats && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {[
                  { label: 'Total Users', value: stats.users.total, icon: '👥', color: '#F4CB66' },
                  { label: 'Online Now', value: stats.users.online, icon: '🟢', color: '#22C55E' },
                  { label: 'Communities', value: stats.communities.approved, icon: '🌐', color: '#3B82F6' },
                  { label: 'Messages Today', value: stats.messages.today, icon: '💬', color: '#FF6B35' },
                ].map((stat) => (
                  <div key={stat.label} className="card p-4 text-center">
                    <p className="text-2xl mb-1">{stat.icon}</p>
                    <p className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{stat.label}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Pending communities */}
            <div className="card overflow-hidden">
              <div className="px-6 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
                <h2 className="font-semibold" style={{ color: 'var(--color-text)' }}>
                  ⏳ Pending Communities ({pending.length})
                </h2>
              </div>

              {pending.length === 0 ? (
                <div className="text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
                  <p className="text-3xl mb-2">✅</p>
                  <p className="text-sm">All communities reviewed!</p>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
                  {pending.map((community) => (
                    <div key={community.id} className="px-6 py-4 flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm mb-1" style={{ color: 'var(--color-text)' }}>
                          {community.name}
                        </h3>
                        {community.description && (
                          <p className="text-sm mb-2" style={{ color: 'var(--color-text-muted)' }}>
                            {community.description}
                          </p>
                        )}
                        <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                          <span>by {community.adminCodeName}</span>
                          <span>·</span>
                          <span>{new Date(community.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => approveCommunity(community.id)}
                        className="btn-primary text-sm px-4 py-2 flex-shrink-0"
                      >
                        ✅ Approve
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
