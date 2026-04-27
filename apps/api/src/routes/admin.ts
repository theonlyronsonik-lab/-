import { Router, Response } from 'express';
import { query } from '../database/connection';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /admin/communities/pending — list pending communities
router.get('/communities/pending', authenticateToken, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const communities = await query<{
      id: string;
      name: string;
      description: string;
      admin_id: string;
      admin_code_name: string;
      member_count: number;
      created_at: string;
    }>(
      `SELECT c.id, c.name, c.description, c.admin_id, u.code_name AS admin_code_name,
              c.member_count, c.created_at
       FROM communities c
       LEFT JOIN users u ON u.id = c.admin_id
       WHERE c.is_approved = FALSE
       ORDER BY c.created_at ASC`
    );

    res.json(
      communities.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        adminId: c.admin_id,
        adminCodeName: c.admin_code_name,
        memberCount: c.member_count,
        createdAt: c.created_at,
      }))
    );
  } catch (err) {
    console.error('Admin pending communities error:', err);
    res.status(500).json({ error: 'Failed to fetch pending communities' });
  }
});

// GET /admin/stats — platform stats
router.get('/stats', authenticateToken, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [userStats] = await query<{ total: number; online: number }>(
      `SELECT COUNT(*) AS total, COUNT(CASE WHEN is_online THEN 1 END) AS online FROM users`
    );
    const [communityStats] = await query<{ total: number; approved: number }>(
      `SELECT COUNT(*) AS total, COUNT(CASE WHEN is_approved THEN 1 END) AS approved FROM communities`
    );
    const [messageStats] = await query<{ total: number; today: number }>(
      `SELECT COUNT(*) AS total,
              COUNT(CASE WHEN timestamp > NOW() - INTERVAL '24 hours' THEN 1 END) AS today
       FROM messages`
    );

    res.json({
      users: { total: Number(userStats?.total ?? 0), online: Number(userStats?.online ?? 0) },
      communities: { total: Number(communityStats?.total ?? 0), approved: Number(communityStats?.approved ?? 0) },
      messages: { total: Number(messageStats?.total ?? 0), today: Number(messageStats?.today ?? 0) },
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

export default router;
