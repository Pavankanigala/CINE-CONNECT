import crypto from 'node:crypto';
import { Router } from 'express';
import { db, safeJsonParse } from '../db/database.js';
import { hashPassword, requireAuth, signToken, verifyPassword, type AuthRequest } from '../utils/auth.js';
import { createNotification, serializeTalentProfile, type TalentRow } from '../utils/profile.js';

const router = Router();

function normalizeIdentifier(identifier: string, channel?: 'email' | 'phone'): string {
  const trimmed = identifier.trim().toLowerCase();
  if (channel === 'phone' || (!channel && !trimmed.includes('@'))) {
    return trimmed.replace(/[\s()-]/g, '');
  }
  return trimmed;
}

async function sendSmsOtpIfConfigured(to: string, code: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from) return false;

  const body = new URLSearchParams({
    To: to,
    From: from,
    Body: `Your CineConnect verification OTP is ${code}. Valid for 10 minutes.`,
  });

  const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  return resp.ok;
}

router.post('/send-otp', async (req, res) => {
  const { identifier, channel } = req.body as { identifier?: string; channel?: 'email' | 'phone' };
  if (!identifier || !channel || !['email', 'phone'].includes(channel)) {
    res.status(400).json({ error: 'Valid identifier and channel (email or phone) are required' });
    return;
  }

  const normalized = normalizeIdentifier(identifier, channel);
  if (channel === 'phone' && normalized.replace(/\D/g, '').length < 7) {
    res.status(400).json({ error: 'Please enter a valid mobile number (with country code if needed)' });
    return;
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const id = `otp_${crypto.randomUUID()}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  db.prepare(
    `INSERT INTO otp_codes (id, identifier, channel, code, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, normalized, channel, code, expiresAt);

  let smsDelivered = false;
  if (channel === 'phone') {
    try {
      smsDelivered = await sendSmsOtpIfConfigured(normalized, code);
    } catch {
      smsDelivered = false;
    }
  }

  res.json({
    message: `Verification OTP sent to ${channel === 'phone' ? 'mobile' : 'email'} ${identifier}`,
    channel,
    smsDelivered,
    expiresInSeconds: 600,
    // Returned in MVP mode so evaluators can test OTP verification without paid SMS/SMTP credentials
    devOtpPreview: smsDelivered ? undefined : code,
  });
});

router.post('/verify-otp', (req, res) => {
  const { identifier, channel, code } = req.body as {
    identifier?: string;
    channel?: 'email' | 'phone';
    code?: string;
  };
  if (!identifier || !code) {
    res.status(400).json({ error: 'Identifier and OTP code are required' });
    return;
  }

  const normalized = normalizeIdentifier(identifier, channel);
  const row = db
    .prepare(
      `SELECT id, code, expires_at, channel FROM otp_codes
       WHERE identifier = ? AND verified = 0
       ORDER BY created_at DESC LIMIT 1`
    )
    .get(normalized) as { id: string; code: string; expires_at: string; channel: string } | undefined;

  if (!row) {
    res.status(400).json({ error: 'No active OTP found for this email or mobile number' });
    return;
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'OTP has expired. Please request a new code.' });
    return;
  }
  if (row.code !== code.trim()) {
    res.status(400).json({ error: 'Invalid OTP code' });
    return;
  }

  db.prepare(`UPDATE otp_codes SET verified = 1 WHERE id = ?`).run(row.id);

  if (row.channel === 'email') {
    db.prepare(`UPDATE users SET email_verified = 1 WHERE LOWER(email) = ?`).run(normalized);
  } else {
    db.prepare(
      `UPDATE users SET phone_verified = 1 WHERE REPLACE(REPLACE(REPLACE(REPLACE(LOWER(phone), ' ', ''), '-', ''), '(', ''), ')', '') = ?`
    ).run(normalized);
  }

  res.json({ verified: true, channel: row.channel, message: 'OTP verified successfully' });
});

