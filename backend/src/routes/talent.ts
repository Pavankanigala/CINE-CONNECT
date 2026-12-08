import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { db, safeJsonParse } from '../db/database.js';
import { UPLOADS_DIR } from '../middleware/upload.js';
import {
  getUserFromToken,
  optionalAuth,
  requireAuth,
  requireRole,
  verifyPdfAccessToken,
  type AuthRequest,
  type AuthUser,
} from '../utils/auth.js';
import {
  createNotification,
  getPdfAccessState,
  serializeTalentProfile,
  type TalentRow,
} from '../utils/profile.js';

const router = Router();

router.get('/', optionalAuth, (req: AuthRequest, res) => {
  const {
    q,
    profession,
    location,
    language,
    gender,
    minAge,
    maxAge,
    minExp,
    maxExp,
    availability,
    maxBudget,
    skill,
    verifiedOnly,
    featured,
    sort,
  } = req.query as Record<string, string | undefined>;

  const rows = db
    .prepare(
      `SELECT u.id, u.email, u.phone, u.full_name, u.avatar_url, u.email_verified,
              u.phone_verified, u.account_verified, u.subscription_tier, u.status, u.created_at,
              tp.*
       FROM users u
       JOIN talent_profiles tp ON tp.user_id = u.id
       WHERE u.role = 'talent' AND u.status = 'active'`
    )
    .all() as unknown as TalentRow[];

  let results = rows.map((row) => serializeTalentProfile(row, req.user));

  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    results = results.filter(
      (t) =>
        t.fullName.toLowerCase().includes(term) ||
        t.profession.toLowerCase().includes(term) ||
        t.specialization.toLowerCase().includes(term) ||
        t.currentLocation.toLowerCase().includes(term) ||
        t.bio.toLowerCase().includes(term) ||
        t.skills.some((s) => s.toLowerCase().includes(term)) ||
        t.languages.some((l) => l.toLowerCase().includes(term))
    );
  }

  if (profession && profession !== 'All') {
    const prof = profession.trim().toLowerCase();
    results = results.filter(
      (t) => t.profession.toLowerCase() === prof || t.profession.toLowerCase().includes(prof)
    );
  }

  if (location && location.trim()) {
    const loc = location.trim().toLowerCase();
    results = results.filter(
      (t) =>
        t.currentLocation.toLowerCase().includes(loc) ||
        t.preferredLocations.some((pl) => pl.toLowerCase().includes(loc))
    );
  }

  if (language && language.trim()) {
    const lang = language.trim().toLowerCase();
    results = results.filter((t) => t.languages.some((l) => l.toLowerCase().includes(lang)));
  }

  if (gender && gender !== 'All') {
    const g = gender.trim().toLowerCase();
    results = results.filter((t) => (t.gender || '').toLowerCase() === g);
  }

  if (minAge) {
    const min = Number(minAge);
    results = results.filter((t) => t.age !== null && t.age >= min);
  }

  if (maxAge) {
    const max = Number(maxAge);
    results = results.filter((t) => t.age !== null && t.age <= max);
  }

  if (minExp) {
    const min = Number(minExp);
    results = results.filter((t) => t.yearsExperience + t.experienceMonths / 12 >= min);
  }

  if (maxExp) {
    const max = Number(maxExp);
    results = results.filter((t) => t.yearsExperience + t.experienceMonths / 12 <= max);
  }

  if (availability && availability !== 'All') {
    const avail = availability.trim().toLowerCase();
    results = results.filter((t) => t.availabilityStatus.toLowerCase() === avail);
  }

  if (maxBudget) {
    const budget = Number(maxBudget);
    if (!Number.isNaN(budget) && budget > 0) {
      results = results.filter((t) => t.expectedRemuneration <= budget);
    }
  }

  if (skill && skill.trim()) {
    const sk = skill.trim().toLowerCase();
    results = results.filter(
      (t) =>
        t.skills.some((s) => s.toLowerCase().includes(sk)) ||
        t.specialization.toLowerCase().includes(sk)
    );
  }

  if (verifiedOnly === 'true') {
    results = results.filter((t) => t.accountVerified);
  }

  if (featured === 'true') {
    results = results.filter((t) => t.featured);
  }

  if (sort === 'experience') {
    results.sort(
      (a, b) =>
        b.yearsExperience + b.experienceMonths / 12 - (a.yearsExperience + a.experienceMonths / 12)
    );
  } else if (sort === 'views') {
    results.sort((a, b) => b.profileViews - a.profileViews);
  } else if (sort === 'budget_asc') {
    results.sort((a, b) => a.expectedRemuneration - b.expectedRemuneration);
  } else {
    // Featured + verified + Pro spotlight + views
    results.sort((a, b) => {
      const scoreA =
        (a.featured ? 100 : 0) +
        (a.subscriptionTier === 'talent_pro' ? 50 : 0) +
        (a.accountVerified ? 25 : 0) +
        a.completionPercentage * 0.1;
      const scoreB =
        (b.featured ? 100 : 0) +
        (b.subscriptionTier === 'talent_pro' ? 50 : 0) +
        (b.accountVerified ? 25 : 0) +
        b.completionPercentage * 0.1;
      return scoreB - scoreA;
    });
  }

  res.json({ talent: results, total: results.length });
});

