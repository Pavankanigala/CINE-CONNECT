import crypto from 'node:crypto';
import { Router } from 'express';
import { SUBSCRIPTION_PLANS } from '../constants/taxonomy.js';
import { db } from '../db/database.js';
import { requireAuth, requireRole, type AuthRequest } from '../utils/auth.js';
import { notifyMatchingArtistsForOpportunity } from '../utils/alerts.js';
import { createNotification } from '../utils/profile.js';

const router = Router();

function computeRenewalDate(planId: string, fromMs = Date.now()): string {
  const days = planId === 'free' ? 365 : 30;
  return new Date(fromMs + days * 24 * 60 * 60 * 1000).toISOString();
}

// Public subscription plans + user checkout & lifecycle
router.get('/plans', (_req, res) => {
  res.json({ plans: SUBSCRIPTION_PLANS });
});

router.get('/subscriptions/mine', requireAuth, (req: AuthRequest, res) => {
  let sub = db
    .prepare(
      `SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`
    )
    .get(req.user!.id) as
    | {
        id: string;
        user_id: string;
        plan_id: string;
        amount_inr: number;
        status: string;
        auto_renew: number;
        renews_at: string;
        cancelled_at: string;
        transaction_ref: string;
        created_at: string;
      }
    | undefined;

  if (!sub) {
    const userRow = db
      .prepare(`SELECT subscription_tier, created_at FROM users WHERE id = ?`)
      .get(req.user!.id) as { subscription_tier: string; created_at: string } | undefined;
    const planId = userRow?.subscription_tier || 'free';
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_PLANS[0];
    const baseMs = userRow?.created_at ? new Date(userRow.created_at).getTime() : Date.now();
    const subId = `sub_${crypto.randomUUID().slice(0, 12)}`;
    const renewsAt = computeRenewalDate(plan.id, baseMs);
    const txRef = `AUTO_${Date.now().toString(36).toUpperCase()}`;

    db.prepare(
      `INSERT INTO subscriptions (id, user_id, plan_id, amount_inr, status, auto_renew, renews_at, payment_provider, transaction_ref)
       VALUES (?, ?, ?, ?, 'active', 1, ?, 'razorpay_ready', ?)`
    ).run(subId, req.user!.id, plan.id, plan.priceInr, renewsAt, txRef);

    sub = db.prepare(`SELECT * FROM subscriptions WHERE id = ?`).get(subId) as typeof sub;
  }

  // Automatic renewal if active & auto_renew is enabled & past renewal timestamp
  if (sub && sub.status === 'active' && sub.auto_renew === 1 && sub.renews_at) {
    const renewMs = new Date(sub.renews_at).getTime();
    if (!Number.isNaN(renewMs) && renewMs <= Date.now()) {
      const nextRenewsAt = computeRenewalDate(sub.plan_id, Date.now());
      db.prepare(`UPDATE subscriptions SET renews_at = ? WHERE id = ?`).run(nextRenewsAt, sub.id);
      sub.renews_at = nextRenewsAt;
    }
  }

  res.json({ subscription: sub });
});

router.post('/subscriptions/checkout', requireAuth, (req: AuthRequest, res) => {
  const { planId, autoRenew = true } = req.body as { planId?: string; autoRenew?: boolean };
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId);
  if (!plan) {
    res.status(400).json({ error: 'Invalid subscription plan' });
    return;
  }

  // Mark any previous active subscription as superseded/cancelled
  db.prepare(
    `UPDATE subscriptions SET status = 'cancelled', auto_renew = 0, cancelled_at = datetime('now')
     WHERE user_id = ? AND status = 'active'`
  ).run(req.user!.id);

  const subId = `sub_${crypto.randomUUID().slice(0, 12)}`;
  const txRef = `PAY_${Date.now().toString(36).toUpperCase()}`;
  const renewsAt = computeRenewalDate(plan.id);
  const autoRenewFlag = autoRenew ? 1 : 0;

  db.prepare(
    `INSERT INTO subscriptions (id, user_id, plan_id, amount_inr, status, auto_renew, renews_at, payment_provider, transaction_ref)
     VALUES (?, ?, ?, ?, 'active', ?, ?, 'razorpay_ready', ?)`
  ).run(subId, req.user!.id, plan.id, plan.priceInr, autoRenewFlag, renewsAt, txRef);

  db.prepare(`UPDATE users SET subscription_tier = ?, updated_at = datetime('now') WHERE id = ?`).run(
    plan.id,
    req.user!.id
  );

  createNotification(
    req.user!.id,
    'Subscription Activated',
    `Your ${plan.name} plan is active (Auto-Renew: ${autoRenew ? 'ON' : 'OFF'}, Ref: ${txRef}). You can cancel anytime.`,
    'success',
    '/plans'
  );

  res.json({
    ok: true,
    subscriptionId: subId,
    transactionRef: txRef,
    planId: plan.id,
    autoRenew: Boolean(autoRenewFlag),
    renewsAt,
  });
});

