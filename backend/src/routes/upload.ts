import { Router } from 'express';
import { uploadMiddleware } from '../middleware/upload.js';
import { requireAuth } from '../utils/auth.js';

const router = Router();

router.post('/', requireAuth, uploadMiddleware.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({
    url,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
  });
});

export default router;
