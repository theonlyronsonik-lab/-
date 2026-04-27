import React, { useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuthStore } from '../lib/store';
import NoteWall from '../components/NoteWall';
import FlareRadar from '../components/FlareRadar';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [activeTab, setActiveTab] = React.useState<'notes' | 'flares'>('notes');

  useEffect(() => {
    if (!isAuthenticated) {
      void router.replace('/');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated || !user) return null;

  return (
    <>
      <Head>
        <title>Dashboard — Zoe</title>
      </Head>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Welcome header */}
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold mb-1" style={{ color: 'var(--color-text)' }}>
            Welcome back, <span className="text-gradient">{user.codeName}</span> ✨
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            ⚡ {user.vibrancy} vibrancy · 😊 {Number(user.joyScore).toFixed(1)} joy score
          </p>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'Vibrancy', value: user.vibrancy, icon: '⚡', color: '#F4CB66' },
            { label: 'Joy Score', value: Number(user.joyScore).toFixed(1), icon: '😊', color: '#22C55E' },
            { label: 'Member Since', value: 'Active', icon: '🌟', color: '#FF6B35' },
          ].map((stat) => (
            <div key={stat.label} className="card p-4 text-center">
              <p className="text-2xl mb-1">{stat.icon}</p>
              <p className="font-bold text-lg" style={{ color: stat.color }}>{stat.value}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Tab navigation */}
        <div className="flex rounded-xl p-1 mb-6 w-fit"
             style={{ background: 'var(--color-surface)' }}>
          {([
            { key: 'notes', label: '📝 Notes', },
            { key: 'flares', label: '🔥 Flares', },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="px-5 py-2 rounded-lg text-sm font-medium transition-all duration-200"
              style={{
                background: activeTab === tab.key ? 'var(--color-primary)' : 'transparent',
                color: activeTab === tab.key ? '#1E1E1E' : 'var(--color-text-muted)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="animate-fade-in">
          {activeTab === 'notes' ? <NoteWall /> : <FlareRadar />}
        </div>
      </div>
    </>
  );
}
