import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function resolveWritableDataDir(): string {
  const preferred = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : process.env.NETLIFY
      ? path.join(os.tmpdir(), 'cineconnect', 'data')
      : path.resolve(process.cwd(), 'data');

  try {
    if (!fs.existsSync(preferred)) {
      fs.mkdirSync(preferred, { recursive: true });
    }
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), 'cineconnect', 'data');
    if (!fs.existsSync(fallback)) {
      fs.mkdirSync(fallback, { recursive: true });
    }
    return fallback;
  }
}

const DATA_DIR = resolveWritableDataDir();

const DB_PATH = path.join(DATA_DIR, 'cineconnect.db');

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      phone TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('talent', 'recruiter', 'admin')),
      full_name TEXT NOT NULL,
      avatar_url TEXT DEFAULT '',
      email_verified INTEGER DEFAULT 0,
      phone_verified INTEGER DEFAULT 0,
      account_verified INTEGER DEFAULT 0,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'pending')),
      subscription_tier TEXT DEFAULT 'free',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id TEXT PRIMARY KEY,
      identifier TEXT NOT NULL,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'phone')),
      code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      verified INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS talent_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      profession TEXT NOT NULL DEFAULT 'Actor',
      specialization TEXT DEFAULT '',
      age INTEGER,
      gender TEXT DEFAULT '',
      current_location TEXT NOT NULL DEFAULT '',
      preferred_locations TEXT DEFAULT '[]',
      languages TEXT DEFAULT '[]',
      skills TEXT DEFAULT '[]',
      years_experience INTEGER DEFAULT 0,
      experience_months INTEGER DEFAULT 0,
      bio TEXT DEFAULT '',
      previous_projects TEXT DEFAULT '[]',
      portfolio_photos TEXT DEFAULT '[]',
      intro_video_url TEXT DEFAULT '',
      showreel_url TEXT DEFAULT '',
      audition_videos TEXT DEFAULT '[]',
      video_links TEXT DEFAULT '[]',
      resume_url TEXT DEFAULT '',
      portfolio_pdfs TEXT DEFAULT '[]',
      expected_remuneration INTEGER DEFAULT 0,
      remuneration_unit TEXT DEFAULT 'per day',
      availability_status TEXT DEFAULT 'Available',
      contact_privacy TEXT DEFAULT 'verified_recruiters_only',
      profile_views INTEGER DEFAULT 0,
      featured INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS recruiter_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      recruiter_type TEXT NOT NULL DEFAULT 'Film Producer',
      company_name TEXT DEFAULT '',
      location TEXT DEFAULT '',
      website TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      intro_video_url TEXT DEFAULT '',
      notable_credits TEXT DEFAULT '[]',
      verification_requested INTEGER DEFAULT 0,
      verification_document_url TEXT DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now'))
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
      preferred_languages TEXT DEFAULT '[]',
      preferred_gender TEXT DEFAULT '',
      min_experience INTEGER DEFAULT 0,
      openings_count INTEGER DEFAULT 1,
      age_range TEXT DEFAULT '',
      required_skills TEXT DEFAULT '',
      moderation_status TEXT DEFAULT 'approved' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'closed')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      talent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      cover_note TEXT DEFAULT '',
      audition_video_url TEXT DEFAULT '',
      status TEXT DEFAULT 'Applied' CHECK (status IN ('Applied', 'Shortlisted', 'Interview Invited', 'Interview Scheduled', 'Hired', 'Rejected')),
      recruiter_notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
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
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_talent (
      recruiter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      talent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (recruiter_id, talent_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      opportunity_id TEXT DEFAULT '',
      body TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT DEFAULT 'info',
      link TEXT DEFAULT '',
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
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
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL,
      amount_inr INTEGER NOT NULL,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'past_due')),
      auto_renew INTEGER DEFAULT 1,
      renews_at TEXT DEFAULT '',
      cancelled_at TEXT DEFAULT '',
      payment_provider TEXT DEFAULT 'razorpay_ready',
      transaction_ref TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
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
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pdf_access_grants (
      id TEXT PRIMARY KEY,
      talent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'revoked')),
      message TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(talent_id, requester_id)
    );
  `);

  try {
    db.exec(`ALTER TABLE recruiter_profiles ADD COLUMN intro_video_url TEXT DEFAULT '';`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE talent_profiles ADD COLUMN experience_months INTEGER DEFAULT 0;`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE subscriptions ADD COLUMN auto_renew INTEGER DEFAULT 1;`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE subscriptions ADD COLUMN renews_at TEXT DEFAULT '';`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE subscriptions ADD COLUMN cancelled_at TEXT DEFAULT '';`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE opportunities ADD COLUMN openings_count INTEGER DEFAULT 1;`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE opportunities ADD COLUMN age_range TEXT DEFAULT '';`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE opportunities ADD COLUMN required_skills TEXT DEFAULT '';`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE talent_profiles ADD COLUMN video_links TEXT DEFAULT '[]';`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE talent_profiles ADD COLUMN portfolio_pdfs TEXT DEFAULT '[]';`);
  } catch {
    // Column already exists
  }
}

export function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
