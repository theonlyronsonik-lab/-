import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { authApi } from '../lib/api';
import { useAuthStore } from '../lib/store';

type Mode = 'login' | 'register';

export default function LandingPage() {
  const router = useRouter();
  const { setAuth, isAuthenticated } = useAuthStore();
  const [mode, setMode] = useState<Mode>('login');
  const [form, setForm] = useState({ codeName: '', email: '', password: '', bio: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      void router.replace('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await authApi.register({
          codeName: form.codeName,
          email: form.email,
          password: form.password,
          bio: form.bio || undefined,
        });
        const { token, user } = res.data as { token: string; user: Parameters<typeof setAuth>[0] };
        setAuth(user, token);
      } else {
        const res = await authApi.login({ email: form.email, password: form.password });
        const { token, user } = res.data as { token: string; user: Parameters<typeof setAuth>[0] };
        setAuth(user, token);
      }
      await router.push('/dashboard');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        'Something went wrong. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Zoe — Your Social Sanctuary</title>
      </Head>

      <div className="min-h-screen flex bg-twilight">
        {/* Left panel — branding */}
        <div className="hidden lg:flex flex-col justify-center items-center flex-1 px-12 text-white">
          <div className="max-w-md text-center">
            <div className="w-20 h-20 rounded-full mx-auto mb-6 animate-glow"
                 style={{ background: '#F4CB66' }} />
            <h1 className="font-display text-5xl font-bold mb-4 text-gradient">Zoe</h1>
            <p className="text-xl text-white/80 mb-8 leading-relaxed">
              A high-vibrancy social sanctuary where real connections spark like constellations.
            </p>
            <div className="grid grid-cols-3 gap-4 text-center">
              {[
                { icon: '✨', label: 'Constellation Map' },
                { icon: '💬', label: 'Real-Time Chat' },
                { icon: '🔥', label: 'Live Flares' },
              ].map((f) => (
                <div key={f.label} className="glass rounded-xl p-4">
                  <p className="text-2xl mb-1">{f.icon}</p>
                  <p className="text-xs text-white/70">{f.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right panel — auth form */}
        <div className="flex flex-col justify-center items-center flex-1 px-6 py-12">
          <div className="w-full max-w-md">
            {/* Mobile logo */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-14 h-14 rounded-full mx-auto mb-3 animate-glow"
                   style={{ background: '#F4CB66' }} />
              <h1 className="font-display text-3xl font-bold text-gradient">Zoe</h1>
            </div>

            <div className="card p-8">
              {/* Tab switcher */}
              <div className="flex rounded-xl p-1 mb-6"
                   style={{ background: 'var(--color-surface-2)' }}>
                {(['login', 'register'] as Mode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => { setMode(m); setError(''); }}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                      mode === m ? 'shadow-sm' : ''
                    }`}
                    style={{
                      background: mode === m ? 'var(--color-primary)' : 'transparent',
                      color: mode === m ? '#1E1E1E' : 'var(--color-text-muted)',
                    }}
                  >
                    {m === 'login' ? 'Sign In' : 'Join Zoe'}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="block text-sm font-medium mb-1.5"
                           style={{ color: 'var(--color-text)' }}>
                      Code Name
                    </label>
                    <input
                      type="text"
                      value={form.codeName}
                      onChange={(e) => setForm({ ...form, codeName: e.target.value })}
                      placeholder="Your unique identity"
                      required
                      minLength={3}
                      maxLength={50}
                      className="input"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-1.5"
                         style={{ color: 'var(--color-text)' }}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    required
                    className="input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5"
                         style={{ color: 'var(--color-text)' }}>
                    Password
                  </label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    className="input"
                  />
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="block text-sm font-medium mb-1.5"
                           style={{ color: 'var(--color-text)' }}>
                      Bio <span style={{ color: 'var(--color-text-muted)' }}>(optional)</span>
                    </label>
                    <textarea
                      value={form.bio}
                      onChange={(e) => setForm({ ...form, bio: e.target.value })}
                      placeholder="Tell the constellation who you are..."
                      rows={2}
                      maxLength={500}
                      className="input resize-none"
                    />
                  </div>
                )}

                {error && (
                  <div className="rounded-xl px-4 py-3 text-sm animate-fade-in"
                       style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--color-error)' }}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full py-3 text-base"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                    </span>
                  ) : (
                    mode === 'login' ? 'Enter the Constellation ✨' : 'Join the Sanctuary 🌟'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
