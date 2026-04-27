import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';

import { initializeDatabase } from './database/connection';
import { errorHandler, notFound } from './middleware/errorHandler';
import { registerSocketHandlers } from './socket/handlers';

import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import communityRoutes from './routes/communities';
import messageRoutes from './routes/messages';
import noteRoutes from './routes/notes';
import flareRoutes from './routes/flares';
import questRoutes from './routes/quests';
import notificationRoutes from './routes/notifications';
import adminRoutes from './routes/admin';

const app = express();
const httpServer = createServer(app);

// ── CORS ──────────────────────────────────────────────────────
const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:3000';
const corsOptions: cors.CorsOptions = {
  origin: [corsOrigin, 'http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Socket.io ─────────────────────────────────────────────────
const io = new SocketIOServer(httpServer, {
  cors: corsOptions,
  transports: ['websocket', 'polling'],
});

registerSocketHandlers(io);

// ── Health check ──────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'zoe-api',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ── API Routes ────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/communities', communityRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/flares', flareRoutes);
app.use('/api/quests', questRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// ── 404 & Error handlers ──────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────────
const PORT = parseInt(process.env.PORT ?? '4000', 10);

async function start(): Promise<void> {
  try {
    if (process.env.DATABASE_URL) {
      await initializeDatabase();
    } else {
      console.warn('⚠️  DATABASE_URL not set — skipping DB initialization');
    }

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`
╔══════════════════════════════════════════╗
║          🌟 Zoe API Server               ║
║  Port:    ${PORT}                           ║
║  Env:     ${(process.env.NODE_ENV ?? 'development').padEnd(12)}              ║
║  Socket:  enabled                        ║
╚══════════════════════════════════════════╝
      `);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

void start();

export { app, io };