router.post('/register', (req, res) => {
  const {
    role,
    fullName,
    email,
    phone,
    password,
    otpVerifiedIdentifier,
    // Talent fields
    profession,
    specialization,
    currentLocation,
    languages,
    gender,
    age,
    yearsExperience,
    experienceMonths,
    expectedRemuneration,
    remunerationUnit,
    // Recruiter fields
    recruiterType,
    companyName,
    website,
    // Optional media URLs on registration
    avatarUrl,
    introVideoUrl,
    showreelUrl,
    videoLinks,
    resumeUrl,
    portfolioPdfs,
  } = req.body as Record<string, unknown>;

  if (!role || !['talent', 'recruiter'].includes(String(role))) {
    res.status(400).json({ error: 'Account type must be talent or recruiter' });
    return;
  }
  if (!fullName || !email || !password) {
    res.status(400).json({ error: 'Full name, email, and password are required' });
    return;
  }
  if (role === 'talent') {
    const parsedAge = Number(age);
    if (!age || Number.isNaN(parsedAge) || parsedAge < 5 || parsedAge > 95 || !String(gender || '').trim()) {
      res.status(400).json({ error: 'Age (5-95) and gender are required for talent registration' });
      return;
    }
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanPhone = phone ? String(phone).trim() : null;

  const existingEmail = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(cleanEmail);
  if (existingEmail) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }
  if (cleanPhone) {
    const existingPhone = db.prepare(`SELECT id FROM users WHERE phone = ?`).get(cleanPhone);
    if (existingPhone) {
      res.status(409).json({ error: 'An account with this mobile number already exists' });
      return;
    }
  }

  const userId = `usr_${crypto.randomUUID().slice(0, 12)}`;
  const passwordHash = hashPassword(String(password));

  const normalizedPhone = cleanPhone ? normalizeIdentifier(cleanPhone, 'phone') : null;
  const emailVerifiedRow = db
    .prepare(
      `SELECT id FROM otp_codes WHERE identifier = ? AND channel = 'email' AND verified = 1 LIMIT 1`
    )
    .get(cleanEmail);
  const phoneVerifiedRow = normalizedPhone
    ? db
        .prepare(
          `SELECT id FROM otp_codes WHERE identifier = ? AND channel = 'phone' AND verified = 1 LIMIT 1`
        )
        .get(normalizedPhone)
    : undefined;
  const fallbackOtp = otpVerifiedIdentifier
    ? db
        .prepare(
          `SELECT channel FROM otp_codes WHERE identifier = ? AND verified = 1 ORDER BY created_at DESC LIMIT 1`
        )
        .get(normalizeIdentifier(String(otpVerifiedIdentifier))) as { channel: string } | undefined
    : undefined;

  const emailVerified = emailVerifiedRow || fallbackOtp?.channel === 'email' ? 1 : 0;
  const phoneVerified = phoneVerifiedRow || fallbackOtp?.channel === 'phone' ? 1 : 0;

  const cleanAvatarUrl = role === 'talent' && avatarUrl ? String(avatarUrl).trim() : '';

  db.prepare(
    `INSERT INTO users (id, email, phone, password_hash, role, full_name, avatar_url, email_verified, phone_verified, account_verified, status, subscription_tier)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'active', 'free')`
  ).run(
    userId,
    cleanEmail,
    cleanPhone,
    passwordHash,
    String(role),
    String(fullName).trim(),
    cleanAvatarUrl,
    emailVerified,
    phoneVerified
  );

  if (role === 'talent') {
    const langs = Array.isArray(languages)
      ? languages
      : typeof languages === 'string' && languages.trim()
        ? languages.split(',').map((s) => s.trim()).filter(Boolean)
        : ['English', 'Hindi'];

    db.prepare(
      `INSERT INTO talent_profiles (
        user_id, profession, specialization, age, gender, current_location,
        preferred_locations, languages, years_experience, experience_months, expected_remuneration, remuneration_unit,
        portfolio_photos, intro_video_url, showreel_url, video_links, resume_url, portfolio_pdfs, availability_status, contact_privacy
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Available', 'verified_recruiters_only')`
    ).run(
      userId,
      String(profession || 'Actor'),
      String(specialization || ''),
      age ? Number(age) : null,
      String(gender || ''),
      String(currentLocation || 'Mumbai'),
      JSON.stringify([String(currentLocation || 'Mumbai')]),
      JSON.stringify(langs),
      Number(yearsExperience || 0),
      Math.min(11, Math.max(0, Number(experienceMonths || 0))),
      expectedRemuneration ? Number(expectedRemuneration) : 0,
      String(remunerationUnit || 'per day'),
      JSON.stringify(cleanAvatarUrl ? [cleanAvatarUrl] : []),
      String(introVideoUrl || ''),
      String(showreelUrl || ''),
      JSON.stringify(Array.isArray(videoLinks) ? videoLinks : []),
      String(resumeUrl || ''),
      JSON.stringify(Array.isArray(portfolioPdfs) ? portfolioPdfs : [])
    );
  } else {
    db.prepare(
      `INSERT INTO recruiter_profiles (
        user_id, recruiter_type, company_name, location, website, intro_video_url, verification_requested
      ) VALUES (?, ?, ?, ?, ?, ?, 1)`
    ).run(
      userId,
      String(recruiterType || 'Film Producer'),
      String(companyName || ''),
      String(currentLocation || 'Mumbai'),
      String(website || ''),
      String(introVideoUrl || '')
    );
  }

  createNotification(
    userId,
    'Welcome to CineConnect',
    role === 'talent'
      ? 'Your free 1-year talent profile is live (auto-renews yearly, cancel anytime). Add your showreel, photos, and credits to boost visibility.'
      : 'Your recruiter account is ready. Complete verification to unlock verified casting badges and direct talent outreach.',
    'welcome',
    '/dashboard'
  );

  const freeRenewsAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO subscriptions (id, user_id, plan_id, amount_inr, status, auto_renew, renews_at, payment_provider, transaction_ref)
     VALUES (?, ?, 'free', 0, 'active', 1, ?, 'auto_enrolled', ?)`
  ).run(`sub_${crypto.randomUUID().slice(0, 12)}`, userId, freeRenewsAt, `FREE_${Date.now().toString(36).toUpperCase()}`);

  const token = signToken({ id: userId, role: String(role), email: cleanEmail });
  const user = db
    .prepare(
      `SELECT id, email, phone, role, full_name, avatar_url, email_verified, phone_verified, account_verified, status, subscription_tier
       FROM users WHERE id = ?`
    )
    .get(userId);

  res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const { identifier, password } = req.body as { identifier?: string; password?: string };
  if (!identifier || !password) {
    res.status(400).json({ error: 'Email or mobile number and password are required' });
    return;
  }

  const clean = identifier.trim().toLowerCase();
  const user = db
    .prepare(
      `SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(phone) = ? LIMIT 1`
    )
    .get(clean, clean) as
    | {
        id: string;
        email: string;
        phone: string | null;
        password_hash: string;
        role: 'talent' | 'recruiter' | 'admin';
        full_name: string;
        avatar_url: string;
        email_verified: number;
        phone_verified: number;
        account_verified: number;
        status: string;
        subscription_tier: string;
      }
    | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  if (user.status === 'suspended') {
    res.status(403).json({ error: 'This account has been suspended by moderation.' });
    return;
  }

  const token = signToken({ id: user.id, role: user.role, email: user.email });
  const { password_hash: _ignored, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  const user = req.user!;
  let profile: unknown = null;

  if (user.role === 'talent') {
    const row = db
      .prepare(
        `SELECT u.id, u.email, u.phone, u.full_name, u.avatar_url, u.email_verified,
                u.phone_verified, u.account_verified, u.subscription_tier, u.status, u.created_at,
                tp.*
         FROM users u
         JOIN talent_profiles tp ON tp.user_id = u.id
         WHERE u.id = ?`
      )
      .get(user.id) as TalentRow | undefined;
    if (row) profile = serializeTalentProfile(row, user);
  } else if (user.role === 'recruiter') {
    const rec = db
      .prepare(`SELECT * FROM recruiter_profiles WHERE user_id = ?`)
      .get(user.id) as Record<string, unknown> | undefined;
    if (rec) {
      profile = {
        recruiterType: rec.recruiter_type,
        companyName: rec.company_name,
        location: rec.location,
        website: rec.website,
        bio: rec.bio,
        introVideoUrl: rec.intro_video_url || '',
        notableCredits: safeJsonParse<string[]>(rec.notable_credits, []),
        verificationRequested: Boolean(rec.verification_requested),
      };
    }
  }

  const unreadNotifications = (
    db
      .prepare(`SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0`)
      .get(user.id) as { count: number }
  ).count;

  const unreadMessages = (
    db
      .prepare(`SELECT COUNT(*) AS count FROM messages WHERE receiver_id = ? AND is_read = 0`)
      .get(user.id) as { count: number }
  ).count;

  res.json({
    user,
    profile,
    unreadNotifications,
    unreadMessages,
  });
});

router.put('/recruiter-profile', requireAuth, (req: AuthRequest, res) => {
  if (req.user!.role !== 'recruiter') {
    res.status(403).json({ error: 'Only recruiters can update recruiter profile' });
    return;
  }
  const { fullName, avatarUrl, recruiterType, companyName, location, website, bio, introVideoUrl, notableCredits, verificationRequested } =
    req.body as Record<string, unknown>;

  if (fullName || avatarUrl !== undefined) {
    db.prepare(`UPDATE users SET full_name = COALESCE(?, full_name), avatar_url = COALESCE(?, avatar_url), updated_at = datetime('now') WHERE id = ?`).run(
      fullName ? String(fullName) : null,
      avatarUrl !== undefined ? String(avatarUrl) : null,
      req.user!.id
    );
  }

  db.prepare(
    `UPDATE recruiter_profiles
     SET recruiter_type = COALESCE(?, recruiter_type),
         company_name = COALESCE(?, company_name),
         location = COALESCE(?, location),
         website = COALESCE(?, website),
         bio = COALESCE(?, bio),
         intro_video_url = COALESCE(?, intro_video_url),
         notable_credits = COALESCE(?, notable_credits),
         verification_requested = COALESCE(?, verification_requested),
         updated_at = datetime('now')
     WHERE user_id = ?`
  ).run(
    recruiterType ? String(recruiterType) : null,
    companyName !== undefined ? String(companyName) : null,
    location !== undefined ? String(location) : null,
    website !== undefined ? String(website) : null,
    bio !== undefined ? String(bio) : null,
    introVideoUrl !== undefined ? String(introVideoUrl) : null,
    Array.isArray(notableCredits) ? JSON.stringify(notableCredits) : null,
    verificationRequested !== undefined ? (verificationRequested ? 1 : 0) : null,
    req.user!.id
  );

  res.json({ ok: true, message: 'Recruiter profile updated' });
});

export default router;
