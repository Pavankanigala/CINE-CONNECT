import { db, safeJsonParse } from '../db/database.js';
import { signPdfAccessToken, type AuthUser } from './auth.js';

export interface TalentRow {
  id: string;
  email: string;
  phone: string | null;
  full_name: string;
  avatar_url: string;
  email_verified: number;
  phone_verified: number;
  account_verified: number;
  subscription_tier: string;
  status: string;
  created_at: string;
  profession: string;
  specialization: string;
  age: number | null;
  gender: string;
  current_location: string;
  preferred_locations: string;
  languages: string;
  skills: string;
  years_experience: number;
  experience_months?: number;
  bio: string;
  previous_projects: string;
  portfolio_photos: string;
  intro_video_url: string;
  showreel_url: string;
  audition_videos: string;
  video_links?: string;
  resume_url: string;
  portfolio_pdfs?: string;
  expected_remuneration: number;
  remuneration_unit: string;
  availability_status: string;
  contact_privacy: string;
  profile_views: number;
  featured: number;
}

export function computeProfileCompletion(row: TalentRow): number {
  const languages = safeJsonParse<string[]>(row.languages, []);
  const skills = safeJsonParse<string[]>(row.skills, []);
  const projects = safeJsonParse<unknown[]>(row.previous_projects, []);
  const photos = safeJsonParse<string[]>(row.portfolio_photos, []);
  const auditions = safeJsonParse<unknown[]>(row.audition_videos, []);
  const videoLinks = safeJsonParse<unknown[]>(row.video_links, []);
  const pdfs = safeJsonParse<unknown[]>(row.portfolio_pdfs, []);
  const preferred = safeJsonParse<string[]>(row.preferred_locations, []);

  const checks = [
    Boolean(row.full_name?.trim()),
    Boolean(row.avatar_url?.trim()),
    Boolean(row.profession?.trim()),
    Boolean(row.current_location?.trim()),
    preferred.length > 0,
    languages.length > 0,
    skills.length > 0,
    Boolean(row.bio?.trim() && row.bio.trim().length >= 20),
    projects.length > 0,
    photos.length > 0,
    Boolean(row.intro_video_url?.trim() || row.showreel_url?.trim() || auditions.length > 0 || videoLinks.length > 0),
    Boolean(row.resume_url?.trim() || pdfs.length > 0),
    row.expected_remuneration > 0,
    Boolean(row.email_verified || row.phone_verified),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function canViewContactDetails(
  talent: TalentRow,
  viewer?: AuthUser
): { allowed: boolean; reason: string } {
  if (!viewer) {
    return {
      allowed: talent.contact_privacy === 'public',
      reason: talent.contact_privacy === 'public' ? '' : 'Sign in as a recruiter to view contact details',
    };
  }
  if (viewer.id === talent.id || viewer.role === 'admin') {
    return { allowed: true, reason: '' };
  }
  switch (talent.contact_privacy) {
    case 'public':
      return { allowed: true, reason: '' };
    case 'verified_recruiters_only':
      if (viewer.role === 'recruiter' && viewer.account_verified === 1) {
        return { allowed: true, reason: '' };
      }
      return {
        allowed: false,
        reason: 'Protected: Visible only to CineConnect Verified Recruiters',
      };
    case 'shortlisted_only': {
      const shortlisted = db
        .prepare(
          `SELECT a.id FROM applications a
           JOIN opportunities o ON o.id = a.opportunity_id
           WHERE a.talent_id = ? AND o.recruiter_id = ?
             AND a.status IN ('Shortlisted', 'Interview Invited', 'Interview Scheduled', 'Hired')
           LIMIT 1`
        )
        .get(talent.id, viewer.id);
      if (shortlisted) return { allowed: true, reason: '' };
      return {
        allowed: false,
        reason: 'Protected: Visible only after shortlisting this talent for a project',
      };
    }
    case 'hidden':
    default:
      return {
        allowed: false,
        reason: 'Protected: Talent accepts communication only via CineConnect Direct Messages',
      };
  }
}

export function getPdfAccessState(
  talentId: string,
  viewer?: AuthUser
): {
  allowed: boolean;
  status: 'owner' | 'admin' | 'approved' | 'pending' | 'rejected' | 'revoked' | 'none' | 'unauthenticated';
  reason: string;
} {
  if (!viewer) {
    return {
      allowed: false,
      status: 'unauthenticated',
      reason: 'Protected: Sign in and request authorization from this candidate to view Story/Script PDFs.',
    };
  }
  if (viewer.id === talentId) {
    return { allowed: true, status: 'owner', reason: '' };
  }
  if (viewer.role === 'admin') {
    return { allowed: true, status: 'admin', reason: '' };
  }

  const grant = db
    .prepare(
      `SELECT status FROM pdf_access_grants WHERE talent_id = ? AND requester_id = ? LIMIT 1`
    )
    .get(talentId, viewer.id) as { status: string } | undefined;

  if (grant?.status === 'approved') {
    return { allowed: true, status: 'approved', reason: '' };
  }
  if (grant?.status === 'pending') {
    return {
      allowed: false,
      status: 'pending',
      reason: 'Authorization pending: Waiting for the candidate to approve your Story PDF access request.',
    };
  }
  if (grant?.status === 'rejected') {
    return {
      allowed: false,
      status: 'rejected',
      reason: 'Access declined by candidate. You can send a new request if needed.',
    };
  }
  if (grant?.status === 'revoked') {
    return {
      allowed: false,
      status: 'revoked',
      reason: 'Authorization revoked by candidate. Request fresh approval to view PDFs.',
    };
  }
  return {
    allowed: false,
    status: 'none',
    reason: 'Protected: Story & Script PDFs are visible only with authorization from this candidate.',
  };
}

export function serializeTalentProfile(row: TalentRow, viewer?: AuthUser) {
  const contactAccess = canViewContactDetails(row, viewer);
  const rawPdfs = safeJsonParse<Array<{ title: string; url: string }>>(row.portfolio_pdfs, []);
  const pdfAccessState = getPdfAccessState(row.id, viewer);
  const visiblePdfs = pdfAccessState.allowed
    ? rawPdfs.map((doc, idx) => {
        const viewUrl = viewer
          ? `/api/talent/${row.id}/pdf-file/${idx}?access=${encodeURIComponent(
              signPdfAccessToken(viewer.id, row.id, idx)
            )}`
          : doc.url;
        return {
          title: doc.title,
          url: pdfAccessState.status === 'owner' ? doc.url : viewUrl,
          viewUrl,
        };
      })
    : [];

  return {
    id: row.id,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    emailVerified: Boolean(row.email_verified),
    phoneVerified: Boolean(row.phone_verified),
    accountVerified: Boolean(row.account_verified),
    subscriptionTier: row.subscription_tier,
    profession: row.profession,
    specialization: row.specialization,
    age: row.age,
    gender: row.gender,
    currentLocation: row.current_location,
    preferredLocations: safeJsonParse<string[]>(row.preferred_locations, []),
    languages: safeJsonParse<string[]>(row.languages, []),
    skills: safeJsonParse<string[]>(row.skills, []),
    yearsExperience: row.years_experience,
    experienceMonths: Number(row.experience_months || 0),
    bio: row.bio,
    previousProjects: safeJsonParse<
      Array<{ title: string; role: string; year: string; format: string; notes?: string }>
    >(row.previous_projects, []),
    portfolioPhotos: safeJsonParse<string[]>(row.portfolio_photos, []),
    introVideoUrl: row.intro_video_url,
    showreelUrl: row.showreel_url,
    auditionVideos: safeJsonParse<Array<{ title: string; url: string; category?: string }>>(
      row.audition_videos,
      []
    ),
    videoLinks: safeJsonParse<Array<{ title: string; url: string }>>(row.video_links, []),
    resumeUrl: row.resume_url,
    portfolioPdfs: visiblePdfs,
    pdfAccess: {
      allowed: pdfAccessState.allowed,
      status: pdfAccessState.status,
      count: rawPdfs.length,
      titles: rawPdfs.map((d, idx) => d.title || `Story / Script PDF ${idx + 1}`),
      reason: pdfAccessState.reason,
    },
    expectedRemuneration: row.expected_remuneration,
    remunerationUnit: row.remuneration_unit,
    availabilityStatus: row.availability_status,
    contactPrivacy: row.contact_privacy,
    profileViews: row.profile_views,
    featured: Boolean(row.featured),
    completionPercentage: computeProfileCompletion(row),
    contactDetails: contactAccess.allowed
      ? { visible: true, email: row.email, phone: row.phone, reason: '' }
      : { visible: false, email: null, phone: null, reason: contactAccess.reason },
  };
}

export function createNotification(
  userId: string,
  title: string,
  message: string,
  type = 'info',
  link = ''
): void {
  const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  db.prepare(
    `INSERT INTO notifications (id, user_id, title, message, type, link)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, userId, title, message, type, link);
}
