import { Router, Response } from 'express';
import { query, queryOne } from '../database/connection';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// Predefined quest templates (in production, these would be AI-generated)
const QUEST_TEMPLATES = [
  { type: 'social', title: 'Start a Conversation', description: 'Send a message to someone you haven\'t talked to in a while.', xpReward: 15 },
  { type: 'community', title: 'Community Explorer', description: 'Visit and engage in 2 different communities today.', xpReward: 20 },
  { type: 'creative', title: 'Share Your Vibe', description: 'Post a note that captures your current mood or energy.', xpReward: 10 },
  { type: 'connection', title: 'Spark a Flare', description: 'Create a flare and invite others to join your space.', xpReward: 25 },
  { type: 'reflection', title: 'Daily Check-In', description: 'Update your bio with something new you\'re excited about.', xpReward: 10 },
  { type: 'social', title: 'Constellation Gazer', description: 'Check the constellation map and reach out to an online user.', xpReward: 15 },
  { type: 'community', title: 'Welcome Wagon', description: 'Welcome a new member in any community you\'re part of.', xpReward: 20 },
  { type: 'creative', title: 'Mood Architect', description: 'Share 3 notes throughout the day to document your journey.', xpReward: 30 },
];

// GET /quests — get user's active quests
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;

    // Check if user has quests for today
    let quests = await query<{
      id: string;
      user_id: string;
      type: string;
      title: string;
      description: string;
      xp_reward: number;
      completed: boolean;
      completed_at: string;
      expires_at: string;
      created_at: string;
    }>(
      `SELECT id, user_id, type, title, description, xp_reward, completed, completed_at, expires_at, created_at
       FROM quests
       WHERE user_id = $1 AND expires_at > NOW()
       ORDER BY created_at ASC`,
      [userId]
    );

    // Generate daily quests if none exist
    if (quests.length === 0) {
      const shuffled = [...QUEST_TEMPLATES].sort(() => Math.random() - 0.5).slice(0, 3);
      const tomorrow = new Date();
      tomorrow.setHours(23, 59, 59, 999);

      for (const template of shuffled) {
        await queryOne(
          `INSERT INTO quests (user_id, type, title, description, xp_reward, expires_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [userId, template.type, template.title, template.description, template.xpReward, tomorrow.toISOString()]
        );
      }

      quests = await query(
        `SELECT id, user_id, type, title, description, xp_reward, completed, completed_at, expires_at, created_at
         FROM quests
         WHERE user_id = $1 AND expires_at > NOW()
         ORDER BY created_at ASC`,
        [userId]
      );
    }

    res.json(
      quests.map((q) => ({
        id: q.id,
        userId: q.user_id,
        type: q.type,
        title: q.title,
        description: q.description,
        xpReward: q.xp_reward,
        completed: q.completed,
        completedAt: q.completed_at,
        expiresAt: q.expires_at,
        createdAt: q.created_at,
      }))
    );
  } catch (err) {
    console.error('Get quests error:', err);
    res.status(500).json({ error: 'Failed to fetch quests' });
  }
});

// POST /quests/:id/complete — mark quest as complete
router.post('/:id/complete', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const questId = req.params['id'];

    const quest = await queryOne<{
      id: string;
      completed: boolean;
      xp_reward: number;
    }>(
      `SELECT id, completed, xp_reward FROM quests WHERE id = $1 AND user_id = $2`,
      [questId, userId]
    );

    if (!quest) {
      res.status(404).json({ error: 'Quest not found' });
      return;
    }

    if (quest.completed) {
      res.status(409).json({ error: 'Quest already completed' });
      return;
    }

    await queryOne(
      `UPDATE quests SET completed = TRUE, completed_at = NOW() WHERE id = $1`,
      [questId]
    );

    // Award vibrancy points
    await query(
      `UPDATE users SET vibrancy = vibrancy + $1 WHERE id = $2`,
      [quest.xp_reward, userId]
    );

    res.json({ message: 'Quest completed!', xpAwarded: quest.xp_reward });
  } catch (err) {
    console.error('Complete quest error:', err);
    res.status(500).json({ error: 'Failed to complete quest' });
  }
});

export default router;
