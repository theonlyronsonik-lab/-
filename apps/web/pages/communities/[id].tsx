import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useAuthStore } from '../../lib/store';
import { communitiesApi } from '../../lib/api';
import MessageThread from '../../components/MessageThread';

interface Member {
  id: string;
  codeName: string;
  avatarUrl?: string;
  isOnline: boolean;
  role: string;
  joinedAt: string;
}

interface CommunityDetail {
  id: string;
  name: string;
  description?: string;
  headerImage?: string;
  adminId: string;
  entryQuestions: string[];
  memberCount: number;
  isApproved: boolean;
  createdAt: string;
  members: Member[];
}

export default function CommunityPage() {
  const router = useRouter();
  const { id } = router.query;
  const { user, isAuthenticated } = useAuthStore();
  const [community, setCommunity] = useState<CommunityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'members'>('chat');
  const [isMember, setIsMember] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      void router.replace('/');
      return;
    }
    if (!id || typeof id !== 'string') return;

    communitiesApi.get(id)
      .then((res) => {
        const data = res.data as CommunityDetail;
        setCommunity(data);
        setIsMember(data.members.some((m) => m.id === user?.id));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, isAuthenticated, router, user?.id]);

  const joinCommunity = async () => {
    if (!community) return;
    try {
      await communitiesApi.join(community.id);
      setIsMember(true);
      setCommunity((prev) => prev ? { ...prev, memberCount: prev.memberCount + 1 } : prev);
    } catch (err) {
      console.error('Join error:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-2 rounded-full animate-spin"
             style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  if (!community) {
    return (
      <div className="flex items-center justify-center h-full">
        <p style={{ color: 'var(--color-text-muted)' }}>Community not found</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{community.name} — Zoe</title>
      </Head>

      <div className="flex h-full">
        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="relative h-32 overflow-hidden"
               style={{ background: community.headerImage ? undefined : 'linear-gradient(135deg, #2D1B69, #F4CB66)' }}>
            {community.headerImage && (
              <img src={community.headerImage} alt={community.name} className="w-full h-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
              <div>
                <h1 className="font-display text-xl font-bold text-white">{community.name}</h1>
                <p className="text-white/70 text-sm">{community.memberCount} members</p>
              </div>
              {!isMember && community.isApproved && (
                <button onClick={joinCommunity} className="btn-primary text-sm px-4 py-2">
                  Join Community
                </button>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b px-4"
               style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
            {(['chat', 'members'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className="px-4 py-3 text-sm font-medium border-b-2 transition-colors"
                style={{
                  borderColor: activeTab === tab ? 'var(--color-primary)' : 'transparent',
                  color: activeTab === tab ? 'var(--color-primary)' : 'var(--color-text-muted)',
                }}
              >
                {tab === 'chat' ? '💬 Chat' : '👥 Members'}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'chat' ? (
              isMember ? (
                <MessageThread
                  communityId={community.id}
                  recipientName={community.name}
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full"
                     style={{ color: 'var(--color-text-muted)' }}>
                  <p className="text-4xl mb-3">🔒</p>
                  <p className="text-sm mb-4">Join this community to participate in the chat</p>
                  {community.isApproved && (
                    <button onClick={joinCommunity} className="btn-primary">Join Community</button>
                  )}
                </div>
              )
            ) : (
              <div className="p-4 overflow-y-auto h-full">
                <div className="space-y-2">
                  {community.members.map((member) => (
                    <Link
                      key={member.id}
                      href={`/messages/${member.id}`}
                      className="flex items-center gap-3 p-3 rounded-xl transition-colors hover:opacity-80"
                      style={{ background: 'var(--color-surface-2)' }}
                    >
                      <div className="relative">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm"
                             style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
                          {member.codeName[0]?.toUpperCase()}
                        </div>
                        {member.isOnline && (
                          <span className="online-dot absolute -bottom-0.5 -right-0.5" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                          {member.codeName}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                          {member.role === 'admin' ? '👑 Admin' : '👤 Member'}
                        </p>
                      </div>
                      {member.isOnline && (
                        <span className="text-xs" style={{ color: '#22C55E' }}>Online</span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar — community info */}
        <div className="w-64 border-l overflow-y-auto p-4 space-y-4"
             style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          {community.description && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide mb-2"
                  style={{ color: 'var(--color-text-muted)' }}>About</h3>
              <p className="text-sm" style={{ color: 'var(--color-text)' }}>{community.description}</p>
            </div>
          )}

          {community.entryQuestions.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide mb-2"
                  style={{ color: 'var(--color-text-muted)' }}>Entry Questions</h3>
              <ul className="space-y-2">
                {community.entryQuestions.map((q, i) => (
                  <li key={i} className="text-sm p-2 rounded-lg"
                      style={{ background: 'var(--color-surface-2)', color: 'var(--color-text)' }}>
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide mb-2"
                style={{ color: 'var(--color-text-muted)' }}>Stats</h3>
            <div className="space-y-1 text-sm" style={{ color: 'var(--color-text)' }}>
              <p>👥 {community.memberCount} members</p>
              <p>📅 Created {new Date(community.createdAt).toLocaleDateString()}</p>
              <p>{community.isApproved ? '✅ Approved' : '⏳ Pending approval'}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
