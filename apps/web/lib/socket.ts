import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4000';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('zoe_token') : null;

    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('🔌 Socket connected:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.error('🔌 Socket connection error:', err.message);
    });
  }

  return socket;
}

export function connectSocket(token?: string): Socket {
  const s = getSocket();

  if (token && s.auth) {
    (s.auth as Record<string, string>)['token'] = token;
  }

  if (!s.connected) {
    s.connect();
  }

  return s;
}

export function disconnectSocket(): void {
  if (socket?.connected) {
    socket.disconnect();
  }
  socket = null;
}

// ── Typed event emitters ───────────────────────────────────────
export const socketEvents = {
  joinCommunities: (communityIds: string[]) => {
    getSocket().emit('communities:join', communityIds);
  },

  sendMessage: (data: {
    recipientId?: string;
    communityId?: string;
    content?: string;
    mediaUrl?: string;
    mediaType?: string;
    tempId?: string;
  }) => {
    getSocket().emit('message:send', data);
  },

  startTyping: (data: { recipientId?: string; communityId?: string }) => {
    getSocket().emit('typing:start', data);
  },

  stopTyping: (data: { recipientId?: string; communityId?: string }) => {
    getSocket().emit('typing:stop', data);
  },

  newNote: (note: { id: string; content: string; expiresAt: string }) => {
    getSocket().emit('note:new', note);
  },

  newFlare: (flare: { id: string; description: string; location?: string; expiresAt: string }) => {
    getSocket().emit('flare:new', flare);
  },

  pingConstellation: () => {
    getSocket().emit('constellation:ping');
  },
};

export default getSocket;
