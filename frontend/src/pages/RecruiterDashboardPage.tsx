import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Film,
  MessageSquare,
  Plus,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { PostRequirementModal } from '../components/PostRequirementModal';
import { VideoEmbedCard } from '../components/VideoEmbedCard';
import { TalentCard } from '../components/TalentCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest, uploadFile } from '../lib/api';
import type { ApplicationRow, InterviewRow, Opportunity, TalentProfile } from '../types';

interface RecruiterProfileData {
  recruiterType?: string;
  companyName?: string;
  location?: string;
  website?: string;
  bio?: string;
  introVideoUrl?: string;
}

export const RecruiterDashboardPage: React.FC = () => {
  const { user, profile, unreadMessages, refreshSession } = useAuth();
  const recruiterProfile = profile as RecruiterProfileData | null;
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'post' ? 'opportunities' : 'applications';

  const [tab, setTab] = useState<'applications' | 'opportunities' | 'saved' | 'interviews' | 'studio'>(
    initialTab
  );
  const [studioVideoUrl, setStudioVideoUrl] = useState('');
  const [studioBio, setStudioBio] = useState('');
  const [studioCompany, setStudioCompany] = useState('');
  const [studioWebsite, setStudioWebsite] = useState('');
  const [uploadingReel, setUploadingReel] = useState(false);
  const [studioSavedMsg, setStudioSavedMsg] = useState('');
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [savedTalent, setSavedTalent] = useState<TalentProfile[]>([]);
  const [interviews, setInterviews] = useState<InterviewRow[]>([]);

  // Post Project Requirement Modal
  const [showPostForm, setShowPostForm] = useState(searchParams.get('tab') === 'post');
  const [postStatusMsg, setPostStatusMsg] = useState('');

  // Interview Invite Modal
  const [inviteApp, setInviteApp] = useState<ApplicationRow | null>(null);
  const [scheduledAt, setScheduledAt] = useState('2026-12-18 11:00 AM IST');
  const [mode, setMode] = useState('Video Audition');
  const [locationOrLink, setLocationOrLink] = useState('https://meet.cineconnect.in/audition-room');
  const [notes, setNotes] = useState('');

  const loadAll = useCallback(async () => {
    const [oppRes, appRes, savedRes, intRes] = await Promise.all([
      apiRequest<{ opportunities: Opportunity[] }>('/opportunities?mine=true'),
      apiRequest<{ applications: ApplicationRow[] }>('/applications/recruiter'),
      apiRequest<{ talent: TalentProfile[] }>('/talent/saved/list'),
      apiRequest<{ interviews: InterviewRow[] }>('/interviews/mine'),
    ]);
    setOpportunities(oppRes.opportunities);
    setApplications(appRes.applications);
    setSavedTalent(savedRes.talent);
    setInterviews(intRes.interviews);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (recruiterProfile) {
      setStudioVideoUrl(recruiterProfile.introVideoUrl || '');
      setStudioBio(recruiterProfile.bio || '');
      setStudioCompany(recruiterProfile.companyName || '');
      setStudioWebsite(recruiterProfile.website || '');
    }
  }, [recruiterProfile]);

  const handleSaveStudioProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudioSavedMsg('');
    await apiRequest('/auth/recruiter-profile', {
      method: 'PUT',
      body: JSON.stringify({
        companyName: studioCompany,
        website: studioWebsite,
        bio: studioBio,
        introVideoUrl: studioVideoUrl,
      }),
    });
    await refreshSession();
    setStudioSavedMsg('Studio profile & production reel saved!');
  };

  const handleUpdateAppStatus = async (appId: string, status: string) => {
    await apiRequest(`/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    void loadAll();
  };

  const handleSendInterviewInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteApp) return;
    await apiRequest('/interviews', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: inviteApp.id,
        scheduledAt,
        mode,
        locationOrLink,
        notes,
      }),
    });
    setInviteApp(null);
    void loadAll();
  };

  const shortlistedCount = applications.filter((a) =>
    ['Shortlisted', 'Interview Invited', 'Interview Scheduled'].includes(a.status)
  ).length;
  const hiredCount = applications.filter((a) => a.status === 'Hired').length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Recruiter Casting Studio
            </h1>
            {user?.account_verified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 bg-gold-500/15 px-3 py-1 text-xs font-semibold text-gold-300">
                <BadgeCheck className="h-4 w-4" /> Verified Recruiter
              </span>
            ) : (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-300">
                Verification Pending Admin Review
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            Manage casting calls, review applicants, shortlist talent, and schedule auditions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/discover"
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:border-gold-400"
          >
            Search Talent
          </Link>
          <button
            onClick={() => {
              setTab('opportunities');
              setShowPostForm(true);
            }}
            className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
          >
            <Plus className="h-4 w-4" /> Post Casting Call
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {[
          { label: 'Posted Calls', value: opportunities.length, icon: Briefcase },
          { label: 'Applications', value: applications.length, icon: Users },
          { label: 'Shortlisted', value: shortlistedCount, icon: CheckCircle2 },
          { label: 'Saved Talent', value: savedTalent.length, icon: Bookmark },
          { label: 'Interviews', value: interviews.length, icon: Calendar },
          { label: 'Hired', value: hiredCount, icon: BadgeCheck },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="cinema-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>{kpi.label}</span>
                <Icon className="h-4 w-4 text-gold-400" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {postStatusMsg && (
        <div className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {postStatusMsg}
        </div>
      )}

      {recruiterProfile?.introVideoUrl && tab !== 'studio' && (
        <div className="cinema-card mb-6 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
          <video
            controls
            src={recruiterProfile.introVideoUrl}
            className="aspect-video w-full rounded-xl bg-black sm:w-64 shrink-0"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold-400">
              Studio / Production Reel
            </p>
            <h2 className="mt-1 text-base font-bold text-white">
              {recruiterProfile.companyName || user?.full_name}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {recruiterProfile.bio || 'Your studio intro reel is attached to your recruiter profile.'}
            </p>
            <button
              onClick={() => setTab('studio')}
              className="mt-3 text-xs font-semibold text-gold-400 hover:underline"
            >
              Edit Studio Profile &amp; Reel
            </button>
          </div>
        </div>
      )}

      {/* TABS */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { id: 'applications', label: `Applications (${applications.length})` },
          { id: 'opportunities', label: `Posted Opportunities (${opportunities.length})` },
          { id: 'saved', label: `Saved Talent (${savedTalent.length})` },
          { id: 'interviews', label: `Interview Schedule (${interviews.length})` },
          { id: 'studio', label: 'Studio Profile & Reel' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-gold-500 text-black'
                : 'border border-white/10 bg-white/5 text-zinc-300 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
        <Link
          to="/messages"
          className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200"
        >
          <MessageSquare className="h-3.5 w-3.5 text-gold-400" />
          Messages {unreadMessages > 0 ? `(${unreadMessages})` : ''}
        </Link>
      </div>

      {/* TAB: APPLICATIONS */}
      {tab === 'applications' && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="cinema-card rounded-2xl p-10 text-center text-sm text-zinc-400">
              No applications received yet.
            </div>
          ) : (
            applications.map((app) => (
              <div key={app.id} className="cinema-card rounded-2xl p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="flex items-start gap-4">
                    <img
                      src={app.talent_avatar || '/images/talent-ananya.png'}
                      alt={app.talent_name}
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/talent/${app.talent_id}`}
                          className="text-base font-bold text-white hover:text-gold-400"
                        >
                          {app.talent_name}
                        </Link>
                        {app.talent_verified === 1 && (
                          <BadgeCheck className="h-4 w-4 text-gold-400" />
                        )}
                        <span className="rounded-full border border-gold-500/35 bg-gold-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-gold-300">
                          {app.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">
                        Applied for <strong className="text-zinc-200">{app.project_name}</strong> &bull;{' '}
                        {app.profession} &bull; {app.current_location} ({app.years_experience} yrs)
                      </p>
                      <p className="mt-2 text-xs text-zinc-300">{app.cover_note}</p>
                      {app.audition_video_url && (
                        <a
                          href={app.audition_video_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-block text-xs font-semibold text-gold-400 underline"
                        >
                          Watch Attached Audition Video
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => void handleUpdateAppStatus(app.id, 'Shortlisted')}
                      className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      Shortlist
                    </button>
                    <button
                      onClick={() => setInviteApp(app)}
                      className="gold-button rounded-xl px-3 py-2 text-xs"
                    >
                      Invite to Interview
                    </button>
                    <button
                      onClick={() => void handleUpdateAppStatus(app.id, 'Hired')}
                      className="rounded-xl border border-gold-500/40 bg-gold-500/15 px-3 py-2 text-xs font-semibold text-gold-300"
                    >
                      Confirm Hire
                    </button>
                    <button
                      onClick={() => void handleUpdateAppStatus(app.id, 'Rejected')}
                      className="rounded-xl border border-red-500/30 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10"
                    >
                      Decline
                    </button>
                    <Link
                      to={`/messages?with=${app.talent_id}`}
                      className="rounded-xl border border-white/15 px-3 py-2 text-xs text-zinc-200 hover:border-gold-400"
                    >
                      Message
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: OPPORTUNITIES */}
      {tab === 'opportunities' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              Publish single or multi-role artist requirements for your film, OTT, or ad projects.
            </p>
            <button
              onClick={() => setShowPostForm(true)}
              className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Plus className="h-4 w-4" /> Post Artist Requirement
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {opportunities.map((opp) => (
              <div key={opp.id} className="cinema-card rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gold-400">{opp.category}</span>
                  <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] uppercase text-zinc-300">
                    {opp.moderationStatus}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-white">{opp.projectName}</h3>
                <p className="mt-1 text-xs text-zinc-400">
                  {opp.requiredTalent}
                  {opp.openingsCount > 1 ? ` (${opp.openingsCount} needed)` : ''} &bull;{' '}
                  {opp.location} &bull; {opp.remuneration}
                </p>
                {(opp.preferredGender || opp.ageRange || opp.minExperience > 0) && (
                  <p className="mt-1.5 text-[11px] text-gold-300">
                    {[
                      opp.preferredGender,
                      opp.ageRange ? `Age ${opp.ageRange}` : '',
                      opp.minExperience > 0 ? `Min ${opp.minExperience} yrs` : '',
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}
                <p className="mt-3 text-xs text-zinc-300">
                  {opp.applicantCount} total applicants &bull; Deadline: {opp.applicationDeadline}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: SAVED TALENT */}
      {tab === 'saved' && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedTalent.length === 0 ? (
            <p className="text-sm text-zinc-400">No saved talent profiles yet.</p>
          ) : (
            savedTalent.map((t) => (
              <TalentCard
                key={t.id}
                talent={t}
                showSave
                saved
                onToggleSave={async (id) => {
                  await apiRequest(`/talent/${id}/save`, { method: 'DELETE' });
                  void loadAll();
                }}
              />
            ))
          )}
        </div>
      )}

      {/* TAB: INTERVIEWS */}
      {tab === 'interviews' && (
        <div className="space-y-3">
          {interviews.length === 0 ? (
            <p className="text-sm text-zinc-400">No scheduled interviews yet.</p>
          ) : (
            interviews.map((inv) => (
              <div key={inv.id} className="cinema-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
                <div>
                  <h3 className="font-bold text-white">
                    {inv.talent_name} — {inv.project_name}
                  </h3>
                  <p className="text-xs text-gold-400">
                    {inv.mode} &bull; {inv.scheduled_at}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">{inv.location_or_link}</p>
                </div>
                <span className="rounded-full border border-gold-500/35 bg-gold-500/15 px-3 py-1 text-xs font-semibold text-gold-300">
                  {inv.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: STUDIO PROFILE & REEL */}
      {tab === 'studio' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveStudioProfile}
            className="cinema-card space-y-4 rounded-2xl p-6 lg:col-span-7"
          >
            <h2 className="text-lg font-bold text-white">Studio Profile &amp; Production Reel</h2>
            {studioSavedMsg && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                {studioSavedMsg}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Company / Studio Name</label>
                <input
                  value={studioCompany}
                  onChange={(e) => setStudioCompany(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Website / IMDb</label>
                <input
                  value={studioWebsite}
                  onChange={(e) => setStudioWebsite(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">About Studio</label>
              <textarea
                rows={3}
                value={studioBio}
                onChange={(e) => setStudioBio(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Production / Company Reel Video
              </label>
              <div className="flex gap-2">
                <input
                  value={studioVideoUrl}
                  onChange={(e) => setStudioVideoUrl(e.target.value)}
                  placeholder="Video URL or upload"
                  className="flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingReel ? 'Uploading...' : 'Upload Video'}
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingReel(true);
                      try {
                        const uploaded = await uploadFile(f);
                        setStudioVideoUrl(uploaded.url);
                      } finally {
                        setUploadingReel(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
            <button type="submit" className="gold-button rounded-xl px-6 py-2.5 text-sm">
              Save Studio Profile
            </button>
          </form>

          <div className="cinema-card rounded-2xl p-6 lg:col-span-5">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
              <Film className="h-4 w-4 text-gold-400" /> Production Reel Preview
            </h3>
            {studioVideoUrl ? (
              <VideoEmbedCard url={studioVideoUrl} label="Studio Reel" />
            ) : (
              <p className="py-12 text-center text-xs text-zinc-500">
                No production reel uploaded yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* INTERVIEW MODAL */}
      {inviteApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-charcoal p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-white">Invite {inviteApp.talent_name}</h3>
              <button onClick={() => setInviteApp(null)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSendInterviewInvite} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Date &amp; Time</label>
                <input
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Audition / Interview Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                >
                  <option>Video Audition</option>
                  <option>In-Person Screen Test</option>
                  <option>Studio Call</option>
                  <option>Self-Tape Submission</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Studio Address or Call Link</label>
                <input
                  required
                  value={locationOrLink}
                  onChange={(e) => setLocationOrLink(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Notes / Sides</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <button type="submit" className="gold-button w-full rounded-xl py-2.5 text-sm">
                Send Interview Invitation
              </button>
            </form>
          </div>
        </div>
      )}
      {showPostForm && (
        <PostRequirementModal
          onClose={() => setShowPostForm(false)}
          onSuccess={(msg) => {
            setPostStatusMsg(msg);
            void loadAll();
          }}
        />
      )}
    </div>
  );
};
