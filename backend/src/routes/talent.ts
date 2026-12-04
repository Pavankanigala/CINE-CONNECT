import { Router } from 'express';
import { db } from '../db/database.js';
import { optionalAuth, requireAuth, requireRole, type AuthRequest } from '../utils/auth.js';
import { serializeTalentProfile, type TalentRow } from '../utils/profile.js';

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
