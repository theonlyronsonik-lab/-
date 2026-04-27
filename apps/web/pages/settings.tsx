import React, { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuthStore, useUIStore } from '../lib/store';
import { usersApi } from '../lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, updateUser } = useAuthStore();
  const { theme, toggleTheme } = useUIStore();
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!isAuthenticated || !user) {
    void router.replace('/');
    return null;
  }

  const saveProfile = async () => {
    setSaving(true);
    try {
      await usersApi.updateProfile({ bio });
      updateUser({ bio });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Save profile error:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Head>
        <title>Settings — Zoe</title>
      </Head>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="font-display text-2xl font-bold mb-6" style={{ color: 'var(--color-text)' }}>
          ⚙️ Settings
        </h1>

        {/* Profile section */}
        <div className="card p-6 mb-4">
          <h2 className="font-semibold mb-4" style={{ color: 'var(--color-text)' }}>
            👤 Profile
          </h2>

          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold"
                 style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
              {user.codeName[0]?.toUpperCase()}
            </div>
            <div>
              <p className="font-bold text-lg" style={{ color: 'var(--color-text)' }}>
                {user.codeName}
              </p>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                {user.email}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text)' }}>
                Bio
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell the constellation who you are..."
                rows={3}
                maxLength={500}
                className="input resize-none"
              />
              <p className="text-xs mt-1 text-right" style={{ color: 'var(--color-text-muted)' }}>
                {bio.length}/500
              </p>
            </div>

            <button
              onClick={saveProfile}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? 'Saving...' : saved ? '✅ Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Appearance section */}
        <div className="card p-6 mb-4">
          <h2 className="font-semibold mb-4" style={{ color: 'var(--color-text)' }}>
            🎨 Appearance
          </h2>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm" style={{ color: 'var(--color-text)' }}>
                {theme === 'dark' ? '🌙 Twilight Mode' : '☀️ Candlelight Mode'}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                {theme === 'dark'
                  ? 'Deep purple twilight with golden accents'
                  : 'Warm candlelight with soft alabaster tones'}
              </p>
            </div>
            <button
              onClick={toggleTheme}
              className="relative w-12 h-6 rounded-full transition-colors duration-200"
              style={{ background: theme === 'dark' ? 'var(--color-primary)' : 'var(--color-border)' }}
            >
              <span
                className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200"
                style={{ transform: theme === 'dark' ? 'translateX(26px)' : 'translateX(2px)' }}
              />
            </button>
          </div>

          {/* Theme preview */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { name: 'Twilight', bg: 'bg-twilight', active: theme === 'dark' },
              { name: 'Candlelight', bg: 'bg-candlelight', active: theme === 'light' },
            ].map((t) => (
              <div
                key={t.name}
                className={`${t.bg} rounded-xl p-4 cursor-pointer border-2 transition-all`}
                style={{ borderColor: t.active ? 'var(--color-primary)' : 'transparent' }}
                onClick={t.active ? undefined : toggleTheme}
              >
                <p className={`text-sm font-medium ${t.name === 'Twilight' ? 'text-white' : 'text-gray-800'}`}>
                  {t.name}
                </p>
                {t.active && (
                  <span className="text-xs" style={{ color: 'var(--color-primary)' }}>✓ Active</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Stats section */}
        <div className="card p-6">
          <h2 className="font-semibold mb-4" style={{ color: 'var(--color-text)' }}>
            📊 Your Stats
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Vibrancy', value: user.vibrancy, icon: '⚡', color: '#F4CB66' },
              { label: 'Joy Score', value: Number(user.joyScore).toFixed(1), icon: '😊', color: '#22C55E' },
            ].map((stat) => (
              <div key={stat.label} className="text-center p-4 rounded-xl"
                   style={{ background: 'var(--color-surface-2)' }}>
                <p className="text-2xl mb-1">{stat.icon}</p>
                <p className="text-xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
