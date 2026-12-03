import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { requireAuth, requireRole, type AuthRequest } from '../utils/auth.js';
import { createNotification } from '../utils/profile.js';

const router = Router();

router.get('/applications/mine', requireAuth, requireRole('talent'), (req: AuthRequest, res) => {
  const rows = db
    .prepare(
      `SELECT a.*, o.project_name, o.category, o.required_talent, o.location, o.remuneration,
              o.application_deadline, u.id AS recruiter_id, u.full_name AS recruiter_name,
              COALESCE(rp.company_name, '') AS company_name
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       JOIN users u ON u.id = o.recruiter_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
       WHERE a.talent_id = ?
       ORDER BY a.updated_at DESC`
    )
    .all(req.user!.id);
  res.json({ applications: rows });
});

router.get('/applications/recruiter', requireAuth, requireRole('recruiter', 'admin'), (req: AuthRequest, res) => {
  const rows = db
    .prepare(
      `SELECT a.*, o.project_name, o.category, o.required_talent,
              u.full_name AS talent_name, u.avatar_url AS talent_avatar,
              u.account_verified AS talent_verified, tp.profession, tp.current_location,
              tp.years_experience, tp.languages, tp.expected_remuneration, tp.remuneration_unit
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       JOIN users u ON u.id = a.talent_id
       LEFT JOIN talent_profiles tp ON tp.user_id = u.id
       WHERE o.recruiter_id = ?
       ORDER BY a.updated_at DESC`
    )
    .all(req.user!.id);
  res.json({ applications: rows });
});

router.patch('/applications/:id/status', requireAuth, requireRole('recruiter', 'admin'), (req: AuthRequest, res) => {
  const appId = String(req.params.id);
  const { status, recruiterNotes } = req.body as { status?: string; recruiterNotes?: string };
  const allowed = ['Applied', 'Shortlisted', 'Interview Invited', 'Interview Scheduled', 'Hired', 'Rejected'];
  if (!status || !allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid application status' });
    return;
  }

  const row = db
    .prepare(
      `SELECT a.id, a.talent_id, o.recruiter_id, o.project_name
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       WHERE a.id = ?`
    )
    .get(appId) as
    | { id: string; talent_id: string; recruiter_id: string; project_name: string }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  if (row.recruiter_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Not authorized to update this application' });
    return;
  }

  db.prepare(
    `UPDATE applications
     SET status = ?, recruiter_notes = COALESCE(?, recruiter_notes), updated_at = datetime('now')
     WHERE id = ?`
  ).run(status, recruiterNotes ?? null, appId);

  createNotification(
    row.talent_id,
    `Application Update: ${status}`,
    `Your application for "${row.project_name}" is now marked as ${status}.`,
    status === 'Hired' ? 'success' : 'info',
    '/dashboard'
  );

  res.json({ ok: true, status });
});

router.post('/interviews', requireAuth, requireRole('recruiter', 'admin'), (req: AuthRequest, res) => {
  const { applicationId, scheduledAt, mode, locationOrLink, notes } = req.body as Record<
    string,
    string | undefined
  >;

  if (!applicationId || !scheduledAt || !mode || !locationOrLink) {
    res.status(400).json({ error: 'Application, date/time, mode, and location/link are required' });
    return;
  }

  const appRow = db
    .prepare(
      `SELECT a.id, a.talent_id, a.opportunity_id, o.recruiter_id, o.project_name
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       WHERE a.id = ?`
    )
    .get(applicationId) as
    | { id: string; talent_id: string; opportunity_id: string; recruiter_id: string; project_name: string }
    | undefined;

  if (!appRow) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  if (appRow.recruiter_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Not authorized' });
    return;
  }

  const interviewId = `int_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(
    `INSERT INTO interviews (id, application_id, recruiter_id, talent_id, opportunity_id, scheduled_at, mode, location_or_link, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Invited')`
  ).run(
    interviewId,
    appRow.id,
    appRow.recruiter_id,
    appRow.talent_id,
    appRow.opportunity_id,
    scheduledAt,
    mode,
    locationOrLink,
    notes || ''
  );

  db.prepare(`UPDATE applications SET status = 'Interview Invited', updated_at = datetime('now') WHERE id = ?`).run(
    appRow.id
  );

  createNotification(
    appRow.talent_id,
    'Interview / Audition Invitation',
    `You have been invited for a ${mode} audition/interview for "${appRow.project_name}" on ${scheduledAt}.`,
    'interview',
    '/dashboard'
  );

  res.status(201).json({ id: interviewId, status: 'Invited' });
});

router.get('/interviews/mine', requireAuth, (req: AuthRequest, res) => {
  const isRecruiter = req.user!.role === 'recruiter';
  const rows = db
    .prepare(
      `SELECT i.*, o.project_name, o.category,
              t.full_name AS talent_name, t.avatar_url AS talent_avatar,
              r.full_name AS recruiter_name, COALESCE(rp.company_name, '') AS company_name
       FROM interviews i
       JOIN opportunities o ON o.id = i.opportunity_id
       JOIN users t ON t.id = i.talent_id
       JOIN users r ON r.id = i.recruiter_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = r.id
       WHERE ${isRecruiter ? 'i.recruiter_id = ?' : 'i.talent_id = ?'}
       ORDER BY i.created_at DESC`
    )
    .all(req.user!.id);

  res.json({ interviews: rows });
});

router.patch('/interviews/:id', requireAuth, (req: AuthRequest, res) => {
  const interviewId = String(req.params.id);
  const { status } = req.body as { status?: string };
  const allowed = ['Invited', 'Confirmed', 'Reschedule Requested', 'Completed', 'Cancelled'];
  if (!status || !allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid interview status' });
    return;
  }

  const interview = db
    .prepare(`SELECT * FROM interviews WHERE id = ?`)
    .get(interviewId) as
    | { id: string; application_id: string; recruiter_id: string; talent_id: string }
    | undefined;

  if (!interview) {
    res.status(404).json({ error: 'Interview not found' });
    return;
  }
  if (
    interview.talent_id !== req.user!.id &&
    interview.recruiter_id !== req.user!.id &&
    req.user!.role !== 'admin'
  ) {
    res.status(403).json({ error: 'Not authorized' });
    return;
  }

  db.prepare(`UPDATE interviews SET status = ? WHERE id = ?`).run(status, interviewId);

  if (status === 'Confirmed') {
    db.prepare(`UPDATE applications SET status = 'Interview Scheduled', updated_at = datetime('now') WHERE id = ?`).run(
      interview.application_id
    );
  }

  const notifyTarget =
    req.user!.id === interview.talent_id ? interview.recruiter_id : interview.talent_id;
  createNotification(
    notifyTarget,
    'Interview Schedule Updated',
    `${req.user!.full_name} updated interview status to ${status}.`,
    'interview',
    '/dashboard'
  );

  res.json({ ok: true, status });
});

export default router;
