import { Router, Response } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const UpdateProfileSchema = z.object({
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
});

// GET /users — list online users (for constellation map)
router.get('/', authenticateToken, async (_req: AuthRequest, res: Response) => {
  try {
    const users = await query<{
      id: string;
      code_name: string;
      bio: string;
      avatar_url: string;
      vibrancy: number;
      joy_score: number;
      is_online: boolean;
      last_seen: string;
    }>(
      `SELECT id, code_name, bio, avatar_url, vibrancy, joy_score, is_online, last_seen
       FROM users
       ORDER BY is_online DESC, last_seen DESC
       LIMIT 100`
    );

    res.json(
      users.map((u) => ({
        id: u.id,
        codeName: u.code_name,
        bio: u.bio,
        avatarUrl: u.avatar_url,
        vibrancy: u.vibrancy,
        joyScore: u.joy_score,
        isOnline: u.is_online,
        lastSeen: u.last_seen,
      }))
    );
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /users/:id — get user profile
router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await queryOne<{
      id: string;
      code_name: string;
      bio: string;
      avatar_url: string;
      vibrancy: number;
      joy_score: number;
      is_online: boolean;
      last_seen: string;
      created_at: string;
    }>(
      `SELECT id, code_name, bio, avatar_url, vibrancy, joy_score, is_online, last_seen, created_at
       FROM users WHERE id = $1`,
      [req.params['id']]
    );

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      id: user.id,
      codeName: user.code_name,
      bio: user.bio,
      avatarUrl: user.avatar_url,
      vibrancy: user.vibrancy,
      joyScore: user.joy_score,
      isOnline: user.is_online,
      lastSeen: user.last_seen,
      createdAt: user.created_at,
    });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// PATCH /users/me — update own profile
router.patch('/me', authenticateToken, validateBody(UpdateProfileSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { bio, avatarUrl } = req.body as z.infer<typeof UpdateProfileSchema>;
    const userId = req.user!.userId;

    const updated = await queryOne<{ id: string; code_name: string; bio: string; avatar_url: string }>(
      `UPDATE users SET
         bio        = COALESCE($1, bio),
         avatar_url = COALESCE($2, avatar_url)
       WHERE id = $3
       RETURNING id, code_name, bio, avatar_url`,
      [bio ?? null, avatarUrl ?? null, userId]
    );

    res.json(updated);
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;
