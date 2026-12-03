-- CineConnect PostgreSQL / Supabase Production Schema
-- Matches the local SQLite schema used in development so deployments to Supabase/PostgreSQL are seamless.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  phone TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('talent', 'recruiter', 'admin')),
  full_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  email_verified BOOLEAN DEFAULT FALSE,
  phone_verified BOOLEAN DEFAULT FALSE,
  account_verified BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'pending')),
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'talent_pro', 'recruiter_pro', 'studio_enterprise')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'phone')),
  code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS talent_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  profession TEXT NOT NULL,
  specialization TEXT DEFAULT '',
  age INTEGER,
  gender TEXT DEFAULT '',
  current_location TEXT NOT NULL DEFAULT '',
  preferred_locations JSONB DEFAULT '[]'::jsonb,
  languages JSONB DEFAULT '[]'::jsonb,
  skills JSONB DEFAULT '[]'::jsonb,
  years_experience INTEGER DEFAULT 0,
  experience_months INTEGER DEFAULT 0,
  bio TEXT DEFAULT '',
  previous_projects JSONB DEFAULT '[]'::jsonb,
  portfolio_photos JSONB DEFAULT '[]'::jsonb,
  intro_video_url TEXT DEFAULT '',
  showreel_url TEXT DEFAULT '',
  audition_videos JSONB DEFAULT '[]'::jsonb,
  resume_url TEXT DEFAULT '',
  expected_remuneration INTEGER DEFAULT 0,
  remuneration_unit TEXT DEFAULT 'per day',
  availability_status TEXT DEFAULT 'Available',
  contact_privacy TEXT DEFAULT 'verified_recruiters_only',
  profile_views INTEGER DEFAULT 0,
  featured BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recruiter_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  recruiter_type TEXT NOT NULL,
  company_name TEXT DEFAULT '',
  location TEXT DEFAULT '',
  website TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  intro_video_url TEXT DEFAULT '',
  notable_credits JSONB DEFAULT '[]'::jsonb,
  verification_requested BOOLEAN DEFAULT FALSE,
  verification_document_url TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY,
  recruiter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_name TEXT NOT NULL,
  category TEXT NOT NULL,
  required_talent TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  remuneration TEXT NOT NULL,
  budget_amount INTEGER DEFAULT 0,
  project_duration TEXT NOT NULL,
  application_deadline TEXT NOT NULL,
  eligibility_requirements TEXT DEFAULT '',
  preferred_languages JSONB DEFAULT '[]'::jsonb,
  preferred_gender TEXT DEFAULT '',
  min_experience INTEGER DEFAULT 0,
  openings_count INTEGER DEFAULT 1,
  age_range TEXT DEFAULT '',
  required_skills TEXT DEFAULT '',
  moderation_status TEXT DEFAULT 'approved' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  talent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cover_note TEXT DEFAULT '',
  audition_video_url TEXT DEFAULT '',
  status TEXT DEFAULT 'Applied' CHECK (status IN ('Applied', 'Shortlisted', 'Interview Invited', 'Interview Scheduled', 'Hired', 'Rejected')),
  recruiter_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (opportunity_id, talent_id)
);

CREATE TABLE IF NOT EXISTS interviews (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  recruiter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  talent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  scheduled_at TEXT NOT NULL,
  mode TEXT NOT NULL,
  location_or_link TEXT NOT NULL,
  notes TEXT DEFAULT '',
  status TEXT DEFAULT 'Invited' CHECK (status IN ('Invited', 'Confirmed', 'Reschedule Requested', 'Completed', 'Cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_talent (
  recruiter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  talent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (recruiter_id, talent_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opportunity_id TEXT DEFAULT '',
  body TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  link TEXT DEFAULT '',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('user', 'opportunity')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT DEFAULT '',
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed')),
  resolution_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'past_due')),
  auto_renew BOOLEAN DEFAULT TRUE,
  renews_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  payment_provider TEXT DEFAULT 'razorpay_ready',
  transaction_ref TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_dispatches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'sms')),
  recipient TEXT NOT NULL,
  subject TEXT DEFAULT '',
  body TEXT NOT NULL,
  status TEXT DEFAULT 'queued_demo',
  provider TEXT DEFAULT 'ready',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
