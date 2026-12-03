import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { TALENT_PROFESSIONS, RECRUITER_TYPES, OPPORTUNITY_CATEGORIES, AVAILABILITY_STATUSES } from './constants/taxonomy.js';
import { seedIfEmpty } from './db/seed.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import hiringRouter from './routes/hiring.js';
import messagesRouter from './routes/messages.js';
import opportunitiesRouter from './routes/opportunities.js';
import productionsRouter from './routes/productions.js';
import talentRouter from './routes/talent.js';
import uploadRouter from './routes/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
seedIfEmpty();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CineConnect API', timestamp: new Date().toISOString() });
});

app.get('/api/taxonomy', (_req, res) => {
  res.json({
    professions: TALENT_PROFESSIONS,
    recruiterTypes: RECRUITER_TYPES,
    opportunityCategories: OPPORTUNITY_CATEGORIES,
    availabilityStatuses: AVAILABILITY_STATUSES,
  });
});

app.use('/api/auth', authRouter);
app.use('/api/talent', talentRouter);
app.use('/api/productions', productionsRouter);
app.use('/api/opportunities', opportunitiesRouter);
app.use('/api', hiringRouter);
app.use('/api/messages', messagesRouter);
app.use('/api', adminRouter);
app.use('/api/upload', uploadRouter);

// Serve compiled React SPA in production
const FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[API Error]', err.message);
  res.status(400).json({ error: err.message || 'Unexpected server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🎬 CineConnect API running on http://0.0.0.0:${PORT}`);
});