router.patch('/subscriptions/auto-renew', requireAuth, (req: AuthRequest, res) => {
  const { autoRenew } = req.body as { autoRenew?: boolean };
  if (typeof autoRenew !== 'boolean') {
    res.status(400).json({ error: 'autoRenew boolean is required' });
    return;
  }

  const activeSub = db
    .prepare(
      `SELECT id, plan_id FROM subscriptions WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1`
    )
    .get(req.user!.id) as { id: string; plan_id: string } | undefined;

  if (!activeSub) {
    res.status(404).json({ error: 'No active subscription found' });
    return;
  }

  db.prepare(`UPDATE subscriptions SET auto_renew = ? WHERE id = ?`).run(
    autoRenew ? 1 : 0,
    activeSub.id
  );

  res.json({ ok: true, autoRenew });
});

router.post('/subscriptions/cancel', requireAuth, (req: AuthRequest, res) => {
  const activeSub = db
    .prepare(
      `SELECT id, plan_id FROM subscriptions WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1`
    )
    .get(req.user!.id) as { id: string; plan_id: string } | undefined;

  if (!activeSub) {
    res.status(404).json({ error: 'No active subscription to cancel' });
    return;
  }

  db.prepare(
    `UPDATE subscriptions SET status = 'cancelled', auto_renew = 0, cancelled_at = datetime('now') WHERE id = ?`
  ).run(activeSub.id);

  db.prepare(`UPDATE users SET subscription_tier = 'free', updated_at = datetime('now') WHERE id = ?`).run(
    req.user!.id
  );

  createNotification(
    req.user!.id,
    'Subscription Cancelled',
    'Your subscription has been cancelled and auto-renewal is turned off. No future charges will apply.',
    'info',
    '/plans'
  );

  res.json({ ok: true, message: 'Subscription cancelled. Auto-renewal has been turned off.' });
});

