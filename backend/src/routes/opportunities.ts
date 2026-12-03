import crypto from 'node:crypto';
import { Router } from 'express';
import { db, safeJsonParse } from '../db/database.js';
import { optionalAuth, requireAuth, requireRole, type AuthRequest } from '../utils/auth.js';
import { notifyMatchingArtistsForOpportunity } from '../utils/alerts.js';
import { createNotification } from '../utils/profile.js';

const router = Router();

interface OpportunityRow {
  id: string;
  recruiter_id: string;
  project_name: string;
  category: string;
  required_talent: string;
  description: string;
  location: string;
  remuneration: string;
  budget_amount: number;
  project_duration: string;
  application_deadline: string;
  eligibility_requirements: string;
  preferred_languages: string;
  preferred_gender: string;
  min_experience: number;
  openings_count?: number;
  age_range?: string;
  required_skills?: string;
  moderation_status: string;
  created_at: string;
  recruiter_name: string;
  recruiter_avatar: string;
  recruiter_verified: number;
  company_name: string;
  recruiter_type: string;
  applicant_count: number;
}

function serializeOpportunity(row: OpportunityRow) {
  return {
    id: row.id,
    recruiterId: row.recruiter_id,
    projectName: row.project_name,
    category: row.category,
    requiredTalent: row.required_talent,
    description: row.description,
    location: row.location,
    remuneration: row.remuneration,
    budgetAmount: row.budget_amount,
    projectDuration: row.project_duration,
    applicationDeadline: row.application_deadline,
    eligibilityRequirements: row.eligibility_requirements,
    preferredLanguages: safeJsonParse<string[]>(row.preferred_languages, []),
    preferredGender: row.preferred_gender,
    minExperience: row.min_experience,
    openingsCount: Number(row.openings_count || 1),
    ageRange: row.age_range || '',
    requiredSkills: row.required_skills || '',
    moderationStatus: row.moderation_status,
    createdAt: row.created_at,
    applicantCount: row.applicant_count,
    recruiter: {
      id: row.recruiter_id,
      fullName: row.recruiter_name,
      avatarUrl: row.recruiter_avatar,
      verified: Boolean(row.recruiter_verified),
      companyName: row.company_name,
      recruiterType: row.recruiter_type,
    },
  };
}

router.get('/', optionalAuth, (req: AuthRequest, res) => {
  const { q, category, requiredTalent, location, language, mine } = req.query as Record<
    string,
    string | undefined
  >;

  let sql = `
    SELECT o.*,
           u.full_name AS recruiter_name,
           u.avatar_url AS recruiter_avatar,
           u.account_verified AS recruiter_verified,
           COALESCE(rp.company_name, '') AS company_name,
           COALESCE(rp.recruiter_type, 'Producer') AS recruiter_type,
           (SELECT COUNT(*) FROM applications a WHERE a.opportunity_id = o.id) AS applicant_count
    FROM opportunities o
    JOIN users u ON u.id = o.recruiter_id
    LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
    WHERE u.status = 'active'
  `;

  const params: Array<string | number> = [];

  if (mine === 'true' && req.user?.role === 'recruiter') {
    sql += ` AND o.recruiter_id = ?`;
    params.push(req.user.id);
  } else if (req.user?.role !== 'admin') {
    sql += ` AND o.moderation_status = 'approved'`;
  }

  sql += ` ORDER BY o.created_at DESC`;

  const rows = db.prepare(sql).all(...params) as unknown as OpportunityRow[];
  let items = rows.map(serializeOpportunity);

  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    items = items.filter(
      (o) =>
        o.projectName.toLowerCase().includes(term) ||
        o.description.toLowerCase().includes(term) ||
        o.requiredTalent.toLowerCase().includes(term) ||
        o.recruiter.companyName.toLowerCase().includes(term) ||
        o.location.toLowerCase().includes(term)
    );
  }

  if (category && category !== 'All') {
    const cat = category.trim().toLowerCase();
    items = items.filter((o) => o.category.toLowerCase() === cat);
  }

  if (requiredTalent && requiredTalent !== 'All') {
    const rt = requiredTalent.trim().toLowerCase();
    items = items.filter((o) => o.requiredTalent.toLowerCase().includes(rt));
  }

  if (location && location.trim()) {
    const loc = location.trim().toLowerCase();
    items = items.filter((o) => o.location.toLowerCase().includes(loc));
  }

  if (language && language.trim()) {
    const lang = language.trim().toLowerCase();
    items = items.filter((o) =>
      o.preferredLanguages.some((l) => l.toLowerCase().includes(lang))
    );
  }

  res.json({ opportunities: items, total: items.length });
});

