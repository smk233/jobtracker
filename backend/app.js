import cors from 'cors';
import express from 'express';
import { createAuthRouter } from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import preferencesRoutes from './routes/preferencesRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createMailer } from './services/mailer.js';

export function createApp({ mailer = createMailer() } = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
  app.use(express.json({ limit: '32kb' }));
  app.use((req, _res, next) => {
    req.cookies = Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map((part) => {
      const separator = part.indexOf('=');
      const name = part.slice(0, separator).trim();
      const value = part.slice(separator + 1).trim();
      try { return [name, decodeURIComponent(value)]; } catch { return [name, '']; }
    }));
    next();
  });
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRouter({ mailer }));
  app.use('/api/admin', adminRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/interviews', interviewRoutes);
  app.use('/api/reminders', reminderRoutes);
  app.use('/api/preferences', preferencesRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
