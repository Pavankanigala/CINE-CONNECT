import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { db } from '../db/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'cineconnect-dev-secret-2026';

export interface AuthUser {
  id: string;
  email: string;
  phone: string | null;
  role: 'talent' | 'recruiter' | 'admin';
  full_name: string;
  avatar_url: string;
  email_verified: number;
  phone_verified: number;
  account_verified: number;
  status: string;
  subscription_tier: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

export function signToken(user: { id: string; role: string; email: string }): string {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function signPdfAccessToken(viewerId: string, talentId: string, index: number): string {
  return jwt.sign({ kind: 'pdf_access', viewerId, talentId, index }, JWT_SECRET, {
    expiresIn: '1h',
  });
}

export function verifyPdfAccessToken(
  token: string
): { viewerId: string; talentId: string; index: number } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      kind?: string;
      viewerId?: string;
      talentId?: string;
      index?: number;
    };
    if (
      payload.kind !== 'pdf_access' ||
      !payload.viewerId ||
      !payload.talentId ||
      typeof payload.index !== 'number'
    ) {
      return null;
    }
    return { viewerId: payload.viewerId, talentId: payload.talentId, index: payload.index };
  } catch {
    return null;
  }
}

export function getUserFromToken(token: string): AuthUser | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: string };
    if (!payload.sub) return null;
    const row = db
      .prepare(
        `SELECT id, email, phone, role, full_name, avatar_url,
                email_verified, phone_verified, account_verified, status, subscription_tier
         FROM users WHERE id = ?`
      )
      .get(payload.sub) as AuthUser | undefined;
    if (!row || row.status === 'suspended') return null;
    return row;
  } catch {
    return null;
  }
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const user = getUserFromToken(header.slice(7));
    if (user) req.user = user;
  }
  next();
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const user = getUserFromToken(header.slice(7));
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: Array<'talent' | 'recruiter' | 'admin'>) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action' });
      return;
    }
    next();
  };
}
