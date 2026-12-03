import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import multer from 'multer';

function resolveWritableUploadsDir(): string {
  const preferred = process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : process.env.NETLIFY
      ? path.join(os.tmpdir(), 'cineconnect', 'uploads')
      : path.resolve(process.cwd(), 'uploads');

  try {
    if (!fs.existsSync(preferred)) {
      fs.mkdirSync(preferred, { recursive: true });
    }
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), 'cineconnect', 'uploads');
    if (!fs.existsSync(fallback)) {
      fs.mkdirSync(fallback, { recursive: true });
    }
    return fallback;
  }
}

export const UPLOADS_DIR = resolveWritableUploadsDir();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '';
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    cb(null, `${Date.now()}_${safeBase}${ext}`);
  },
});

const allowedMimePrefixes = ['image/', 'video/', 'application/pdf'];
const allowedExactMimes = [
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max for videos/photos/resumes
  },
  fileFilter: (_req, file, cb) => {
    const ok =
      allowedMimePrefixes.some((p) => file.mimetype.startsWith(p)) ||
      allowedExactMimes.includes(file.mimetype);
    if (ok) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Upload images, videos, or PDF/DOC resumes.'));
    }
  },
});
