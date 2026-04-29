import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, queryOne } from '../database/connection';
import { signToken, authenticateToken, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

const RegisterSchema = z.object({
  codeName: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(8),
  bio: z.string().max(500).optional(),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// POST /auth/register
router.post('/register', validateBody(RegisterSchema), async (req: Request, res: Response) => {
  try {
    const { codeName, email, password, bio } = req.body as z.infer<typeof RegisterSchema>;

    const existing = await queryOne(
      'SELECT id FROM users WHERE email = $1 OR code_name = $2',
      [email, codeName]
    );
    if (existing) {
      res.status(409).json({ error: 'Email or code name already taken' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await queryOne<{
      id: string;
      code_name: string;
      email: string;
      is_admin: boolean;
    }>(
      `INSERT INTO users (code_name, email, password_hash, bio)
       VALUES ($1, $2, $3, $4)
       RETURNING id, code_name, email, is_admin`,
      [codeName, email, passwordHash, bio ?? null]
    );

    if (!user) {
      res.status(500).json({ error: 'Failed to create user' });
      return;
    }

    const token = signToken({
      userId: user.id,
      codeName: user.code_name,
      isAdmin: user.is_admin,
    });

    res.status(201).json({
      token,
      user: { id: user.id, codeName: user.code_name, email: user.email },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /auth/login
router.post('/login', validateBody(LoginSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as z.infer<typeof LoginSchema>;

    const user = await queryOne<{
      id: string;
      code_name: string;
      email: string;
      password_hash: string;
      is_admin: boolean;
      bio: string;
      avatar_url: string;
      vibrancy: number;
      joy_score: number;
    }>(
      `SELECT id, code_name, email, password_hash, is_admin, bio, avatar_url, vibrancy, joy_score
       FROM users WHERE email = $1`,
      [email]
    );

    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    // Update online status
    await query('UPDATE users SET is_online = TRUE, last_seen = NOW() WHERE id = $1', [user.id]);

    const token = signToken({
      userId: user.id,
      codeName: user.code_name,
      isAdmin: user.is_admin,
    });

    res.json({
      token,
      user: {
        id: user.id,
        codeName: user.code_name,
        email: user.email,
        bio: user.bio,
        avatarUrl: user.avatar_url,
        vibrancy: user.vibrancy,
        joyScore: user.joy_score,
        isAdmin: user.is_admin,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /auth/logout
router.post('/logout', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user) {
      await query('UPDATE users SET is_online = FALSE, last_seen = NOW() WHERE id = $1', [
        req.user.userId,
      ]);
    }
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Logout failed' });
  }
});

// GET /auth/me
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await queryOne<{
      id: string;
      code_name: string;
      email: string;
      bio: string;
      avatar_url: string;
      vibrancy: number;
      joy_score: number;
      is_admin: boolean;
      created_at: string;
    }>(
      `SELECT id, code_name, email, bio, avatar_url, vibrancy, joy_score, is_admin, created_at
       FROM users WHERE id = $1`,
      [req.user!.userId]
    );

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      id: user.id,
      codeName: user.code_name,
      email: user.email,
      bio: user.bio,
      avatarUrl: user.avatar_url,
      vibrancy: user.vibrancy,
      joyScore: user.joy_score,
      isAdmin: user.is_admin,
      createdAt: user.created_at,
    });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

export default router;
