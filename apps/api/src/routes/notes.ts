import { Router, Response } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const CreateNoteSchema = z.object({
  content: z.string().min(1).max(500),
});

// GET /notes — get active notes (not expired)
router.get('/', authenticateToken, async (_req: AuthRequest, res: Response) => {
  try {
    const notes = await query<{
      id: string;
      user_id: string;
      code_name: string;
      avatar_url: string;
      content: string;
      created_at: string;
      expires_at: string;
    }>(
      `SELECT n.id, n.user_id, u.code_name, u.avatar_url, n.content, n.created_at, n.expires_at
       FROM notes n
       JOIN users u ON u.id = n.user_id
       WHERE n.expires_at > NOW()
       ORDER BY n.created_at DESC
       LIMIT 50`
    );

    res.json(
      notes.map((n) => ({
        id: n.id,
        userId: n.user_id,
        codeName: n.code_name,
        avatarUrl: n.avatar_url,
        content: n.content,
        createdAt: n.created_at,
        expiresAt: n.expires_at,
      }))
    );
  } catch (err) {
    console.error('List notes error:', err);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// POST /notes — create a note
router.post('/', authenticateToken, validateBody(CreateNoteSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { content } = req.body as z.infer<typeof CreateNoteSchema>;
    const userId = req.user!.userId;

    const note = await queryOne<{
      id: string;
      user_id: string;
      content: string;
      created_at: string;
      expires_at: string;
    }>(
      `INSERT INTO notes (user_id, content)
       VALUES ($1, $2)
       RETURNING id, user_id, content, created_at, expires_at`,
      [userId, content]
    );

    res.status(201).json(note);
  } catch (err) {
    console.error('Create note error:', err);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// DELETE /notes/:id — delete own note
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const result = await queryOne<{ id: string }>(
      `DELETE FROM notes WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params['id'], userId]
    );

    if (!result) {
      res.status(404).json({ error: 'Note not found or not yours' });
      return;
    }

    res.json({ message: 'Note deleted' });
  } catch (err) {
    console.error('Delete note error:', err);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

export default router;