router.get('/:id', optionalAuth, (req: AuthRequest, res) => {
  const oppId = String(req.params.id);
  const row = db
    .prepare(
      `SELECT o.*,
              u.full_name AS recruiter_name,
              u.avatar_url AS recruiter_avatar,
              u.account_verified AS recruiter_verified,
              COALESCE(rp.company_name, '') AS company_name,
              COALESCE(rp.recruiter_type, 'Producer') AS recruiter_type,
              (SELECT COUNT(*) FROM applications a WHERE a.opportunity_id = o.id) AS applicant_count
       FROM opportunities o
       JOIN users u ON u.id = o.recruiter_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
       WHERE o.id = ?`
    )
    .get(oppId) as unknown as OpportunityRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'Opportunity not found' });
    return;
  }

  let myApplication: unknown = null;
  if (req.user?.role === 'talent') {
    myApplication =
      db
        .prepare(`SELECT * FROM applications WHERE opportunity_id = ? AND talent_id = ?`)
        .get(oppId, req.user.id) ?? null;
  }

  res.json({ opportunity: serializeOpportunity(row), myApplication });
});

router.post('/', requireAuth, requireRole('recruiter', 'admin'), async (req: AuthRequest, res) => {
  const {
    projectName,
    category,
    requiredTalent,
    description,
    location,
    remuneration,
    budgetAmount,
    projectDuration,
    applicationDeadline,
    eligibilityRequirements,
    preferredLanguages,
    preferredGender,
    minExperience,
    openingsCount,
    ageRange,
    requiredSkills,
    roles,
  } = req.body as Record<string, unknown>;

  const roleItems = Array.isArray(roles) && roles.length > 0
    ? (roles as Array<Record<string, unknown>>)
    : [
        {
          requiredTalent,
          remuneration,
          budgetAmount,
          eligibilityRequirements,
          preferredGender,
          minExperience,
          openingsCount,
          ageRange,
          requiredSkills,
        },
      ];

  const validRoles = roleItems.every((r) => Boolean(r.requiredTalent && r.remuneration));
  if (!projectName || !category || !description || !location || !projectDuration || !applicationDeadline || !validRoles) {
    res.status(400).json({ error: 'All required project and artist requirement fields must be filled' });
    return;
  }

  // Verified recruiters & admins publish immediately; unverified accounts enter moderation queue
  const moderationStatus =
    req.user!.account_verified === 1 || req.user!.role === 'admin' ? 'approved' : 'pending';

  const langs = Array.isArray(preferredLanguages)
    ? preferredLanguages
    : typeof preferredLanguages === 'string' && preferredLanguages.trim()
      ? preferredLanguages.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const createdIds: string[] = [];
  const stmt = db.prepare(
    `INSERT INTO opportunities (
      id, recruiter_id, project_name, category, required_talent, description,
      location, remuneration, budget_amount, project_duration, application_deadline,
      eligibility_requirements, preferred_languages, preferred_gender, min_experience,
      openings_count, age_range, required_skills, moderation_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const r of roleItems) {
    const id = `opp_${crypto.randomUUID().slice(0, 12)}`;
    createdIds.push(id);
    stmt.run(
      id,
      req.user!.id,
      String(projectName).trim(),
      String(category),
      String(r.requiredTalent),
      String(description).trim(),
      String(location).trim(),
      String(r.remuneration).trim(),
      Number(r.budgetAmount || 0),
      String(projectDuration).trim(),
      String(applicationDeadline).trim(),
      String(r.eligibilityRequirements || ''),
      JSON.stringify(langs),
      String(r.preferredGender || ''),
      Number(r.minExperience || 0),
      Math.max(1, Number(r.openingsCount || 1)),
      String(r.ageRange || '').trim(),
      String(r.requiredSkills || '').trim(),
      moderationStatus
    );
  }

  let matchedArtistsTotal = 0;
  let emailAlertsTotal = 0;
  let smsAlertsTotal = 0;

  if (moderationStatus === 'approved') {
    for (const oppId of createdIds) {
      const alertSummary = await notifyMatchingArtistsForOpportunity(oppId);
      matchedArtistsTotal += alertSummary.matchedArtists;
      emailAlertsTotal += alertSummary.emailAlerts;
      smsAlertsTotal += alertSummary.smsAlerts;
    }
  }

  res.status(201).json({
    id: createdIds[0],
    ids: createdIds,
    count: createdIds.length,
    moderationStatus,
    matchedArtists: matchedArtistsTotal,
    emailAlerts: emailAlertsTotal,
    smsAlerts: smsAlertsTotal,
    message:
      moderationStatus === 'approved'
        ? `${createdIds.length} artist requirement${createdIds.length > 1 ? 's' : ''} published live! Notified ${matchedArtistsTotal} matching artist${matchedArtistsTotal === 1 ? '' : 's'} via email & mobile SMS.`
        : `${createdIds.length} artist requirement${createdIds.length > 1 ? 's' : ''} submitted for anti-scam moderation approval.`,
  });
});

router.put('/:id', requireAuth, requireRole('recruiter', 'admin'), (req: AuthRequest, res) => {
  const oppId = String(req.params.id);
  const existing = db
    .prepare(`SELECT recruiter_id FROM opportunities WHERE id = ?`)
    .get(oppId) as { recruiter_id: string } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Opportunity not found' });
    return;
  }
  if (existing.recruiter_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Not authorized to edit this opportunity' });
    return;
  }

  const { moderationStatus, projectName, description, location, remuneration, applicationDeadline } =
    req.body as Record<string, string | undefined>;

  db.prepare(
    `UPDATE opportunities
     SET project_name = COALESCE(?, project_name),
         description = COALESCE(?, description),
         location = COALESCE(?, location),
         remuneration = COALESCE(?, remuneration),
         application_deadline = COALESCE(?, application_deadline),
         moderation_status = COALESCE(?, moderation_status),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    projectName ?? null,
    description ?? null,
    location ?? null,
    remuneration ?? null,
    applicationDeadline ?? null,
    moderationStatus ?? null,
    oppId
  );

  res.json({ ok: true });
});

