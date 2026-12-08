import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Link2,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { VideoEmbedCard } from '../components/VideoEmbedCard';
import { AVAILABILITY_STATUSES, TALENT_PROFESSIONS } from '../constants/taxonomy';
import { useAuth } from '../context/AuthContext';
import { apiRequest, uploadFile } from '../lib/api';
import type {
  ApplicationRow,
  AuditionVideo,
  InterviewRow,
  MediaDocument,
  ProjectCredit,
  TalentProfile,
} from '../types';

interface DispatchAlert {
  id: string;
  opportunity_id: string;
  channel: 'email' | 'sms';
  recipient: string;
  subject: string;
  body: string;
  status: string;
  provider: string;
  project_name?: string;
  required_talent?: string;
  location?: string;
  created_at: string;
}

interface PdfAccessRequest {
  id: string;
  requester_id: string;
  status: 'pending' | 'approved' | 'rejected' | 'revoked';
  message: string;
  created_at: string;
  updated_at: string;
  requester_name: string;
  requester_email: string;
  requester_role: string;
  requester_avatar: string;
  requester_verified: number;
  company_name?: string;
  recruiter_type?: string;
}

export const TalentDashboardPage: React.FC = () => {
  const { user, profile, unreadMessages, refreshSession } = useAuth();
  const talent = profile as TalentProfile | null;

  const [tab, setTab] = useState<'overview' | 'alerts' | 'pdf-access' | 'edit' | 'interviews'>('overview');
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [interviews, setInterviews] = useState<InterviewRow[]>([]);
  const [dispatches, setDispatches] = useState<DispatchAlert[]>([]);
  const [pdfRequests, setPdfRequests] = useState<PdfAccessRequest[]>([]);

  // Editable Profile Form State
  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [profession, setProfession] = useState('Actor');
  const [specialization, setSpecialization] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [preferredLocations, setPreferredLocations] = useState('');
  const [languages, setLanguages] = useState('');
  const [skills, setSkills] = useState('');
  const [yearsExperience, setYearsExperience] = useState('0');
  const [experienceMonths, setExperienceMonths] = useState('0');
  const [bio, setBio] = useState('');
  const [expectedRemuneration, setExpectedRemuneration] = useState('0');
  const [remunerationUnit, setRemunerationUnit] = useState('per day');
  const [availabilityStatus, setAvailabilityStatus] = useState('Available');
  const [contactPrivacy, setContactPrivacy] = useState<
    'public' | 'verified_recruiters_only' | 'shortlisted_only' | 'hidden'
  >('verified_recruiters_only');
  const [introVideoUrl, setIntroVideoUrl] = useState('');
  const [showreelUrl, setShowreelUrl] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [portfolioPhotos, setPortfolioPhotos] = useState<string[]>([]);
  const [auditionVideos, setAuditionVideos] = useState<AuditionVideo[]>([]);
  const [videoLinks, setVideoLinks] = useState<MediaDocument[]>([]);
  const [portfolioPdfs, setPortfolioPdfs] = useState<MediaDocument[]>([]);
  const [previousProjects, setPreviousProjects] = useState<ProjectCredit[]>([]);

  // New credit / audition / media helper inputs
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjRole, setNewProjRole] = useState('');
  const [newProjYear, setNewProjYear] = useState('2025');
  const [newProjFormat, setNewProjFormat] = useState('Feature Film');
  const [newAudTitle, setNewAudTitle] = useState('');
  const [newAudUrl, setNewAudUrl] = useState('');
  const [newVideoLinkTitle, setNewVideoLinkTitle] = useState('');
  const [newVideoLinkUrl, setNewVideoLinkUrl] = useState('');
  const [newPdfTitle, setNewPdfTitle] = useState('');
  const [newPdfUrl, setNewPdfUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [uploadingLabel, setUploadingLabel] = useState('');

  const loadActivity = useCallback(async () => {
    const [appsRes, intRes, dspRes, pdfRes] = await Promise.all([
      apiRequest<{ applications: ApplicationRow[] }>('/applications/mine'),
      apiRequest<{ interviews: InterviewRow[] }>('/interviews/mine'),
      apiRequest<{ dispatches: DispatchAlert[] }>('/messages/dispatches'),
      apiRequest<{ requests: PdfAccessRequest[] }>('/talent/me/pdf-access'),
    ]);
    setApplications(appsRes.applications);
    setInterviews(intRes.interviews);
    setDispatches(dspRes.dispatches);
    setPdfRequests(pdfRes.requests);
  }, []);

  const handlePdfAccessDecision = async (
    requesterId: string,
    status: 'approved' | 'rejected' | 'revoked'
  ) => {
    await apiRequest(`/talent/me/pdf-access/${requesterId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadActivity();
  };

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  useEffect(() => {
    if (talent) {
      setFullName(talent.fullName || '');
      setAvatarUrl(talent.avatarUrl || '');
      setProfession(talent.profession || 'Actor');
      setSpecialization(talent.specialization || '');
      setAge(talent.age ? String(talent.age) : '');
      setGender(talent.gender || '');
      setCurrentLocation(talent.currentLocation || '');
      setPreferredLocations(talent.preferredLocations.join(', '));
      setLanguages(talent.languages.join(', '));
      setSkills(talent.skills.join(', '));
      setYearsExperience(String(talent.yearsExperience || 0));
      setExperienceMonths(String(talent.experienceMonths || 0));
      setBio(talent.bio || '');
      setExpectedRemuneration(String(talent.expectedRemuneration || 0));
      setRemunerationUnit(talent.remunerationUnit || 'per day');
      setAvailabilityStatus(talent.availabilityStatus || 'Available');
      setContactPrivacy(talent.contactPrivacy || 'verified_recruiters_only');
      setIntroVideoUrl(talent.introVideoUrl || '');
      setShowreelUrl(talent.showreelUrl || '');
      setResumeUrl(talent.resumeUrl || '');
      setPortfolioPhotos(talent.portfolioPhotos || []);
      setAuditionVideos(talent.auditionVideos || []);
      setVideoLinks(talent.videoLinks || []);
      setPortfolioPdfs(talent.portfolioPdfs || []);
      setPreviousProjects(talent.previousProjects || []);
    }
  }, [talent]);

  const handleUpload = async (
    file: File,
    label: string,
    onUrl: (url: string) => void
  ) => {
    setUploadingLabel(label);
    try {
      const res = await uploadFile(file);
      onUrl(res.url);
    } finally {
      setUploadingLabel('');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveNotice('');
    try {
      await apiRequest('/talent/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          avatarUrl,
          profession,
          specialization,
          age: age ? Number(age) : null,
          gender,
          currentLocation,
          preferredLocations: preferredLocations.split(',').map((s) => s.trim()).filter(Boolean),
          languages: languages.split(',').map((s) => s.trim()).filter(Boolean),
          skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
          yearsExperience: Number(yearsExperience || 0),
          experienceMonths: Number(experienceMonths || 0),
          bio,
          expectedRemuneration: Number(expectedRemuneration || 0),
          remunerationUnit,
          availabilityStatus,
          contactPrivacy,
          introVideoUrl,
          showreelUrl,
          resumeUrl,
          portfolioPhotos,
          auditionVideos,
          videoLinks,
          portfolioPdfs,
          previousProjects,
        }),
      });
      await refreshSession();
      setSaveNotice('Profile & portfolio updated successfully!');
    } finally {
      setSaving(false);
    }
  };

  const handleInterviewResponse = async (interviewId: string, status: string) => {
    await apiRequest(`/interviews/${interviewId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    void loadActivity();
  };

  const shortlistedCount = applications.filter((a) =>
    ['Shortlisted', 'Interview Invited', 'Interview Scheduled', 'Hired'].includes(a.status)
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* HEADER */}
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <img
            src={talent?.avatarUrl || '/images/talent-ananya.png'}
            alt={user?.full_name}
            className="h-16 w-16 rounded-2xl border border-gold-500/40 object-cover"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {user?.full_name}
              </h1>
              {talent?.accountVerified && (
                <BadgeCheck className="h-5 w-5 text-gold-400" />
              )}
            </div>
            <p className="text-sm text-gold-400">
              {talent?.profession} &bull; {talent?.currentLocation}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {user && (
            <Link
              to={`/talent/${user.id}`}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:border-gold-400"
            >
              View Public Profile
            </Link>
          )}
          <Link
            to="/productions"
            className="rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-xs font-semibold text-gold-300 hover:bg-gold-500/20"
          >
            Contact Productions
          </Link>
          <Link to="/opportunities" className="gold-button rounded-xl px-4 py-2.5 text-xs">
            Browse Casting Calls
          </Link>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Profile Views</span>
            <Eye className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {talent?.profileViews ?? 0}
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Job Applications</span>
            <Briefcase className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">{applications.length}</p>
        </div>
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Shortlisted</span>
            <Star className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-400">
            {shortlistedCount}
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Interview Invites</span>
            <Calendar className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-gold-300">{interviews.length}</p>
        </div>
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Profile Completion</span>
            <CheckCircle2 className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {talent?.completionPercentage ?? 0}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-gold-500 to-emerald-400"
              style={{ width: `${talent?.completionPercentage ?? 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* NAV TABS */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { id: 'overview', label: 'Applications & Pipeline' },
          { id: 'alerts', label: `Role Alerts (${dispatches.length})` },
          {
            id: 'pdf-access',
            label: `PDF Authorizations (${
              pdfRequests.filter((r) => r.status === 'pending').length
            } pending)`,
          },
          { id: 'interviews', label: `Interview Invitations (${interviews.length})` },
          { id: 'edit', label: 'Edit Portfolio, Videos & Privacy' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === item.id
                ? 'bg-gold-500 text-black'
                : 'border border-white/10 bg-white/5 text-zinc-300 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
        <Link
          to="/messages"
          className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-gold-400"
        >
          <MessageSquare className="h-3.5 w-3.5 text-gold-400" />
          Messages {unreadMessages > 0 ? `(${unreadMessages} unread)` : ''}
        </Link>
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {(talent?.introVideoUrl ||
            talent?.showreelUrl ||
            (talent?.auditionVideos?.length ?? 0) > 0 ||
            (talent?.videoLinks?.length ?? 0) > 0) && (
            <div className="cinema-card rounded-2xl p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <Film className="h-5 w-5 text-gold-400" /> My Profile Videos &amp; Video Links
                </h2>
                <button
                  onClick={() => setTab('edit')}
                  className="text-xs font-semibold text-gold-400 hover:underline"
                >
                  Manage Videos &amp; PDFs
                </button>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {talent?.introVideoUrl && (
                  <VideoEmbedCard url={talent.introVideoUrl} label="Introduction Video" />
                )}
                {talent?.showreelUrl && (
                  <VideoEmbedCard url={talent.showreelUrl} label="Showreel / Audition Reel" />
                )}
                {talent?.videoLinks?.map((v, i) => (
                  <VideoEmbedCard
                    key={`ov-lnk-${i}`}
                    url={v.url}
                    label="Video Link"
                    title={v.title}
                  />
                ))}
              </div>
            </div>
          )}

          {(talent?.resumeUrl || (talent?.portfolioPdfs?.length ?? 0) > 0) && (
            <div className="cinema-card rounded-2xl p-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <FileText className="h-5 w-5 text-gold-400" /> Uploaded PDFs &amp; Scripts
                </h2>
                <button
                  onClick={() => setTab('edit')}
                  className="text-xs font-semibold text-gold-400 hover:underline"
                >
                  Upload PDF Files
                </button>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {talent?.resumeUrl && (
                  <a
                    href={talent.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/20"
                  >
                    <FileText className="h-4 w-4" /> Resume PDF
                  </a>
                )}
                {talent?.portfolioPdfs?.map((doc, i) => (
                  <a
                    key={`ov-pdf-${i}`}
                    href={doc.viewUrl || doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-gold-500/40 hover:text-gold-300"
                  >
                    <FileText className="h-4 w-4 text-gold-400" /> {doc.title}
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="cinema-card overflow-hidden rounded-2xl p-6">
          <h2 className="mb-4 text-lg font-bold text-white">My Job Applications</h2>
          {applications.length === 0 ? (
            <div className="py-10 text-center text-sm text-zinc-400">
              You haven&apos;t applied to any casting calls yet.{' '}
              <Link to="/opportunities" className="text-gold-400 underline">
                Explore active opportunities
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-obsidian/70 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <h3 className="font-bold text-white">{app.project_name}</h3>
                    <p className="text-xs text-zinc-400">
                      {app.company_name || app.recruiter_name} &bull; {app.required_talent} &bull;{' '}
                      {app.location}
                    </p>
                    {app.recruiter_notes && (
                      <p className="mt-1.5 text-xs text-gold-300">
                        Casting Note: {app.recruiter_notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full border border-gold-500/35 bg-gold-500/15 px-3 py-1 text-xs font-semibold text-gold-300">
                      {app.status}
                    </span>
                    {app.recruiter_id && (
                      <Link
                        to={`/messages?with=${app.recruiter_id}`}
                        className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:border-gold-400"
                      >
                        Message
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          </div>
        </div>
      )}

      {/* TAB: ROLE ALERTS (EMAIL & SMS) */}
      {tab === 'alerts' && (
        <div className="cinema-card space-y-4 rounded-2xl p-6">
          <div className="flex flex-col justify-between gap-2 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-white">
                Casting Alerts Sent to Your Email &amp; Mobile
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Automatic notifications triggered when productions post requirements matching your{' '}
                <strong className="text-gold-300">{talent?.profession}</strong> profile
                {talent?.specialization ? ` (${talent.specialization})` : ''}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] text-zinc-300">
              <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-obsidian px-2.5 py-1">
                <Mail className="h-3 w-3 text-gold-400" /> {user?.email}
              </span>
              {user?.phone && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-obsidian px-2.5 py-1">
                  <Phone className="h-3 w-3 text-gold-400" /> {user.phone}
                </span>
              )}
            </div>
          </div>

          {dispatches.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-400">
              No casting alerts dispatched yet. Whenever a production posts a need matching your
              profession or skills, you will receive alerts here plus via email and mobile SMS.
            </p>
          ) : (
            <div className="space-y-3">
              {dispatches.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-obsidian/70 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/35 bg-gold-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-gold-300">
                        {d.channel === 'sms' ? (
                          <Phone className="h-3 w-3" />
                        ) : (
                          <Mail className="h-3 w-3" />
                        )}
                        {d.channel}
                      </span>
                      <span className="text-xs font-medium text-zinc-300">{d.recipient}</span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] uppercase text-emerald-300">
                        {d.status === 'sent' ? 'Delivered' : 'Dispatched (Demo / Ready)'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-white">
                      {d.project_name || d.subject}
                    </p>
                    <p className="text-xs text-zinc-400">{d.body}</p>
                  </div>

                  <Link
                    to="/opportunities"
                    className="gold-button shrink-0 rounded-xl px-4 py-2 text-center text-xs"
                  >
                    View &amp; Apply
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: STORY PDF ACCESS AUTHORIZATIONS */}
      {tab === 'pdf-access' && (
        <div className="cinema-card space-y-4 rounded-2xl p-6">
          <div className="border-b border-white/10 pb-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Lock className="h-5 w-5 text-gold-400" /> Story &amp; Script PDF Authorizations
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              All Story, Script, and Pitch Deck PDFs uploaded to your profile remain locked by default
              and are visible only to viewers you explicitly authorize here. You can revoke access anytime.
            </p>
          </div>

          {pdfRequests.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-400">
              No PDF authorization requests yet. When a producer or recruiter asks to read your
              Story/Script PDFs, you can approve or decline them here.
            </p>
          ) : (
            <div className="space-y-3">
              {pdfRequests.map((reqItem) => (
                <div
                  key={reqItem.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-obsidian/75 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{reqItem.requester_name}</span>
                      {reqItem.company_name && (
                        <span className="text-xs text-gold-400">&bull; {reqItem.company_name}</span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          reqItem.status === 'approved'
                            ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : reqItem.status === 'pending'
                              ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                              : 'border border-red-500/35 bg-red-500/10 text-red-300'
                        }`}
                      >
                        {reqItem.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      {reqItem.recruiter_type || reqItem.requester_role} &bull; {reqItem.requester_email}
                    </p>
                    {reqItem.message && (
                      <p className="mt-1 rounded-lg border border-white/10 bg-charcoal px-3 py-1.5 text-xs text-zinc-300">
                        &ldquo;{reqItem.message}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {reqItem.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void handlePdfAccessDecision(reqItem.requester_id, 'approved')}
                        className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-emerald-400"
                      >
                        Authorize PDF Access
                      </button>
                    )}
                    {reqItem.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void handlePdfAccessDecision(reqItem.requester_id, 'rejected')}
                        className="rounded-xl border border-red-500/40 px-3.5 py-2 text-xs text-red-300 hover:bg-red-500/15"
                      >
                        Decline
                      </button>
                    )}
                    {reqItem.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => void handlePdfAccessDecision(reqItem.requester_id, 'revoked')}
                        className="rounded-xl border border-red-500/40 px-3.5 py-2 text-xs text-red-300 hover:bg-red-500/15"
                      >
                        Revoke Access
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INTERVIEWS */}
      {tab === 'interviews' && (
        <div className="cinema-card rounded-2xl p-6">
          <h2 className="mb-4 text-lg font-bold text-white">Interview &amp; Audition Invitations</h2>
          {interviews.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-400">No interview invitations yet.</p>
          ) : (
            <div className="space-y-4">
              {interviews.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-2xl border border-white/10 bg-obsidian/75 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-white">{inv.project_name}</h3>
                      <p className="text-xs text-gold-400">
                        {inv.company_name || inv.recruiter_name} &bull; {inv.mode}
                      </p>
                    </div>
                    <span className="rounded-full border border-gold-500/35 bg-gold-500/10 px-3 py-1 text-xs font-semibold text-gold-300">
                      {inv.status}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-zinc-300">
                    <p>
                      <strong>Date &amp; Time:</strong> {inv.scheduled_at}
                    </p>
                    <p>
                      <strong>Venue / Meeting Link:</strong> {inv.location_or_link}
                    </p>
                    {inv.notes && (
                      <p>
                        <strong>Instructions:</strong> {inv.notes}
                      </p>
                    )}
                  </div>
                  {inv.status === 'Invited' && (
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => void handleInterviewResponse(inv.id, 'Confirmed')}
                        className="gold-button rounded-xl px-4 py-2 text-xs"
                      >
                        Confirm Attendance
                      </button>
                      <button
                        onClick={() => void handleInterviewResponse(inv.id, 'Reschedule Requested')}
                        className="rounded-xl border border-white/15 px-4 py-2 text-xs text-zinc-300 hover:bg-white/5"
                      >
                        Request Reschedule
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EDIT PORTFOLIO */}
      {tab === 'edit' && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {saveNotice && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
              {saveNotice}
            </div>
          )}
          {uploadingLabel && (
            <div className="rounded-xl border border-gold-500/40 bg-gold-500/10 p-3 text-xs text-gold-300">
              Uploading {uploadingLabel}...
            </div>
          )}

          <div className="cinema-card rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">Basic Details &amp; Craft</h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Profession</label>
                <select
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                >
                  {TALENT_PROFESSIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Specialization</label>
                <input
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Current Location</label>
                <input
                  value={currentLocation}
                  onChange={(e) => setCurrentLocation(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Preferred Working Locations (comma-separated)
                </label>
                <input
                  value={preferredLocations}
                  onChange={(e) => setPreferredLocations(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Languages Known (comma-separated)
                </label>
                <input
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Age *</label>
                <input
                  required
                  type="number"
                  min={5}
                  max={95}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Gender *</label>
                <select
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                >
                  <option value="">Select gender</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-Binary">Non-Binary</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Experience (Years &amp; Months)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    placeholder="Years"
                    className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                  />
                  <select
                    value={experienceMonths}
                    onChange={(e) => setExperienceMonths(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i} value={String(i)}>
                        {i} {i === 1 ? 'Month' : 'Months'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Skills (comma-separated)</label>
              <input
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Bio &amp; Artist Statement</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Expected Remuneration (₹)</label>
                <input
                  type="number"
                  value={expectedRemuneration}
                  onChange={(e) => setExpectedRemuneration(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Rate Unit</label>
                <select
                  value={remunerationUnit}
                  onChange={(e) => setRemunerationUnit(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                >
                  <option value="per day">per day</option>
                  <option value="per week">per week</option>
                  <option value="per project">per project</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Availability Status</label>
                <select
                  value={availabilityStatus}
                  onChange={(e) => setAvailabilityStatus(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
                >
                  {AVAILABILITY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* PRIVACY CONTROLS */}
          <div className="cinema-card rounded-2xl p-6">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white">
              <Lock className="h-5 w-5 text-gold-400" /> Contact Details Privacy Controls
            </h2>
            <select
              value={contactPrivacy}
              onChange={(e) => setContactPrivacy(e.target.value as typeof contactPrivacy)}
              className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white sm:max-w-md"
            >
              <option value="verified_recruiters_only">
                Verified Recruiters Only (Recommended)
              </option>
              <option value="shortlisted_only">
                Only Recruiters Who Shortlisted Me
              </option>
              <option value="hidden">
                Hidden (Contact only via CineConnect Direct Messages)
              </option>
              <option value="public">Public to All Visitors</option>
            </select>
          </div>

          {/* MEDIA UPLOADS */}
          <div className="cinema-card space-y-5 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white">
              Photos, Video Links, Auditions &amp; PDF Files
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Profile Photograph</label>
                <div className="flex gap-2">
                  <input
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="Photo URL or upload"
                    className="flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">
                    <Upload className="h-3.5 w-3.5" /> Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUpload(f, 'Profile Photo', setAvatarUrl);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Resume (PDF/DOC)</label>
                <div className="flex gap-2">
                  <input
                    value={resumeUrl}
                    onChange={(e) => setResumeUrl(e.target.value)}
                    placeholder="Resume URL or upload"
                    className="flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">
                    <FileText className="h-3.5 w-3.5" /> Upload
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUpload(f, 'Resume', setResumeUrl);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Introduction Video</label>
                <div className="flex gap-2">
                  <input
                    value={introVideoUrl}
                    onChange={(e) => setIntroVideoUrl(e.target.value)}
                    placeholder="Video URL or upload"
                    className="flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">
                    <Upload className="h-3.5 w-3.5" /> Upload
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUpload(f, 'Intro Video', setIntroVideoUrl);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">Showreel / Demo Video</label>
                <div className="flex gap-2">
                  <input
                    value={showreelUrl}
                    onChange={(e) => setShowreelUrl(e.target.value)}
                    placeholder="Showreel URL or upload"
                    className="flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">
                    <Upload className="h-3.5 w-3.5" /> Upload
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUpload(f, 'Showreel', setShowreelUrl);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Multiple Portfolio Photos */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300">
                  Portfolio Photographs ({portfolioPhotos.length})
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-white hover:bg-gold-500 hover:text-black">
                  <Plus className="h-3.5 w-3.5" /> Add Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void handleUpload(f, 'Portfolio Photo', (url) =>
                          setPortfolioPhotos((prev) => [...prev, url])
                        );
                      }
                    }}
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-3">
                {portfolioPhotos.map((p, i) => (
                  <div key={i} className="relative h-20 w-28 overflow-hidden rounded-xl border border-white/10">
                    <img src={p} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPortfolioPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute right-1 top-1 rounded-full bg-black/75 p-1 text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Audition Videos */}
            <div className="border-t border-white/10 pt-4">
              <span className="mb-2 block text-xs font-semibold text-zinc-300">
                Acting Audition / Technical Demo Clips
              </span>
              <div className="mb-3 flex flex-wrap gap-2">
                <input
                  value={newAudTitle}
                  onChange={(e) => setNewAudTitle(e.target.value)}
                  placeholder="Clip title (e.g. Dramatic Telugu Scene)"
                  className="flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                />
                <input
                  value={newAudUrl}
                  onChange={(e) => setNewAudUrl(e.target.value)}
                  placeholder="Video URL or upload"
                  className="flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs text-zinc-300">
                  <Upload className="h-3.5 w-3.5" /> Upload
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUpload(f, 'Audition Video', setNewAudUrl);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (newAudTitle && newAudUrl) {
                      setAuditionVideos((prev) => [
                        ...prev,
                        { title: newAudTitle, url: newAudUrl },
                      ]);
                      setNewAudTitle('');
                      setNewAudUrl('');
                    }
                  }}
                  className="rounded-xl bg-gold-500/20 px-4 py-2 text-xs font-semibold text-gold-300"
                >
                  Add Clip
                </button>
              </div>
              <div className="space-y-2">
                {auditionVideos.map((v, i) => (
                  <div key={i} className="flex items-center justify-between rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs">
                    <span className="text-white">{v.title}</span>
                    <button
                      type="button"
                      onClick={() => setAuditionVideos((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* External Video Links (YouTube, Vimeo, Reels, Drive) */}
            <div className="border-t border-white/10 pt-4">
              <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                <Link2 className="h-3.5 w-3.5 text-gold-400" /> Links of Videos (YouTube, Vimeo, Instagram Reels, Drive)
              </span>
              <p className="mb-2.5 text-[11px] text-zinc-500">
                Add one or more external video links showcasing your scenes, showreels, direction, or music work.
              </p>
              <div className="mb-3 flex flex-wrap gap-2">
                <input
                  value={newVideoLinkTitle}
                  onChange={(e) => setNewVideoLinkTitle(e.target.value)}
                  placeholder="Video title (e.g. Action Scene Showreel)"
                  className="min-w-[180px] flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                />
                <input
                  value={newVideoLinkUrl}
                  onChange={(e) => setNewVideoLinkUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or Vimeo / Reel link"
                  className="min-w-[220px] flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newVideoLinkUrl.trim()) {
                      setVideoLinks((prev) => [
                        ...prev,
                        {
                          title: newVideoLinkTitle.trim() || `Video Link ${prev.length + 1}`,
                          url: newVideoLinkUrl.trim(),
                        },
                      ]);
                      setNewVideoLinkTitle('');
                      setNewVideoLinkUrl('');
                    }
                  }}
                  className="rounded-xl bg-gold-500/20 px-4 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/30"
                >
                  Add Video Link
                </button>
              </div>
              <div className="space-y-2">
                {videoLinks.map((v, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-white">{v.title}</span>
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-2 inline-flex items-center gap-1 text-gold-400 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" /> {v.url}
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVideoLinks((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Multiple PDF Files Upload (Stories, Scripts, Screenplays & Portfolios) */}
            <div className="border-t border-white/10 pt-4">
              <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                <Lock className="h-3.5 w-3.5 text-gold-400" /> Upload Protected Story &amp; Script PDFs
              </span>
              <p className="mb-2.5 text-[11px] text-zinc-500">
                All Story, Script, and Pitch PDFs uploaded here are locked by default and visible only
                to viewers you authorize in the &ldquo;PDF Authorizations&rdquo; tab.
              </p>
              <div className="mb-3 flex flex-wrap gap-2">
                <input
                  value={newPdfTitle}
                  onChange={(e) => setNewPdfTitle(e.target.value)}
                  placeholder="Document title (e.g. Crime Thriller Story Draft)"
                  className="min-w-[180px] flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                />
                <input
                  value={newPdfUrl}
                  onChange={(e) => setNewPdfUrl(e.target.value)}
                  placeholder="PDF URL or upload PDF file ->"
                  className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/20">
                  <FileText className="h-3.5 w-3.5" /> Upload PDF
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const fallbackName = f.name.replace(/\.pdf$/i, '');
                        void handleUpload(f, 'PDF Document', (url) => {
                          setPortfolioPdfs((prev) => [
                            ...prev,
                            { title: newPdfTitle.trim() || fallbackName, url },
                          ]);
                          setNewPdfTitle('');
                          setNewPdfUrl('');
                        });
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (newPdfUrl.trim()) {
                      setPortfolioPdfs((prev) => [
                        ...prev,
                        {
                          title: newPdfTitle.trim() || `PDF Document ${prev.length + 1}`,
                          url: newPdfUrl.trim(),
                        },
                      ]);
                      setNewPdfTitle('');
                      setNewPdfUrl('');
                    }
                  }}
                  className="rounded-xl bg-gold-500/20 px-4 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/30"
                >
                  Add PDF
                </button>
              </div>
              <div className="space-y-2">
                {portfolioPdfs.map((doc, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs"
                  >
                    <a
                      href={doc.viewUrl || doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-gold-300 hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" /> {doc.title}
                    </a>
                    <button
                      type="button"
                      onClick={() => setPortfolioPdfs((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* PREVIOUS PROJECTS */}
          <div className="cinema-card space-y-4 rounded-2xl p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Film className="h-5 w-5 text-gold-400" /> Previous Movie &amp; Project Credits
            </h2>
            <div className="grid gap-2 sm:grid-cols-5">
              <input
                value={newProjTitle}
                onChange={(e) => setNewProjTitle(e.target.value)}
                placeholder="Movie / Project Title"
                className="rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white sm:col-span-2"
              />
              <input
                value={newProjRole}
                onChange={(e) => setNewProjRole(e.target.value)}
                placeholder="Your Role / Credit"
                className="rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
              />
              <input
                value={newProjYear}
                onChange={(e) => setNewProjYear(e.target.value)}
                placeholder="Year"
                className="rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (newProjTitle && newProjRole) {
                    setPreviousProjects((prev) => [
                      ...prev,
                      {
                        title: newProjTitle,
                        role: newProjRole,
                        year: newProjYear,
                        format: newProjFormat,
                      },
                    ]);
                    setNewProjTitle('');
                    setNewProjRole('');
                  }
                }}
                className="rounded-xl bg-gold-500/20 px-3 py-2 text-xs font-semibold text-gold-300"
              >
                + Add Credit
              </button>
            </div>
            <div className="space-y-2">
              {previousProjects.map((p, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-xs">
                  <span>
                    <strong className="text-white">{p.title}</strong> — {p.role} ({p.year}, {p.format})
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviousProjects((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-red-400"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="gold-button inline-flex items-center gap-2 rounded-xl px-8 py-3.5 text-sm"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving Profile...' : 'Save All Changes'}
          </button>
        </form>
      )}
    </div>
  );
};
