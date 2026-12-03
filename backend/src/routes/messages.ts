import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { requireAuth, type AuthRequest } from '../utils/auth.js';
import { createNotification } from '../utils/profile.js';

const router = Router();

router.get('/conversations', requireAuth, (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const rows = db
    .prepare(
      `SELECT m.*,
              s.full_name AS sender_name, s.avatar_url AS sender_avatar, s.role AS sender_role, s.account_verified AS sender_verified,
              r.full_name AS receiver_name, r.avatar_url AS receiver_avatar, r.role AS receiver_role, r.account_verified AS receiver_verified
       FROM messages m
       JOIN users s ON s.id = m.sender_id
       JOIN users r ON r.id = m.receiver_id
       WHERE m.sender_id = ? OR m.receiver_id = ?
       ORDER BY m.created_at DESC`
    )
    .all(userId, userId) as Array<Record<string, unknown>>;

  const threadsMap = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    const isSender = row.sender_id === userId;
    const partnerId = String(isSender ? row.receiver_id : row.sender_id);
    if (!threadsMap.has(partnerId)) {
      threadsMap.set(partnerId, {
        partnerId,
        partnerName: isSender ? row.receiver_name : row.sender_name,
        partnerAvatar: isSender ? row.receiver_avatar : row.sender_avatar,
        partnerRole: isSender ? row.receiver_role : row.sender_role,
        partnerVerified: Boolean(isSender ? row.receiver_verified : row.sender_verified),
        lastMessage: row.body,
        lastMessageAt: row.created_at,
        unreadCount: !isSender && row.is_read === 0 ? 1 : 0,
      });
    } else if (!isSender && row.is_read === 0) {
      const existing = threadsMap.get(partnerId)!;
      existing.unreadCount = Number(existing.unreadCount) + 1;
    }
  }

  res.json({ conversations: Array.from(threadsMap.values()) });
});

router.get('/thread/:partnerId', requireAuth, (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const partnerId = String(req.params.partnerId);

  db.prepare(
    `UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0`
  ).run(partnerId, userId);

  const partner = db
    .prepare(
      `SELECT id, full_name, avatar_url, role, account_verified FROM users WHERE id = ?`
    )
    .get(partnerId);

  const messages = db
    .prepare(
      `SELECT * FROM messages
       WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC`
    )
    .all(userId, partnerId, partnerId, userId);

  res.json({ partner, messages });
});

router.post('/', requireAuth, (req: AuthRequest, res) => {
  const { receiverId, body, opportunityId } = req.body as {
    receiverId?: string;
    body?: string;
    opportunityId?: string;
  };

  if (!receiverId || !body || !body.trim()) {
    res.status(400).json({ error: 'Recipient and message body are required' });
    return;
  }

  const receiver = db.prepare(`SELECT id, full_name FROM users WHERE id = ?`).get(receiverId) as
    | { id: string; full_name: string }
    | undefined;
  if (!receiver) {
    res.status(404).json({ error: 'Recipient not found' });
    return;
  }

  const id = `msg_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(
    `INSERT INTO messages (id, sender_id, receiver_id, opportunity_id, body)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, req.user!.id, receiverId, opportunityId || '', body.trim());

  createNotification(
    receiverId,
    `New Message from ${req.user!.full_name}`,
    body.trim().slice(0, 90),
    'message',
    `/messages?with=${req.user!.id}`
  );

  const saved = db.prepare(`SELECT * FROM messages WHERE id = ?`).get(id);
  res.status(201).json({ message: saved });
});

router.get('/notifications', requireAuth, (req: AuthRequest, res) => {
  const notifications = db
    .prepare(`SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`)
    .all(req.user!.id);
  res.json({ notifications });
});

router.get('/dispatches', requireAuth, (req: AuthRequest, res) => {
  const dispatches = db
    .prepare(
      `SELECT d.*, o.project_name, o.required_talent, o.location
       FROM notification_dispatches d
       LEFT JOIN opportunities o ON o.id = d.opportunity_id
       WHERE d.user_id = ?
       ORDER BY d.created_at DESC
       LIMIT 40`
    )
    .all(req.user!.id);
  res.json({ dispatches });
});

router.post('/notifications/read-all', requireAuth, (req: AuthRequest, res) => {
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`).run(req.user!.id);
  res.json({ ok: true });
});

export default router;