router.post('/:id/apply', requireAuth, requireRole('talent'), (req: AuthRequest, res) => {
  const oppId = String(req.params.id);
  const opportunity = db
    .prepare(`SELECT * FROM opportunities WHERE id = ? AND moderation_status = 'approved'`)
    .get(oppId) as { id: string; recruiter_id: string; project_name: string } | undefined;

  if (!opportunity) {
    res.status(404).json({ error: 'Active casting call not found' });
    return;
  }

  const existing = db
    .prepare(`SELECT id FROM applications WHERE opportunity_id = ? AND talent_id = ?`)
    .get(opportunity.id, req.user!.id);

  if (existing) {
    res.status(409).json({ error: 'You have already applied to this opportunity' });
    return;
  }

  const { coverNote, auditionVideoUrl } = req.body as {
    coverNote?: string;
    auditionVideoUrl?: string;
  };

  const appId = `app_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(
    `INSERT INTO applications (id, opportunity_id, talent_id, cover_note, audition_video_url, status)
     VALUES (?, ?, ?, ?, ?, 'Applied')`
  ).run(appId, opportunity.id, req.user!.id, coverNote || '', auditionVideoUrl || '');

  createNotification(
    opportunity.recruiter_id,
    'New Casting Application',
    `${req.user!.full_name} applied for "${opportunity.project_name}"`,
    'application',
    '/dashboard'
  );

  res.status(201).json({ id: appId, status: 'Applied', message: 'Application submitted successfully' });
});

router.get('/:id/applications', requireAuth, requireRole('recruiter', 'admin'), (req: AuthRequest, res) => {
  const oppId = String(req.params.id);
  const opp = db
    .prepare(`SELECT recruiter_id FROM opportunities WHERE id = ?`)
    .get(oppId) as { recruiter_id: string } | undefined;

  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found' });
    return;
  }
  if (opp.recruiter_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Not authorized' });
    return;
  }

  const rows = db
    .prepare(
      `SELECT a.*, u.full_name AS talent_name, u.avatar_url AS talent_avatar,
              u.account_verified AS talent_verified, tp.profession, tp.current_location,
              tp.years_experience, tp.languages
       FROM applications a
       JOIN users u ON u.id = a.talent_id
       LEFT JOIN talent_profiles tp ON tp.user_id = u.id
       WHERE a.opportunity_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(oppId);

  res.json({ applications: rows });
});

export default router;
