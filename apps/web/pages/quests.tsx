import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuthStore, Quest } from '../lib/store';
import { questsApi } from '../lib/api';
import QuestCard from '../components/QuestCard';

export default function QuestsPage() {
  const router = useRouter();
  const { user, isAuthenticated, updateUser } = useAuthStore();
  const [quests, setQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      void router.replace('/');
      return;
    }

    questsApi.list()
      .then((res) => setQuests(res.data as Quest[]))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, router]);

  const handleComplete = async (id: string) => {
    try {
      const res = await questsApi.complete(id);
      const { xpAwarded } = res.data as { xpAwarded: number };

      setQuests((prev) =>
        prev.map((q) =>
          q.id === id ? { ...q, completed: true, completedAt: new Date().toISOString() } : q
        )
      );

      if (user) {
        updateUser({ vibrancy: user.vibrancy + xpAwarded });
      }
    } catch (err) {
      console.error('Complete quest error:', err);
    }
  };

  const completed = quests.filter((q) => q.completed).length;
  const total = quests.length;
  const progress = total > 0 ? (completed / total) * 100 : 0;

  return (
    <>
      <Head>
        <title>Quests — Zoe</title>
      </Head>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold mb-1" style={{ color: 'var(--color-text)' }}>
            ⚡ Daily Quests
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            Complete quests to earn vibrancy points and level up your presence
          </p>
        </div>

        {/* Progress */}
        {!loading && total > 0 && (
          <div className="card p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                Today&apos;s Progress
              </span>
              <span className="text-sm font-bold" style={{ color: 'var(--color-primary)' }}>
                {completed}/{total} completed
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden"
                 style={{ background: 'var(--color-surface-2)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${progress}%`, background: 'var(--color-primary)' }}
              />
            </div>
            {completed === total && total > 0 && (
              <p className="text-sm text-center mt-3 animate-fade-in"
                 style={{ color: 'var(--color-primary)' }}>
                🎉 All quests completed! Amazing work!
              </p>
            )}
          </div>
        )}

        {/* Quests */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 rounded-full animate-spin"
                 style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
          </div>
        ) : quests.length === 0 ? (
          <div className="text-center py-16" style={{ color: 'var(--color-text-muted)' }}>
            <p className="text-5xl mb-4">⚡</p>
            <p className="text-lg font-medium mb-2">No quests available</p>
            <p className="text-sm">Check back tomorrow for new quests!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {quests.map((quest) => (
              <QuestCard key={quest.id} quest={quest} onComplete={handleComplete} />
            ))}
          </div>
        )}

        {/* Vibrancy display */}
        {user && (
          <div className="card p-4 mt-6 text-center">
            <p className="text-3xl font-bold mb-1" style={{ color: 'var(--color-primary)' }}>
              ⚡ {user.vibrancy}
            </p>
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Total Vibrancy Points
            </p>
          </div>
        )}
      </div>
    </>
  );
}
