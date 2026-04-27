import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuthStore } from '../../lib/store';
import { communitiesApi } from '../../lib/api';
import CommunityCard from '../../components/CommunityCard';

interface Community {
  id: string;
  name: string;
  description?: string;
  headerImage?: string;
  adminCodeName?: string;
  memberCount: number;
  entryQuestions?: string[];
}

export default function CommunitiesPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    entryQuestions: [''],
  });

  useEffect(() => {
    if (!isAuthenticated) {
      void router.replace('/');
      return;
    }

    communitiesApi.list()
      .then((res) => setCommunities(res.data as Community[]))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, router]);

  const createCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await communitiesApi.create({
        name: form.name,
        description: form.description || undefined,
        entryQuestions: form.entryQuestions.filter(Boolean),
      });
      setShowCreate(false);
      setForm({ name: '', description: '', entryQuestions: [''] });
      alert('Community created! Pending admin approval.');
    } catch (err) {
      console.error('Create community error:', err);
    }
  };

  return (
    <>
      <Head>
        <title>Communities — Zoe</title>
      </Head>

      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
            🌐 Communities
          </h1>
          <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-sm px-4 py-2">
            + Create Community
          </button>
        </div>

        {/* Create form */}
        {showCreate && (
          <div className="card p-6 mb-6 animate-slide-up">
            <h3 className="font-semibold mb-4" style={{ color: 'var(--color-text)' }}>
              Create a Community
            </h3>
            <form onSubmit={createCommunity} className="space-y-4">
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Community name"
                required
                className="input"
              />
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What is this community about?"
                rows={3}
                className="input resize-none"
              />
              <div>
                <label className="text-sm font-medium mb-2 block" style={{ color: 'var(--color-text)' }}>
                  Entry Questions (optional)
                </label>
                {form.entryQuestions.map((q, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={q}
                      onChange={(e) => {
                        const qs = [...form.entryQuestions];
                        qs[i] = e.target.value;
                        setForm({ ...form, entryQuestions: qs });
                      }}
                      placeholder={`Question ${i + 1}`}
                      className="input flex-1"
                    />
                    {form.entryQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setForm({
                          ...form,
                          entryQuestions: form.entryQuestions.filter((_, j) => j !== i),
                        })}
                        className="btn-ghost px-3"
                        style={{ color: 'var(--color-error)' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                {form.entryQuestions.length < 5 && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, entryQuestions: [...form.entryQuestions, ''] })}
                    className="btn-ghost text-sm"
                  >
                    + Add question
                  </button>
                )}
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-primary flex-1">Create Community</button>
                <button type="button" onClick={() => setShowCreate(false)} className="btn-ghost flex-1">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Communities grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 rounded-full animate-spin"
                 style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
          </div>
        ) : communities.length === 0 ? (
          <div className="text-center py-16" style={{ color: 'var(--color-text-muted)' }}>
            <p className="text-5xl mb-4">🌐</p>
            <p className="text-lg font-medium mb-2">No communities yet</p>
            <p className="text-sm">Be the first to create one!</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {communities.map((c) => (
              <CommunityCard key={c.id} {...c} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
