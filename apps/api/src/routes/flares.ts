import { Router, Response } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const CreateFlareSchema = z.object({
  location: z.string().max(255).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  description: z.string().min(1).max(500),
  maxGuests: z.number().int().min(1).max(100).optional(),
  expiresInMinutes: z.number().int().min(15).max(480).optional(),
});

// GET /flares — get active flares
router.get('/', authenticateToken, async (_req: AuthRequest, res: Response) => {
  try {
    const flares = await query<{
      id: string;
      user_id: string;
      code_name: string;
      avatar_url: string;
      location: string;
      latitude: number;
      longitude: number;
      description: string;
      max_guests: number;
      expires_at: string;
      created_at: string;
    }>(
      `SELECT f.id, f.user_id, u.code_name, u.avatar_url,
              f.location, f.latitude, f.longitude, f.description,
              f.max_guests, f.expires_at, f.created_at
       FROM flares f
       JOIN users u ON u.id = f.user_id
       WHERE f.expires_at > NOW()
       ORDER BY f.created_at DESC`
    );

    res.json(
      flares.map((f) => ({
        id: f.id,
        userId: f.user_id,
        codeName: f.code_name,
        avatarUrl: f.avatar_url,
        location: f.location,
        latitude: f.latitude,
        longitude: f.longitude,
        description: f.description,
        maxGuests: f.max_guests,
        expiresAt: f.expires_at,
        createdAt: f.created_at,
      }))
    );
  } catch (err) {
    console.error('List flares error:', err);
    res.status(500).json({ error: 'Failed to fetch flares' });
  }
});

// POST /flares — create a flare
router.post('/', authenticateToken, validateBody(CreateFlareSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { location, latitude, longitude, description, maxGuests, expiresInMinutes } =
      req.body as z.infer<typeof CreateFlareSchema>;
    const userId = req.user!.userId;
    const expiresAt = new Date(Date.now() + (expiresInMinutes ?? 120) * 60 * 1000).toISOString();

    const flare = await queryOne<{
      id: string;
      user_id: string;
      location: string;
      description: string;
      expires_at: string;
      created_at: string;
    }>(
      `INSERT INTO flares (user_id, location, latitude, longitude, description, max_guests, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, user_id, location, description, expires_at, created_at`,
      [userId, location ?? null, latitude ?? null, longitude ?? null, description, maxGuests ?? 10, expiresAt]
    );

    res.status(201).json(flare);
  } catch (err) {
    console.error('Create flare error:', err);
    res.status(500).json({ error: 'Failed to create flare' });
  }
});

// DELETE /flares/:id — delete own flare
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const result = await queryOne<{ id: string }>(
      `DELETE FROM flares WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params['id'], userId]
    );

    if (!result) {
      res.status(404).json({ error: 'Flare not found or not yours' });
      return;
    }

    res.json({ message: 'Flare deleted' });
  } catch (err) {
    console.error('Delete flare error:', err);
    res.status(500).json({ error: 'Failed to delete flare' });
  }
});

export default router;
