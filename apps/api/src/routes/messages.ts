import { Router, Response } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const SendMessageSchema = z.object({
  content: z.string().min(1).max(4000).optional(),
  mediaUrl: z.string().url().optional(),
  mediaType: z.string().optional(),
  recipientId: z.string().uuid().optional(),
  communityId: z.string().uuid().optional(),
}).refine((d) => d.recipientId ?? d.communityId, {
  message: 'Either recipientId or communityId is required',
}).refine((d) => d.content ?? d.mediaUrl, {
  message: 'Either content or mediaUrl is required',
});

// GET /messages/conversations — list DM conversations
router.get('/conversations', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;

    const conversations = await query<{
      other_user_id: string;
      other_code_name: string;
      other_avatar_url: string;
      other_is_online: boolean;
      last_message: string;
      last_timestamp: string;
      unread_count: number;
    }>(
      `SELECT
         CASE WHEN m.sender_id = $1 THEN m.recipient_id ELSE m.sender_id END AS other_user_id,
         u.code_name AS other_code_name,
         u.avatar_url AS other_avatar_url,
         u.is_online AS other_is_online,
         m.content AS last_message,
         m.timestamp AS last_timestamp,
         COUNT(CASE WHEN m.recipient_id = $1 AND m.is_read = FALSE THEN 1 END) AS unread_count
       FROM messages m
       JOIN users u ON u.id = CASE WHEN m.sender_id = $1 THEN m.recipient_id ELSE m.sender_id END
       WHERE (m.sender_id = $1 OR m.recipient_id = $1)
         AND m.community_id IS NULL
       GROUP BY other_user_id, u.code_name, u.avatar_url, u.is_online, m.content, m.timestamp
       ORDER BY m.timestamp DESC`,
      [userId]
    );

    res.json(
      conversations.map((c) => ({
        otherUserId: c.other_user_id,
        otherCodeName: c.other_code_name,
        otherAvatarUrl: c.other_avatar_url,
        otherIsOnline: c.other_is_online,
        lastMessage: c.last_message,
        lastTimestamp: c.last_timestamp,
        unreadCount: Number(c.unread_count),
      }))
    );
  } catch (err) {
    console.error('List conversations error:', err);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// GET /messages/dm/:userId — get DM thread
router.get('/dm/:userId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const myId = req.user!.userId;
    const otherId = req.params['userId'];
    const limit = parseInt(String(req.query['limit'] ?? '50'));
    const before = req.query['before'] as string | undefined;

    const messages = await query<{
      id: string;
      sender_id: string;
      sender_code_name: string;
      sender_avatar_url: string;
      content: string;
      media_url: string;
      media_type: string;
      is_read: boolean;
      timestamp: string;
    }>(
      `SELECT m.id, m.sender_id, u.code_name AS sender_code_name, u.avatar_url AS sender_avatar_url,
              m.content, m.media_url, m.media_type, m.is_read, m.timestamp
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE ((m.sender_id = $1 AND m.recipient_id = $2)
           OR (m.sender_id = $2 AND m.recipient_id = $1))
         AND m.community_id IS NULL
         ${before ? 'AND m.timestamp < $4' : ''}
       ORDER BY m.timestamp DESC
       LIMIT $3`,
      before ? [myId, otherId, limit, before] : [myId, otherId, limit]
    );

    // Mark as read
    await query(
      `UPDATE messages SET is_read = TRUE
       WHERE sender_id = $1 AND recipient_id = $2 AND is_read = FALSE`,
      [otherId, myId]
    );

    res.json(messages.reverse().map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      senderCodeName: m.sender_code_name,
      senderAvatarUrl: m.sender_avatar_url,
      content: m.content,
      mediaUrl: m.media_url,
      mediaType: m.media_type,
      isRead: m.is_read,
      timestamp: m.timestamp,
    })));
  } catch (err) {
    console.error('Get DM thread error:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// GET /messages/community/:communityId — get community messages
router.get('/community/:communityId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const communityId = req.params['communityId'];
    const limit = parseInt(String(req.query['limit'] ?? '50'));
    const before = req.query['before'] as string | undefined;

    const messages = await query<{
      id: string;
      sender_id: string;
      sender_code_name: string;
      sender_avatar_url: string;
      content: string;
      media_url: string;
      media_type: string;
      timestamp: string;
    }>(
      `SELECT m.id, m.sender_id, u.code_name AS sender_code_name, u.avatar_url AS sender_avatar_url,
              m.content, m.media_url, m.media_type, m.timestamp
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.community_id = $1
         ${before ? 'AND m.timestamp < $3' : ''}
       ORDER BY m.timestamp DESC
       LIMIT $2`,
      before ? [communityId, limit, before] : [communityId, limit]
    );

    res.json(messages.reverse().map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      senderCodeName: m.sender_code_name,
      senderAvatarUrl: m.sender_avatar_url,
      content: m.content,
      mediaUrl: m.media_url,
      mediaType: m.media_type,
      timestamp: m.timestamp,
    })));
  } catch (err) {
    console.error('Get community messages error:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// POST /messages — send a message
router.post('/', authenticateToken, validateBody(SendMessageSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { content, mediaUrl, mediaType, recipientId, communityId } =
      req.body as z.infer<typeof SendMessageSchema>;
    const senderId = req.user!.userId;

    const message = await queryOne<{
      id: string;
      sender_id: string;
      recipient_id: string;
      community_id: string;
      content: string;
      media_url: string;
      timestamp: string;
    }>(
      `INSERT INTO messages (sender_id, recipient_id, community_id, content, media_url, media_type)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, sender_id, recipient_id, community_id, content, media_url, timestamp`,
      [senderId, recipientId ?? null, communityId ?? null, content ?? null, mediaUrl ?? null, mediaType ?? null]
    );

    res.status(201).json(message);
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

export default router;
