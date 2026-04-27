import React, { useState, useEffect } from 'react';
import { useAuthStore, Note } from '../lib/store';
import { notesApi } from '../lib/api';
import { getSocket, socketEvents } from '../lib/socket';

export default function NoteWall() {
  const { user } = useAuthStore();
  const [notes, setNotes] = useState<Note[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    notesApi.list()
      .then((res) => setNotes(res.data as Note[]))
      .catch(console.error)
      .finally(() => setLoading(false));

    const socket = getSocket();
    const handleNewNote = (note: Note) => {
      setNotes((prev) => [note, ...prev].slice(0, 50));
    };
    socket.on('note:new', handleNewNote);
    return () => { socket.off('note:new', handleNewNote); };
  }, []);

  const postNote = async () => {
    if (!input.trim() || posting) return;
    setPosting(true);
    try {
      const res = await notesApi.create({ content: input.trim() });
      const note = res.data as Note;
      socketEvents.newNote({ id: note.id, content: note.content, expiresAt: note.expiresAt });
      setInput('');
    } catch (err) {
      console.error('Post note error:', err);
    } finally {
      setPosting(false);
    }
  };

  const deleteNote = async (id: string) => {
    try {
      await notesApi.delete(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.error('Delete note error:', err);
    }
  };

  const timeLeft = (expiresAt: string) => {
    const diff = new Date(expiresAt).getTime() - Date.now();
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    if (hours > 0) return `${hours}h left`;
    if (mins > 0) return `${mins}m left`;
    return 'Expiring...';
  };

  return (
    <div className="space-y-4">
      {/* Compose */}
      <div className="card p-4">
        <p className="text-sm font-medium mb-3" style={{ color: 'var(--color-text)' }}>
          ✍️ Drop a note — it vanishes in 24h
        </p>
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What's on your mind? Share your vibe..."
            rows={2}
            maxLength={500}
            className="input flex-1 resize-none"
          />
          <button
            onClick={postNote}
            disabled={!input.trim() || posting}
            className="btn-primary px-4 self-end"
          >
            {posting ? '...' : 'Post'}
          </button>
        </div>
        <p className="text-xs mt-1 text-right" style={{ color: 'var(--color-text-muted)' }}>
          {input.length}/500
        </p>
      </div>

      {/* Notes feed */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 rounded-full animate-spin"
               style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
          <p className="text-4xl mb-3">📝</p>
          <p className="text-sm">No notes yet. Be the first to share!</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <div key={note.id} className="card p-4 animate-fade-in">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                       style={{ background: 'var(--color-primary)', color: '#1E1E1E' }}>
                    {note.codeName[0]?.toUpperCase()}
                  </div>
                  <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                    {note.codeName}
                  </span>
                </div>
                {note.userId === user?.id && (
                  <button
                    onClick={() => deleteNote(note.id)}
                    className="text-xs opacity-50 hover:opacity-100 transition-opacity"
                    style={{ color: 'var(--color-error)' }}
                  >
                    ✕
                  </button>
                )}
              </div>
              <p className="text-sm leading-relaxed mb-3" style={{ color: 'var(--color-text)' }}>
                {note.content}
              </p>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                ⏳ {timeLeft(note.expiresAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
