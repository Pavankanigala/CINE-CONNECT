export type UserRole = 'talent' | 'recruiter' | 'admin';

export interface User {
  id: string;
  email: string;
  phone: string | null;
  role: UserRole;
  full_name: string;
  avatar_url: string;
  email_verified: number | boolean;
  phone_verified: number | boolean;
  account_verified: number | boolean;
  status: string;
  subscription_tier: string;
}

export interface ProjectCredit {
  title: string;
  role: string;
  year: string;
  format: string;
  notes?: string;
}

export interface AuditionVideo {
  title: string;
  url: string;
  category?: string;
}

export interface MediaDocument {
  title: string;
  url: string;
  viewUrl?: string;
}

export interface PdfAccessInfo {
  allowed: boolean;
  status: 'owner' | 'admin' | 'approved' | 'pending' | 'rejected' | 'revoked' | 'none' | 'unauthenticated';
  count: number;
  titles: string[];
  reason: string;
}

export interface TalentProfile {
  id: string;
  fullName: string;
  avatarUrl: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  accountVerified: boolean;
  subscriptionTier: string;
  profession: string;
  specialization: string;
  age: number | null;
  gender: string;
  currentLocation: string;
  preferredLocations: string[];
  languages: string[];
  skills: string[];
  yearsExperience: number;
  experienceMonths: number;
  bio: string;
  previousProjects: ProjectCredit[];
  portfolioPhotos: string[];
  introVideoUrl: string;
  showreelUrl: string;
  auditionVideos: AuditionVideo[];
  videoLinks: MediaDocument[];
  resumeUrl: string;
  portfolioPdfs: MediaDocument[];
  pdfAccess?: PdfAccessInfo;
  expectedRemuneration: number;
  remunerationUnit: string;
  availabilityStatus: string;
  contactPrivacy: 'public' | 'verified_recruiters_only' | 'shortlisted_only' | 'hidden';
  profileViews: number;
  featured: boolean;
  completionPercentage: number;
  contactDetails: {
    visible: boolean;
    email: string | null;
    phone: string | null;
    reason: string;
  };
}

export interface Opportunity {
  id: string;
  recruiterId: string;
  projectName: string;
  category: string;
  requiredTalent: string;
  description: string;
  location: string;
  remuneration: string;
  budgetAmount: number;
  projectDuration: string;
  applicationDeadline: string;
  eligibilityRequirements: string;
  preferredLanguages: string[];
  preferredGender: string;
  minExperience: number;
  openingsCount: number;
  ageRange: string;
  requiredSkills: string;
  moderationStatus: string;
  createdAt: string;
  applicantCount: number;
  recruiter: {
    id: string;
    fullName: string;
    avatarUrl: string;
    verified: boolean;
    companyName: string;
    recruiterType: string;
  };
}

export interface ApplicationRow {
  id: string;
  opportunity_id: string;
  talent_id: string;
  cover_note: string;
  audition_video_url: string;
  status: 'Applied' | 'Shortlisted' | 'Interview Invited' | 'Interview Scheduled' | 'Hired' | 'Rejected';
  recruiter_notes: string;
  created_at: string;
  updated_at: string;
  project_name?: string;
  category?: string;
  required_talent?: string;
  location?: string;
  remuneration?: string;
  application_deadline?: string;
  recruiter_id?: string;
  recruiter_name?: string;
  company_name?: string;
  talent_name?: string;
  talent_avatar?: string;
  talent_verified?: number;
  profession?: string;
  current_location?: string;
  years_experience?: number;
}

export interface InterviewRow {
  id: string;
  application_id: string;
  recruiter_id: string;
  talent_id: string;
  opportunity_id: string;
  scheduled_at: string;
  mode: string;
  location_or_link: string;
  notes: string;
  status: string;
  project_name: string;
  talent_name: string;
  talent_avatar: string;
  recruiter_name: string;
  company_name: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string;
  is_read: number;
  created_at: string;
}

export interface ProductionProfile {
  id: string;
  fullName: string;
  avatarUrl: string;
  verified: boolean;
  subscriptionTier: string;
  recruiterType: string;
  companyName: string;
  location: string;
  website: string;
  bio: string;
  introVideoUrl: string;
  notableCredits: string[];
  activeOpportunitiesCount: number;
  contactEmail: string | null;
}