// Any authenticated user can file a scam/fraud/abuse report
router.post('/reports', requireAuth, (req: AuthRequest, res) => {
  const { targetType, targetId, reason, details } = req.body as {
    targetType?: 'user' | 'opportunity';
    targetId?: string;
    reason?: string;
    details?: string;
  };

  if (!targetType || !['user', 'opportunity'].includes(targetType) || !targetId || !reason) {
    res.status(400).json({ error: 'Target type, target ID, and reason are required' });
    return;
  }

  const id = `rep_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(
    `INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status)
     VALUES (?, ?, ?, ?, ?, ?, 'open')`
  ).run(id, req.user!.id, targetType, targetId, reason.trim(), (details || '').trim());

  res.status(201).json({
    id,
    message: 'Report submitted to CineConnect Trust & Safety team for immediate review.',
  });
});

// Admin Overview & Controls
router.get('/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
  const totalUsers = (db.prepare(`SELECT COUNT(*) AS c FROM users`).get() as { c: number }).c;
  const totalTalent = (
    db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role = 'talent'`).get() as { c: number }
  ).c;
  const totalRecruiters = (
    db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role = 'recruiter'`).get() as { c: number }
  ).c;
  const verifiedAccounts = (
    db.prepare(`SELECT COUNT(*) AS c FROM users WHERE account_verified = 1`).get() as { c: number }
  ).c;
  const pendingJobs = (
    db.prepare(`SELECT COUNT(*) AS c FROM opportunities WHERE moderation_status = 'pending'`).get() as {
      c: number;
    }
  ).c;
  const totalJobs = (db.prepare(`SELECT COUNT(*) AS c FROM opportunities`).get() as { c: number }).c;
  const totalApplications = (
    db.prepare(`SELECT COUNT(*) AS c FROM applications`).get() as { c: number }
  ).c;
  const openReports = (
    db.prepare(`SELECT COUNT(*) AS c FROM reports WHERE status IN ('open', 'investigating')`).get() as {
      c: number;
    }
  ).c;
  const revenueInr = (
    db.prepare(`SELECT COALESCE(SUM(amount_inr), 0) AS s FROM subscriptions WHERE status = 'active'`).get() as {
      s: number;
    }
  ).s;

  const users = db
    .prepare(
      `SELECT u.id, u.email, u.phone, u.role, u.full_name, u.avatar_url, u.email_verified,
              u.phone_verified, u.account_verified, u.status, u.subscription_tier, u.created_at,
              tp.profession, rp.recruiter_type, rp.company_name, rp.verification_requested
       FROM users u
       LEFT JOIN talent_profiles tp ON tp.user_id = u.id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
       ORDER BY u.created_at DESC`
    )
    .all();

  const opportunities = db
    .prepare(
      `SELECT o.*, u.full_name AS recruiter_name, u.account_verified AS recruiter_verified,
              COALESCE(rp.company_name, '') AS company_name
       FROM opportunities o
       JOIN users u ON u.id = o.recruiter_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
       ORDER BY o.created_at DESC`
    )
    .all();

  const reports = db
    .prepare(
      `SELECT r.*, u.full_name AS reporter_name, u.email AS reporter_email
       FROM reports r
       JOIN users u ON u.id = r.reporter_id
       ORDER BY r.created_at DESC`
    )
    .all();

  const subscriptions = db
    .prepare(
      `SELECT s.*, u.full_name, u.email, u.role
       FROM subscriptions s
       JOIN users u ON u.id = s.user_id
       ORDER BY s.created_at DESC`
    )
    .all();

  res.json({
    metrics: {
      totalUsers,
      totalTalent,
      totalRecruiters,
      verifiedAccounts,
      pendingJobs,
      totalJobs,
      totalApplications,
      openReports,
      revenueInr,
    },
    users,
    opportunities,
    reports,
    subscriptions,
  });
});

router.patch('/admin/users/:id', requireAuth, requireRole('admin'), (req: AuthRequest, res) => {
  const targetId = String(req.params.id);
  const { accountVerified, status } = req.body as { accountVerified?: boolean; status?: string };
  if (targetId === req.user!.id && status === 'suspended') {
    res.status(400).json({ error: 'Cannot suspend your own admin account' });
    return;
  }

  db.prepare(
    `UPDATE users
     SET account_verified = COALESCE(?, account_verified),
         status = COALESCE(?, status),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    accountVerified !== undefined ? (accountVerified ? 1 : 0) : null,
    status ?? null,
    targetId
  );

  if (accountVerified) {
    createNotification(
      targetId,
      'Profile Verified!',
      'Congratulations! Your CineConnect profile has been verified by Trust & Safety.',
      'success',
      '/dashboard'
    );
  }

  res.json({ ok: true });
});

router.delete('/admin/users/:id', requireAuth, requireRole('admin'), (req: AuthRequest, res) => {
  const targetId = String(req.params.id);
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'Cannot delete your own admin account' });
    return;
  }
  db.prepare(`DELETE FROM users WHERE id = ?`).run(targetId);
  res.json({ ok: true });
});

router.patch('/admin/opportunities/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const oppId = String(req.params.id);
  const { moderationStatus } = req.body as { moderationStatus?: string };
  if (!moderationStatus || !['pending', 'approved', 'rejected', 'closed'].includes(moderationStatus)) {
    res.status(400).json({ error: 'Invalid moderation status' });
    return;
  }

  const opp = db
    .prepare(`SELECT recruiter_id, project_name FROM opportunities WHERE id = ?`)
    .get(oppId) as { recruiter_id: string; project_name: string } | undefined;

  db.prepare(`UPDATE opportunities SET moderation_status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    moderationStatus,
    oppId
  );

  let alertSummary = { matchedArtists: 0, emailAlerts: 0, smsAlerts: 0 };
  if (moderationStatus === 'approved') {
    alertSummary = await notifyMatchingArtistsForOpportunity(oppId);
  }

  if (opp) {
    createNotification(
      opp.recruiter_id,
      `Casting Call ${moderationStatus.toUpperCase()}`,
      `Your opportunity "${opp.project_name}" has been marked as ${moderationStatus} by Admin.`,
      moderationStatus === 'approved' ? 'success' : 'warning',
      '/dashboard'
    );
  }

  res.json({ ok: true, ...alertSummary });
});

router.patch('/admin/reports/:id', requireAuth, requireRole('admin'), (req, res) => {
  const reportId = String(req.params.id);
  const { status, resolutionNote } = req.body as { status?: string; resolutionNote?: string };
  if (!status || !['open', 'investigating', 'resolved', 'dismissed'].includes(status)) {
    res.status(400).json({ error: 'Invalid report status' });
    return;
  }
  db.prepare(`UPDATE reports SET status = ?, resolution_note = COALESCE(?, resolution_note) WHERE id = ?`).run(
    status,
    resolutionNote ?? null,
    reportId
  );
  res.json({ ok: true });
});

export default router;
