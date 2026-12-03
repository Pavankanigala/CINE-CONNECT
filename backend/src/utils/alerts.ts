import crypto from 'node:crypto';
import { db, safeJsonParse } from '../db/database.js';
import { createNotification } from './profile.js';

interface OpportunityAlertRow {
  id: string;
  recruiter_id: string;
  project_name: string;
  category: string;
  required_talent: string;
  location: string;
  remuneration: string;
  preferred_gender: string;
  required_skills: string;
  moderation_status: string;
  company_name: string;
  recruiter_name: string;
}

interface TalentCandidateRow {
  id: string;
  email: string;
  phone: string | null;
  full_name: string;
  profession: string;
  specialization: string;
  skills: string;
  gender: string;
}

async function sendEmailIfConfigured(
  to: string,
  subject: string,
  text: string
): Promise<{ status: string; provider: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'alerts@cineconnect.in';
  if (!apiKey) {
    return { status: 'queued_demo', provider: 'smtp_ready' };
  }
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    return resp.ok
      ? { status: 'sent', provider: 'resend' }
      : { status: 'queued_demo', provider: 'resend_fallback' };
  } catch {
    return { status: 'queued_demo', provider: 'smtp_ready' };
  }
}

async function sendSmsIfConfigured(
  to: string,
  body: string
): Promise<{ status: string; provider: string }> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from) {
    return { status: 'queued_demo', provider: 'sms_ready' };
  }
  try {
    const cleanPhone = to.replace(/[\s()-]/g, '');
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ To: cleanPhone, From: from, Body: body }),
      }
    );
    return resp.ok
      ? { status: 'sent', provider: 'twilio' }
      : { status: 'queued_demo', provider: 'twilio_fallback' };
  } catch {
    return { status: 'queued_demo', provider: 'sms_ready' };
  }
}

function artistMatchesOpportunity(
  artist: TalentCandidateRow,
  opp: OpportunityAlertRow
): boolean {
  const reqRole = opp.required_talent.trim().toLowerCase();
  const prof = (artist.profession || '').trim().toLowerCase();
  const spec = (artist.specialization || '').trim().toLowerCase();
  const artistSkills = safeJsonParse<string[]>(artist.skills, []).map((s) => s.toLowerCase());

  if (opp.preferred_gender && artist.gender) {
    if (opp.preferred_gender.toLowerCase() !== artist.gender.toLowerCase()) {
      return false;
    }
  }

  const roleMatch =
    prof === reqRole ||
    prof.includes(reqRole) ||
    reqRole.includes(prof) ||
    spec.includes(reqRole) ||
    artistSkills.some((sk) => sk.includes(reqRole) || reqRole.includes(sk));

  if (roleMatch) return true;

  if (opp.required_skills && opp.required_skills.trim()) {
    const reqTokens = opp.required_skills
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 3);
    if (
      reqTokens.some(
        (tok) =>
          spec.includes(tok) ||
          prof.includes(tok) ||
          artistSkills.some((sk) => sk.includes(tok) || tok.includes(sk))
      )
    ) {
      return true;
    }
  }

  return false;
}

export async function notifyMatchingArtistsForOpportunity(opportunityId: string): Promise<{
  matchedArtists: number;
  emailAlerts: number;
  smsAlerts: number;
}> {
  const opp = db
    .prepare(
      `SELECT o.*, COALESCE(rp.company_name, u.full_name) AS company_name, u.full_name AS recruiter_name
       FROM opportunities o
       JOIN users u ON u.id = o.recruiter_id
       LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
       WHERE o.id = ?`
    )
    .get(opportunityId) as OpportunityAlertRow | undefined;

  if (!opp || opp.moderation_status !== 'approved') {
    return { matchedArtists: 0, emailAlerts: 0, smsAlerts: 0 };
  }

  const candidates = db
    .prepare(
      `SELECT u.id, u.email, u.phone, u.full_name,
              tp.profession, tp.specialization, tp.skills, tp.gender
       FROM users u
       JOIN talent_profiles tp ON tp.user_id = u.id
       WHERE u.role = 'talent' AND u.status = 'active'`
    )
    .all() as unknown as TalentCandidateRow[];

  const matched = candidates.filter((c) => artistMatchesOpportunity(c, opp));
  let emailAlerts = 0;
  let smsAlerts = 0;

  const insertDispatch = db.prepare(
    `INSERT INTO notification_dispatches (id, user_id, opportunity_id, channel, recipient, subject, body, status, provider)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const artist of matched) {
    const alreadySent = db
      .prepare(
        `SELECT 1 FROM notification_dispatches WHERE user_id = ? AND opportunity_id = ? LIMIT 1`
      )
      .get(artist.id, opp.id);
    if (alreadySent) continue;

    const subject = `CineConnect Casting Match: ${opp.required_talent} needed for ${opp.project_name}`;
    const body = `Hi ${artist.full_name}, ${opp.company_name} posted a new requirement matching your profile (${artist.profession}${artist.specialization ? ` - ${artist.specialization}` : ''}): "${opp.project_name}" (${opp.category}) in ${opp.location}. Pay: ${opp.remuneration}. Apply on CineConnect.`;

    createNotification(
      artist.id,
      `New Role Match: ${opp.project_name}`,
      `${opp.company_name} needs ${opp.required_talent} in ${opp.location} (${opp.remuneration}).`,
      'casting_match',
      '/opportunities'
    );

    if (artist.email) {
      const emailRes = await sendEmailIfConfigured(artist.email, subject, body);
      insertDispatch.run(
        `dsp_${crypto.randomUUID().slice(0, 12)}`,
        artist.id,
        opp.id,
        'email',
        artist.email,
        subject,
        body,
        emailRes.status,
        emailRes.provider
      );
      emailAlerts += 1;
    }

    if (artist.phone && artist.phone.trim()) {
      const smsRes = await sendSmsIfConfigured(artist.phone, body);
      insertDispatch.run(
        `dsp_${crypto.randomUUID().slice(0, 12)}`,
        artist.id,
        opp.id,
        'sms',
        artist.phone,
        subject,
        body,
        smsRes.status,
        smsRes.provider
      );
      smsAlerts += 1;
    }
  }

  return { matchedArtists: matched.length, emailAlerts, smsAlerts };
}
