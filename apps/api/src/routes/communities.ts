import { Router, Response } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../database/connection';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const CreateCommunitySchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().max(1000).optional(),
  headerImage: z.string().url().optional(),
  entryQuestions: z.array(z.string()).max(5).optional(),
});

// GET /communities — list approved communities
router.get('/', authenticateToken, async (_req: AuthRequest, res: Response) => {
  try {
    const communities = await query<{
      id: string;
      name: string;
      description: string;
      header_image: string;
      admin_id: string;
      admin_code_name: string;
      entry_questions: string[];
      member_count: number;
      created_at: string;
    }>(
      `SELECT c.id, c.name, c.description, c.header_image, c.admin_id,
              u.code_name AS admin_code_name, c.entry_questions, c.member_count, c.created_at
       FROM communities c
       LEFT JOIN users u ON u.id = c.admin_id
       WHERE c.is_approved = TRUE
       ORDER BY c.member_count DESC, c.created_at DESC`
    );

    res.json(
      communities.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        headerImage: c.header_image,
        adminId: c.admin_id,
        adminCodeName: c.admin_code_name,
        entryQuestions: c.entry_questions,
        memberCount: c.member_count,
        createdAt: c.created_at,
      }))
    );
  } catch (err) {
    console.error('List communities error:', err);
    res.status(500).json({ error: 'Failed to fetch communities' });
  }
});

// GET /communities/:id — get community details
router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const community = await queryOne<{
      id: string;
      name: string;
      description: string;
      header_image: string;
      admin_id: string;
      entry_questions: string[];
      member_count: number;
      is_approved: boolean;
      created_at: string;
    }>(
      `SELECT id, name, description, header_image, admin_id, entry_questions, member_count, is_approved, created_at
       FROM communities WHERE id = $1`,
      [req.params['id']]
    );

    if (!community) {
      res.status(404).json({ error: 'Community not found' });
      return;
    }

    const members = await query<{
      id: string;
      code_name: string;
      avatar_url: string;
      is_online: boolean;
      role: string;
      joined_at: string;
    }>(
      `SELECT u.id, u.code_name, u.avatar_url, u.is_online, cm.role, cm.joined_at
       FROM community_members cm
       JOIN users u ON u.id = cm.user_id
       WHERE cm.community_id = $1
       ORDER BY cm.joined_at ASC`,
      [req.params['id']]
    );

    res.json({
      id: community.id,
      name: community.name,
      description: community.description,
      headerImage: community.header_image,
      adminId: community.admin_id,
      entryQuestions: community.entry_questions,
      memberCount: community.member_count,
      isApproved: community.is_approved,
      createdAt: community.created_at,
      members: members.map((m) => ({
        id: m.id,
        codeName: m.code_name,
        avatarUrl: m.avatar_url,
        isOnline: m.is_online,
        role: m.role,
        joinedAt: m.joined_at,
      })),
    });
  } catch (err) {
    console.error('Get community error:', err);
    res.status(500).json({ error: 'Failed to fetch community' });
  }
});

// POST /communities — create community (pending approval)
router.post('/', authenticateToken, validateBody(CreateCommunitySchema), async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, headerImage, entryQuestions } = req.body as z.infer<typeof CreateCommunitySchema>;
    const adminId = req.user!.userId;

    const community = await queryOne<{ id: string; name: string }>(
      `INSERT INTO communities (name, description, header_image, admin_id, entry_questions)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name`,
      [name, description ?? null, headerImage ?? null, adminId, JSON.stringify(entryQuestions ?? [])]
    );

    if (!community) {
      res.status(500).json({ error: 'Failed to create community' });
      return;
    }

    // Auto-add creator as admin member
    await query(
      `INSERT INTO community_members (user_id, community_id, role) VALUES ($1, $2, 'admin')`,
      [adminId, community.id]
    );

    res.status(201).json({
      ...community,
      message: 'Community created and pending approval',
    });
  } catch (err) {
    console.error('Create community error:', err);
    res.status(500).json({ error: 'Failed to create community' });
  }
});

// POST /communities/:id/join — join a community
router.post('/:id/join', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const communityId = req.params['id'];

    const community = await queryOne<{ id: string; is_approved: boolean }>(
      'SELECT id, is_approved FROM communities WHERE id = $1',
      [communityId]
    );

    if (!community) {
      res.status(404).json({ error: 'Community not found' });
      return;
    }

    if (!community.is_approved) {
      res.status(403).json({ error: 'Community is not yet approved' });
      return;
    }

    await query(
      `INSERT INTO community_members (user_id, community_id) VALUES ($1, $2)
       ON CONFLICT (user_id, community_id) DO NOTHING`,
      [userId, communityId]
    );

    await query(
      `UPDATE communities SET member_count = member_count + 1 WHERE id = $1`,
      [communityId]
    );

    res.json({ message: 'Joined community successfully' });
  } catch (err) {
    console.error('Join community error:', err);
    res.status(500).json({ error: 'Failed to join community' });
  }
});

// POST /communities/:id/approve — admin only
router.post('/:id/approve', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const updated = await queryOne<{ id: string; name: string; is_approved: boolean }>(
      `UPDATE communities SET is_approved = TRUE WHERE id = $1
       RETURNING id, name, is_approved`,
      [req.params['id']]
    );

    if (!updated) {
      res.status(404).json({ error: 'Community not found' });
      return;
    }

    res.json(updated);
  } catch (err) {
    console.error('Approve community error:', err);
    res.status(500).json({ error: 'Failed to approve community' });
  }
});

export default router;