router.get('/saved/list', requireAuth, requireRole('recruiter'), (req: AuthRequest, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.email, u.phone, u.full_name, u.avatar_url, u.email_verified,
              u.phone_verified, u.account_verified, u.subscription_tier, u.status, u.created_at,
              tp.*
       FROM saved_talent st
       JOIN users u ON u.id = st.talent_id
       JOIN talent_profiles tp ON tp.user_id = u.id
       WHERE st.recruiter_id = ? AND u.status = 'active'
       ORDER BY st.created_at DESC`
    )
    .all(req.user!.id) as unknown as TalentRow[];

  res.json({ talent: rows.map((r) => serializeTalentProfile(r, req.user)) });
});

router.get('/me/pdf-access', requireAuth, requireRole('talent'), (req: AuthRequest, res) => {
  const rows = db
    .prepare(
      `SELECT g.id, g.requester_id, g.status, g.message, g.created_at, g.updated_at,
              u.full_name AS requester_name, u.email AS requester_email,
              u.role AS requester_role, u.avatar_url AS requester_avatar,
              u.account_verified AS requester_verified,
              rp.company_name AS company_name, rp.recruiter_type AS recruiter_type
       FROM pdf_access_grants g
       JOIN users u ON u.id = g.requester_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
       WHERE g.talent_id = ?
       ORDER BY CASE WHEN g.status = 'pending' THEN 0 ELSE 1 END, g.updated_at DESC`
    )
    .all(req.user!.id);

  res.json({ requests: rows });
});

router.patch(
  '/me/pdf-access/:requesterId',
  requireAuth,
  requireRole('talent'),
  (req: AuthRequest, res) => {
    const requesterId = String(req.params.requesterId);
    const { status } = req.body as { status?: string };
    if (!status || !['approved', 'rejected', 'revoked'].includes(status)) {
      res.status(400).json({ error: 'Status must be approved, rejected, or revoked' });
      return;
    }

    const existing = db
      .prepare(`SELECT id FROM pdf_access_grants WHERE talent_id = ? AND requester_id = ?`)
      .get(req.user!.id, requesterId) as { id: string } | undefined;

    if (!existing) {
      if (status !== 'approved') {
        res.status(404).json({ error: 'PDF access request not found' });
        return;
      }
      db.prepare(
        `INSERT INTO pdf_access_grants (id, talent_id, requester_id, status, message)
         VALUES (?, ?, ?, 'approved', 'Directly authorized by candidate')`
      ).run(`pag_${crypto.randomUUID().slice(0, 12)}`, req.user!.id, requesterId);
    } else {
      db.prepare(
        `UPDATE pdf_access_grants
         SET status = ?, updated_at = datetime('now')
         WHERE talent_id = ? AND requester_id = ?`
      ).run(status, req.user!.id, requesterId);
    }

    const actionLabel =
      status === 'approved' ? 'approved' : status === 'revoked' ? 'revoked' : 'declined';
    createNotification(
      requesterId,
      `Story PDF Access ${actionLabel.charAt(0).toUpperCase() + actionLabel.slice(1)}`,
      `${req.user!.full_name} ${actionLabel} your authorization to view their Story/Script PDFs.`,
      `/talent/${req.user!.id}`
    );

    res.json({ status, requesterId });
  }
);

router.get('/:id/pdf-file/:index', optionalAuth, (req: AuthRequest, res) => {
  const talentId = String(req.params.id);
  const idx = Number(req.params.index);
  if (Number.isNaN(idx) || idx < 0) {
    res.status(400).json({ error: 'Invalid PDF index' });
    return;
  }

  let viewer: AuthUser | undefined = req.user;
  const accessToken = typeof req.query.access === 'string' ? req.query.access : '';
  if (!viewer && accessToken) {
    const parsed = verifyPdfAccessToken(accessToken);
    if (parsed && parsed.talentId === talentId && parsed.index === idx) {
      const userRow = db
        .prepare(
          `SELECT id, email, phone, role, full_name, avatar_url,
                  email_verified, phone_verified, account_verified, status, subscription_tier
           FROM users WHERE id = ? AND status = 'active'`
        )
        .get(parsed.viewerId) as AuthUser | undefined;
      if (userRow) viewer = userRow;
    }
  }

  if (!viewer && typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ')) {
    const userRow = getUserFromToken(req.headers.authorization.slice(7));
    if (userRow) viewer = userRow;
  }

  const access = getPdfAccessState(talentId, viewer);
  if (!access.allowed) {
    res.status(403).json({
      error: access.reason || 'Story PDF access requires candidate authorization',
    });
    return;
  }

  const profileRow = db
    .prepare(`SELECT portfolio_pdfs FROM talent_profiles WHERE user_id = ?`)
    .get(talentId) as { portfolio_pdfs?: string } | undefined;

  if (!profileRow) {
    res.status(404).json({ error: 'Candidate profile not found' });
    return;
  }

  const pdfs = safeJsonParse<Array<{ title: string; url: string }>>(profileRow.portfolio_pdfs, []);
  const doc = pdfs[idx];
  if (!doc || !doc.url) {
    res.status(404).json({ error: 'PDF document not found' });
    return;
  }

  if (doc.url.startsWith('/uploads/')) {
    const safeFile = path.basename(doc.url);
    const filePath = path.resolve(UPLOADS_DIR, safeFile);
    if (!filePath.startsWith(UPLOADS_DIR) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Uploaded PDF file not found on server' });
      return;
    }
    res.setHeader('Content-Disposition', `inline; filename="${safeFile}"`);
    res.sendFile(filePath);
    return;
  }

  try {
    const parsedUrl = new URL(doc.url);
    if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') {
      res.redirect(doc.url);
      return;
    }
  } catch {
    // fall through
  }

  res.status(400).json({ error: 'Invalid PDF URL' });
});

router.post('/:id/pdf-access/request', requireAuth, (req: AuthRequest, res) => {
  const talentId = String(req.params.id);
  const requesterId = req.user!.id;

  if (talentId === requesterId) {
    res.status(400).json({ error: 'You already own your own PDFs' });
    return;
  }

  const talentUser = db
    .prepare(`SELECT id, full_name FROM users WHERE id = ? AND role = 'talent' AND status = 'active'`)
    .get(talentId) as { id: string; full_name: string } | undefined;

  if (!talentUser) {
    res.status(404).json({ error: 'Candidate not found' });
    return;
  }

  const { message } = (req.body || {}) as { message?: string };
  const cleanMessage = String(message || '').trim().slice(0, 300);

  const existing = db
    .prepare(`SELECT id, status FROM pdf_access_grants WHERE talent_id = ? AND requester_id = ?`)
    .get(talentId, requesterId) as { id: string; status: string } | undefined;

  if (existing?.status === 'approved') {
    res.json({ status: 'approved', message: 'You are already authorized by this candidate.' });
    return;
  }

  if (existing) {
    db.prepare(
      `UPDATE pdf_access_grants
       SET status = 'pending', message = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(cleanMessage, existing.id);
  } else {
    db.prepare(
      `INSERT INTO pdf_access_grants (id, talent_id, requester_id, status, message)
       VALUES (?, ?, ?, 'pending', ?)`
    ).run(`pag_${crypto.randomUUID().slice(0, 12)}`, talentId, requesterId, cleanMessage);
  }

  createNotification(
    talentId,
    'Story PDF Authorization Request',
    `${req.user!.full_name} requested permission to view your Story/Script PDFs.${
      cleanMessage ? ` Note: "${cleanMessage}"` : ''
    }`,
    '/dashboard'
  );

  res.status(201).json({
    status: 'pending',
    message: `Authorization request sent to ${talentUser.full_name}.`,
  });
});

