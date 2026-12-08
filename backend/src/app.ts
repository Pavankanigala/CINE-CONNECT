import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import {
  AVAILABILITY_STATUSES,
  OPPORTUNITY_CATEGORIES,
  RECRUITER_TYPES,
  TALENT_PROFESSIONS,
} from './constants/taxonomy.js';
import { db } from './db/database.js';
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

const __dirname =
  typeof import.meta !== 'undefined' && typeof import.meta.url === 'string' && import.meta.url.length > 0
    ? path.dirname(fileURLToPath(import.meta.url))
    : process.cwd();
seedIfEmpty();

export const app = express();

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
app.use('/uploads', (req, res, next) => {
  if (req.path.toLowerCase().endsWith('.pdf')) {
    const cleanName = path.basename(req.path);
    const protectedRow = db
      .prepare(`SELECT 1 FROM talent_profiles WHERE portfolio_pdfs LIKE ? LIMIT 1`)
      .get(`%${cleanName}%`);
    if (protectedRow) {
      res.status(403).json({
        error: 'This Story/Script PDF is protected and can only be viewed with candidate authorization.',
      });
      return;
    }
  }
  next();
});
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

// Serve compiled React SPA when running standalone Node server (Render / Railway / Docker)
const FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');
if (!process.env.NETLIFY && fs.existsSync(FRONTEND_DIST)) {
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
