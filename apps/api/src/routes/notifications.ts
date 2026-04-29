import { Router, Response } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const PushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  p256dh: z.string(),
  auth: z.string(),
});

// GET /notifications — get user notifications
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const limit = parseInt(String(req.query['limit'] ?? '30'));

    const notifications = await query<{
      id: string;
      type: string;
      title: string;
      content: string;
      data: Record<string, unknown>;
      is_read: boolean;
      created_at: string;
    }>(
      `SELECT id, type, title, content, data, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit]
    );

    res.json(
      notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        content: n.content,
        data: n.data,
        isRead: n.is_read,
        createdAt: n.created_at,
      }))
    );
  } catch (err) {
    console.error('Get notifications error:', err);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// POST /notifications/read-all — mark all as read
router.post('/read-all', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    await query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`,
      [req.user!.userId]
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    console.error('Read all notifications error:', err);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
});

// PATCH /notifications/:id/read — mark single notification as read
router.patch('/:id/read', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const result = await queryOne<{ id: string }>(
      `UPDATE notifications SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [req.params['id'], req.user!.userId]
    );

    if (!result) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }

    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    console.error('Read notification error:', err);
    res.status(500).json({ error: 'Failed to update notification' });
  }
});

// POST /notifications/subscribe — save push subscription
router.post('/subscribe', authenticateToken, validateBody(PushSubscriptionSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { endpoint, p256dh, auth } = req.body as z.infer<typeof PushSubscriptionSchema>;
    const userId = req.user!.userId;

    await queryOne(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE SET p256dh = $3, auth = $4`,
      [userId, endpoint, p256dh, auth]
    );

    res.status(201).json({ message: 'Push subscription saved' });
  } catch (err) {
    console.error('Subscribe push error:', err);
    res.status(500).json({ error: 'Failed to save push subscription' });
  }
});

export default router;