router.get('/:id', optionalAuth, (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.phone, u.full_name, u.avatar_url, u.email_verified,
              u.phone_verified, u.account_verified, u.subscription_tier, u.status, u.created_at,
              tp.*
       FROM users u
       JOIN talent_profiles tp ON tp.user_id = u.id
       WHERE u.id = ? AND u.role = 'talent' AND u.status = 'active'`
    )
    .get(id) as unknown as TalentRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'Talent profile not found' });
    return;
  }

  if (req.user?.id !== id) {
    db.prepare(`UPDATE talent_profiles SET profile_views = profile_views + 1 WHERE user_id = ?`).run(id);
    row.profile_views += 1;
  }

  let isSaved = false;
  if (req.user?.role === 'recruiter') {
    const saved = db
      .prepare(`SELECT 1 FROM saved_talent WHERE recruiter_id = ? AND talent_id = ?`)
      .get(req.user.id, id);
    isSaved = Boolean(saved);
  }

  res.json({ talent: serializeTalentProfile(row, req.user), isSaved });
});

router.put('/me', requireAuth, requireRole('talent'), (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const {
    fullName,
    avatarUrl,
    profession,
    specialization,
    age,
    gender,
    currentLocation,
    preferredLocations,
    languages,
    skills,
    yearsExperience,
    experienceMonths,
    bio,
    previousProjects,
    portfolioPhotos,
    introVideoUrl,
    showreelUrl,
    auditionVideos,
    videoLinks,
    resumeUrl,
    portfolioPdfs,
    expectedRemuneration,
    remunerationUnit,
    availabilityStatus,
    contactPrivacy,
  } = req.body as Record<string, unknown>;

  if (fullName || avatarUrl !== undefined) {
    db.prepare(
      `UPDATE users
       SET full_name = COALESCE(?, full_name),
           avatar_url = COALESCE(?, avatar_url),
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      fullName ? String(fullName).trim() : null,
      avatarUrl !== undefined ? String(avatarUrl) : null,
      userId
    );
  }

  db.prepare(
    `UPDATE talent_profiles
     SET profession = COALESCE(?, profession),
         specialization = COALESCE(?, specialization),
         age = CASE WHEN ? = 1 THEN ? ELSE age END,
         gender = COALESCE(?, gender),
         current_location = COALESCE(?, current_location),
         preferred_locations = COALESCE(?, preferred_locations),
         languages = COALESCE(?, languages),
         skills = COALESCE(?, skills),
         years_experience = COALESCE(?, years_experience),
         experience_months = COALESCE(?, experience_months),
         bio = COALESCE(?, bio),
         previous_projects = COALESCE(?, previous_projects),
         portfolio_photos = COALESCE(?, portfolio_photos),
         intro_video_url = COALESCE(?, intro_video_url),
         showreel_url = COALESCE(?, showreel_url),
         audition_videos = COALESCE(?, audition_videos),
         video_links = COALESCE(?, video_links),
         resume_url = COALESCE(?, resume_url),
         portfolio_pdfs = COALESCE(?, portfolio_pdfs),
         expected_remuneration = COALESCE(?, expected_remuneration),
         remuneration_unit = COALESCE(?, remuneration_unit),
         availability_status = COALESCE(?, availability_status),
         contact_privacy = COALESCE(?, contact_privacy),
         updated_at = datetime('now')
     WHERE user_id = ?`
  ).run(
    profession ? String(profession) : null,
    specialization !== undefined ? String(specialization) : null,
    age !== undefined ? 1 : 0,
    age !== undefined && age !== null && age !== '' ? Number(age) : null,
    gender !== undefined ? String(gender) : null,
    currentLocation !== undefined ? String(currentLocation) : null,
    Array.isArray(preferredLocations) ? JSON.stringify(preferredLocations) : null,
    Array.isArray(languages) ? JSON.stringify(languages) : null,
    Array.isArray(skills) ? JSON.stringify(skills) : null,
    yearsExperience !== undefined ? Number(yearsExperience) : null,
    experienceMonths !== undefined ? Math.min(11, Math.max(0, Number(experienceMonths))) : null,
    bio !== undefined ? String(bio) : null,
    Array.isArray(previousProjects) ? JSON.stringify(previousProjects) : null,
    Array.isArray(portfolioPhotos) ? JSON.stringify(portfolioPhotos) : null,
    introVideoUrl !== undefined ? String(introVideoUrl) : null,
    showreelUrl !== undefined ? String(showreelUrl) : null,
    Array.isArray(auditionVideos) ? JSON.stringify(auditionVideos) : null,
    Array.isArray(videoLinks) ? JSON.stringify(videoLinks) : null,
    resumeUrl !== undefined ? String(resumeUrl) : null,
    Array.isArray(portfolioPdfs) ? JSON.stringify(portfolioPdfs) : null,
    expectedRemuneration !== undefined ? Number(expectedRemuneration) : null,
    remunerationUnit ? String(remunerationUnit) : null,
    availabilityStatus ? String(availabilityStatus) : null,
    contactPrivacy ? String(contactPrivacy) : null,
    userId
  );

  const updated = db
    .prepare(
      `SELECT u.id, u.email, u.phone, u.full_name, u.avatar_url, u.email_verified,
              u.phone_verified, u.account_verified, u.subscription_tier, u.status, u.created_at,
              tp.*
       FROM users u
       JOIN talent_profiles tp ON tp.user_id = u.id
       WHERE u.id = ?`
    )
    .get(userId) as unknown as TalentRow;

  res.json({ talent: serializeTalentProfile(updated, req.user) });
});

router.post('/:id/save', requireAuth, requireRole('recruiter'), (req: AuthRequest, res) => {
  const id = String(req.params.id);
  db.prepare(
    `INSERT OR IGNORE INTO saved_talent (recruiter_id, talent_id) VALUES (?, ?)`
  ).run(req.user!.id, id);
  res.json({ saved: true });
});

router.delete('/:id/save', requireAuth, requireRole('recruiter'), (req: AuthRequest, res) => {
  const id = String(req.params.id);
  db.prepare(`DELETE FROM saved_talent WHERE recruiter_id = ? AND talent_id = ?`).run(
    req.user!.id,
    id
  );
  res.json({ saved: false });
});

export default router;
