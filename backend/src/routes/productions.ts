import { Router } from 'express';
import { db, safeJsonParse } from '../db/database.js';
import { optionalAuth, type AuthRequest } from '../utils/auth.js';

const router = Router();

interface ProductionRow {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  account_verified: number;
  subscription_tier: string;
  created_at: string;
  recruiter_type: string;
  company_name: string;
  location: string;
  website: string;
  bio: string;
  intro_video_url: string;
  notable_credits: string;
  active_opportunities_count: number;
}

function serializeProduction(row: ProductionRow, isSignedIn: boolean) {
  return {
    id: row.id,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    verified: Boolean(row.account_verified),
    subscriptionTier: row.subscription_tier,
    recruiterType: row.recruiter_type || 'Film Producer',
    companyName: row.company_name || row.full_name,
    location: row.location || 'India',
    website: row.website || '',
    bio: row.bio || '',
    introVideoUrl: row.intro_video_url || '',
    notableCredits: safeJsonParse<string[]>(row.notable_credits, []),
    activeOpportunitiesCount: Number(row.active_opportunities_count || 0),
    contactEmail: isSignedIn ? row.email : null,
  };
}

router.get('/', optionalAuth, (req: AuthRequest, res) => {
  const { q, recruiterType, location, verifiedOnly } = req.query as Record<
    string,
    string | undefined
  >;

  const rows = db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.avatar_url, u.account_verified, u.subscription_tier, u.created_at,
              COALESCE(rp.recruiter_type, 'Film Producer') AS recruiter_type,
              COALESCE(rp.company_name, '') AS company_name,
              COALESCE(rp.location, '') AS location,
              COALESCE(rp.website, '') AS website,
              COALESCE(rp.bio, '') AS bio,
              COALESCE(rp.intro_video_url, '') AS intro_video_url,
              COALESCE(rp.notable_credits, '[]') AS notable_credits,
              (SELECT COUNT(*) FROM opportunities o WHERE o.recruiter_id = u.id AND o.moderation_status = 'approved') AS active_opportunities_count
       FROM users u
       LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
       WHERE u.role = 'recruiter' AND u.status = 'active'
       ORDER BY u.account_verified DESC, active_opportunities_count DESC, u.created_at DESC`
    )
    .all() as unknown as ProductionRow[];

  let productions = rows.map((row) => serializeProduction(row, Boolean(req.user)));

  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    productions = productions.filter(
      (p) =>
        p.companyName.toLowerCase().includes(term) ||
        p.fullName.toLowerCase().includes(term) ||
        p.recruiterType.toLowerCase().includes(term) ||
        p.location.toLowerCase().includes(term) ||
        p.bio.toLowerCase().includes(term) ||
        p.notableCredits.some((c) => c.toLowerCase().includes(term))
    );
  }

  if (recruiterType && recruiterType !== 'All') {
    const rt = recruiterType.trim().toLowerCase();
    productions = productions.filter((p) => p.recruiterType.toLowerCase() === rt);
  }

  if (location && location.trim()) {
    const loc = location.trim().toLowerCase();
    productions = productions.filter((p) => p.location.toLowerCase().includes(loc));
  }

  if (verifiedOnly === 'true') {
    productions = productions.filter((p) => p.verified);
  }

  res.json({ productions, total: productions.length });
});

router.get('/:id', optionalAuth, (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.avatar_url, u.account_verified, u.subscription_tier, u.created_at,
              COALESCE(rp.recruiter_type, 'Film Producer') AS recruiter_type,
              COALESCE(rp.company_name, '') AS company_name,
              COALESCE(rp.location, '') AS location,
              COALESCE(rp.website, '') AS website,
              COALESCE(rp.bio, '') AS bio,
              COALESCE(rp.intro_video_url, '') AS intro_video_url,
              COALESCE(rp.notable_credits, '[]') AS notable_credits,
              (SELECT COUNT(*) FROM opportunities o WHERE o.recruiter_id = u.id AND o.moderation_status = 'approved') AS active_opportunities_count
       FROM users u
       LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
       WHERE u.id = ? AND u.role = 'recruiter' AND u.status = 'active'`
    )
    .get(id) as unknown as ProductionRow | undefined;

  if (!row) {
    res.status(404).json({ error: 'Production / recruiter profile not found' });
    return;
  }

  const opportunities = db
    .prepare(
      `SELECT id, project_name, category, required_talent, description, location, remuneration, project_duration, application_deadline,
              preferred_gender, min_experience, openings_count, age_range, required_skills, created_at
       FROM opportunities
       WHERE recruiter_id = ? AND moderation_status = 'approved'
       ORDER BY created_at DESC`
    )
    .all(id);

  res.json({
    production: serializeProduction(row, Boolean(req.user)),
    opportunities,
  });
});

export default router;
