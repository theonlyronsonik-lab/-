import React, { useState, useEffect } from 'react';
import { useAuthStore, Flare } from '../lib/store';
import { flaresApi } from '../lib/api';
import { getSocket, socketEvents } from '../lib/socket';

export default function FlareRadar() {
  const { user } = useAuthStore();
  const [flares, setFlares] = useState<Flare[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    description: '',
    location: '',
    maxGuests: 10,
    expiresInMinutes: 120,
  });

  useEffect(() => {
    flaresApi.list()
      .then((res) => setFlares(res.data as Flare[]))
      .catch(console.error)
      .finally(() => setLoading(false));

    const socket = getSocket();
    const handleNewFlare = (flare: Flare) => {
      setFlares((prev) => [flare, ...prev]);
    };
    socket.on('flare:new', handleNewFlare);
    return () => { socket.off('flare:new', handleNewFlare); };
  }, []);

  const createFlare = async () => {
    if (!form.description.trim()) return;
    try {
      const res = await flaresApi.create({
        description: form.description,
        location: form.location || undefined,
        maxGuests: form.maxGuests,
        expiresInMinutes: form.expiresInMinutes,
      });
      const flare = res.data as Flare;
      socketEvents.newFlare({
        id: flare.id,
        description: flare.description,
        location: flare.location,
        expiresAt: flare.expiresAt,
      });
      setShowCreate(false);
      setForm({ description: '', location: '', maxGuests: 10, expiresInMinutes: 120 });
    } catch (err) {
      console.error('Create flare error:', err);
    }
  };

  const deleteFlare = async (id: string) => {
    try {
      await flaresApi.delete(id);
      setFlares((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      console.error('Delete flare error:', err);
    }
  };

  const timeLeft = (expiresAt: string) => {
    const diff = new Date(expiresAt).getTime() - Date.now();
    if (diff <= 0) return 'Expired';
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold" style={{ color: 'var(--color-text)' }}>
          🔥 Active Flares
        </h3>
        <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-sm px-4 py-2">
          + Launch Flare
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="card p-4 animate-slide-up space-y-3">
          <h4 className="font-medium text-sm" style={{ color: 'var(--color-text)' }}>
            🚀 Launch a Flare
          </h4>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What's happening? Invite people to join..."
            rows={2}
            className="input resize-none"
          />
          <input
            type="text"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="Location (optional)"
            className="input"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs mb-1 block" style={{ color: 'var(--color-text-muted)' }}>
                Max guests
              </label>
              <input
                type="number"
                value={form.maxGuests}
                onChange={(e) => setForm({ ...form, maxGuests: parseInt(e.target.value) })}
                min={1} max={100}
                className="input"
              />
            </div>
            <div>
              <label className="text-xs mb-1 block" style={{ color: 'var(--color-text-muted)' }}>
                Duration (minutes)
              </label>
              <select
                value={form.expiresInMinutes}
                onChange={(e) => setForm({ ...form, expiresInMinutes: parseInt(e.target.value) })}
                className="input"
              >
                <option value={30}>30 min</option>
                <option value={60}>1 hour</option>
                <option value={120}>2 hours</option>
                <option value={240}>4 hours</option>
                <option value={480}>8 hours</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={createFlare} className="btn-primary flex-1">Launch 🔥</button>
            <button onClick={() => setShowCreate(false)} className="btn-ghost flex-1">Cancel</button>
          </div>
        </div>
      )}

      {/* Flares list */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 rounded-full animate-spin"
               style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
        </div>
      ) : flares.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
          <p className="text-4xl mb-3">🔥</p>
          <p className="text-sm">No active flares. Launch one to invite people!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {flares.map((flare) => (
            <div key={flare.id} className="card p-4 animate-fade-in">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                       style={{ background: 'rgba(255,107,53,0.15)', color: '#FF6B35' }}>
                    🔥
                  </div>
                  <div>
                    <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                      {flare.codeName}
                    </span>
                    {flare.location && (
                      <span className="text-xs ml-2" style={{ color: 'var(--color-text-muted)' }}>
                        📍 {flare.location}
                      </span>
                    )}
                  </div>
                </div>
                {flare.userId === user?.id && (
                  <button
                    onClick={() => deleteFlare(flare.id)}
                    className="text-xs opacity-50 hover:opacity-100"
                    style={{ color: 'var(--color-error)' }}
                  >
                    ✕
                  </button>
                )}
              </div>
              <p className="text-sm mb-3" style={{ color: 'var(--color-text)' }}>
                {flare.description}
              </p>
              <div className="flex items-center justify-between text-xs" style={{ color: 'var(--color-text-muted)' }}>
                <span>👥 Up to {flare.maxGuests} guests</span>
                <span>⏳ {timeLeft(flare.expiresAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
