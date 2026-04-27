import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { query, queryOne } from '../database/connection';
import { AuthPayload } from '../middleware/auth';

// Track online users: userId -> socketId
const onlineUsers = new Map<string, string>();

export interface SocketWithUser extends Socket {
  user?: AuthPayload;
}

export function registerSocketHandlers(io: Server): void {
  // ── Authentication middleware ──────────────────────────────
  io.use((socket: SocketWithUser, next) => {
    const token =
      socket.handshake.auth['token'] as string | undefined ??
      (socket.handshake.headers['authorization'] as string | undefined)?.replace('Bearer ', '');

    if (!token) {
      next(new Error('Authentication required'));
      return;
    }

    try {
      const secret = process.env.JWT_SECRET ?? 'fallback-secret';
      const payload = jwt.verify(token, secret) as AuthPayload;
      socket.user = payload;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: SocketWithUser) => {
    const user = socket.user!;
    console.log(`🔌 User connected: ${user.codeName} (${socket.id})`);

    // Register user as online
    onlineUsers.set(user.userId, socket.id);

    // Update DB presence
    query('UPDATE users SET is_online = TRUE, last_seen = NOW() WHERE id = $1', [user.userId]).catch(
      console.error
    );

    // Broadcast presence update
    io.emit('presence:update', {
      userId: user.userId,
      codeName: user.codeName,
      isOnline: true,
    });

    // ── Join personal room ─────────────────────────────────
    void socket.join(`user:${user.userId}`);

    // ── Join community rooms ───────────────────────────────
    socket.on('communities:join', async (communityIds: string[]) => {
      for (const id of communityIds) {
        await socket.join(`community:${id}`);
      }
    });

    // ── Direct Messages ────────────────────────────────────
    socket.on(
      'message:send',
      async (data: {
        recipientId?: string;
        communityId?: string;
        content?: string;
        mediaUrl?: string;
        mediaType?: string;
        tempId?: string;
      }) => {
        try {
          const { recipientId, communityId, content, mediaUrl, mediaType, tempId } = data;

          if (!content && !mediaUrl) return;
          if (!recipientId && !communityId) return;

          const message = await queryOne<{
            id: string;
            sender_id: string;
            recipient_id: string;
            community_id: string;
            content: string;
            media_url: string;
            media_type: string;
            timestamp: string;
          }>(
            `INSERT INTO messages (sender_id, recipient_id, community_id, content, media_url, media_type)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, sender_id, recipient_id, community_id, content, media_url, media_type, timestamp`,
            [
              user.userId,
              recipientId ?? null,
              communityId ?? null,
              content ?? null,
              mediaUrl ?? null,
              mediaType ?? null,
            ]
          );

          if (!message) return;

          const payload = {
            id: message.id,
            senderId: message.sender_id,
            senderCodeName: user.codeName,
            recipientId: message.recipient_id,
            communityId: message.community_id,
            content: message.content,
            mediaUrl: message.media_url,
            mediaType: message.media_type,
            timestamp: message.timestamp,
            tempId,
          };

          if (communityId) {
            // Broadcast to community room
            io.to(`community:${communityId}`).emit('message:new', payload);
          } else if (recipientId) {
            // Send to recipient's personal room
            io.to(`user:${recipientId}`).emit('message:new', payload);
            // Echo back to sender
            socket.emit('message:new', payload);

            // Create notification for recipient
            await queryOne(
              `INSERT INTO notifications (user_id, type, title, content, data)
               VALUES ($1, 'message', $2, $3, $4)`,
              [
                recipientId,
                `New message from ${user.codeName}`,
                content ?? '📎 Media',
                JSON.stringify({ senderId: user.userId, messageId: message.id }),
              ]
            );

            // Notify recipient of new notification
            io.to(`user:${recipientId}`).emit('notification:new', {
              type: 'message',
              title: `New message from ${user.codeName}`,
              content: content ?? '📎 Media',
            });
          }
        } catch (err) {
          console.error('Socket message:send error:', err);
          socket.emit('error', { message: 'Failed to send message' });
        }
      }
    );

    // ── Typing indicators ──────────────────────────────────
    socket.on('typing:start', (data: { recipientId?: string; communityId?: string }) => {
      const payload = { userId: user.userId, codeName: user.codeName };
      if (data.communityId) {
        socket.to(`community:${data.communityId}`).emit('typing:start', payload);
      } else if (data.recipientId) {
        io.to(`user:${data.recipientId}`).emit('typing:start', payload);
      }
    });

    socket.on('typing:stop', (data: { recipientId?: string; communityId?: string }) => {
      const payload = { userId: user.userId };
      if (data.communityId) {
        socket.to(`community:${data.communityId}`).emit('typing:stop', payload);
      } else if (data.recipientId) {
        io.to(`user:${data.recipientId}`).emit('typing:stop', payload);
      }
    });

    // ── Notes (real-time wall) ─────────────────────────────
    socket.on('note:new', (note: { id: string; content: string; expiresAt: string }) => {
      io.emit('note:new', {
        ...note,
        userId: user.userId,
        codeName: user.codeName,
      });
    });

    // ── Flares ─────────────────────────────────────────────
    socket.on('flare:new', (flare: { id: string; description: string; location?: string; expiresAt: string }) => {
      io.emit('flare:new', {
        ...flare,
        userId: user.userId,
        codeName: user.codeName,
      });
    });

    // ── Constellation presence ─────────────────────────────
    socket.on('constellation:ping', () => {
      const onlineList = Array.from(onlineUsers.keys());
      socket.emit('constellation:users', onlineList);
    });

    // ── Disconnect ─────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${user.codeName}`);
      onlineUsers.delete(user.userId);

      query('UPDATE users SET is_online = FALSE, last_seen = NOW() WHERE id = $1', [
        user.userId,
      ]).catch(console.error);

      io.emit('presence:update', {
        userId: user.userId,
        codeName: user.codeName,
        isOnline: false,
      });
    });
  });
}

export function getOnlineUsers(): string[] {
  return Array.from(onlineUsers.keys());
}
