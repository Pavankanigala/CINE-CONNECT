import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  FileText,
  Film,
  Flag,
  Globe,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { ReportModal } from '../components/ReportModal';
import { VideoEmbedCard } from '../components/VideoEmbedCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatExperience } from '../lib/format';
import type { TalentProfile } from '../types';

export const TalentProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [talent, setTalent] = useState<TalentProfile | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);
  const [pdfRequestNote, setPdfRequestNote] = useState('');
  const [pdfRequestLoading, setPdfRequestLoading] = useState(false);
  const [pdfRequestNotice, setPdfRequestNotice] = useState('');

  const loadTalent = React.useCallback(async () => {
    if (!id) return;
    try {
      const res = await apiRequest<{ talent: TalentProfile; isSaved: boolean }>(`/talent/${id}`);
      setTalent(res.talent);
      setIsSaved(res.isSaved);
    } catch {
      setTalent(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    void loadTalent();
  }, [loadTalent]);

  const handleRequestPdfAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!talent) return;
    setPdfRequestLoading(true);
    setPdfRequestNotice('');
    try {
      const res = await apiRequest<{ status: string; message: string }>(
        `/talent/${talent.id}/pdf-access/request`,
        {
          method: 'POST',
          body: JSON.stringify({ message: pdfRequestNote }),
        }
      );
      setPdfRequestNotice(res.message);
      setPdfRequestNote('');
      await loadTalent();
    } catch (err) {
      setPdfRequestNotice(err instanceof Error ? err.message : 'Failed to send request');
    } finally {
      setPdfRequestLoading(false);
    }
  };

  const toggleSave = async () => {
    if (!talent) return;
    await apiRequest(`/talent/${talent.id}/save`, { method: isSaved ? 'DELETE' : 'POST' });
    setIsSaved(!isSaved);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-charcoal" />
      </div>
    );
  }

  if (!talent) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-white">Talent Profile Not Found</h2>
        <Link to="/discover" className="gold-button mt-6 inline-block rounded-xl px-6 py-3 text-sm">
          Back to Discovery
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/discover"
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Talent Discovery
      </Link>

      {/* HEADER BANNER */}
      <div className="cinema-card overflow-hidden rounded-3xl">
        <div className="grid gap-6 p-6 md:grid-cols-12 md:p-8">
          <div className="md:col-span-4">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-obsidian">
              <img
                src={talent.avatarUrl || '/images/talent-ananya.png'}
                alt={talent.fullName}
                className="h-full w-full object-cover object-top"
              />
              {talent.subscriptionTier === 'talent_pro' && (
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-gold-500 px-3 py-1 text-xs font-bold text-black">
                  <Sparkles className="h-3.5 w-3.5" /> Pro Spotlight
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between md:col-span-8">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-3xl font-bold text-white">{talent.fullName}</h1>
                    {talent.accountVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 bg-gold-500/15 px-3 py-1 text-xs font-semibold text-gold-300">
                        <BadgeCheck className="h-4 w-4" /> Verified Profile
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-lg font-semibold text-gold-400">
                    {talent.profession}
                    {talent.specialization ? ` — ${talent.specialization}` : ''}
                  </p>
                </div>

                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                  {talent.availabilityStatus}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-obsidian/70 p-3">
                  <span className="block text-zinc-500">Current Base</span>
                  <span className="mt-1 flex items-center gap-1 font-semibold text-white">
                    <MapPin className="h-3.5 w-3.5 text-gold-400" /> {talent.currentLocation}
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-obsidian/70 p-3">
                  <span className="block text-zinc-500">Experience</span>
                  <span className="mt-1 flex items-center gap-1 font-semibold text-white">
                    <Briefcase className="h-3.5 w-3.5 text-gold-400" />{' '}
                    {formatExperience(talent.yearsExperience, talent.experienceMonths)}
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-obsidian/70 p-3">
                  <span className="block text-zinc-500">Age / Gender</span>
                  <span className="mt-1 block font-semibold text-white">
                    {talent.age ? `${talent.age} yrs` : '—'} {talent.gender ? `• ${talent.gender}` : ''}
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-obsidian/70 p-3">
                  <span className="block text-zinc-500">Expected Rate</span>
                  <span className="mt-1 block font-semibold text-gold-300">
                    {talent.expectedRemuneration > 0
                      ? `₹${talent.expectedRemuneration.toLocaleString()} ${talent.remunerationUnit}`
                      : 'Negotiable'}
                  </span>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-zinc-300">
                {talent.bio || 'No biography added yet.'}
              </p>

              <div className="mt-5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-zinc-400">Languages:</span>
                  {talent.languages.map((l) => (
                    <span key={l} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-zinc-200">
                      {l}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-zinc-400">Preferred Shoot Locations:</span>
                  {talent.preferredLocations.map((loc) => (
                    <span key={loc} className="inline-flex items-center gap-1 rounded-lg border border-gold-500/25 bg-gold-500/5 px-2.5 py-1 text-gold-200">
                      <Globe className="h-3 w-3" /> {loc}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-zinc-400">Skills:</span>
                  {talent.skills.map((s) => (
                    <span key={s} className="rounded-lg border border-white/10 bg-obsidian px-2.5 py-1 text-zinc-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* ACTION BAR */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
              {user ? (
                <>
                  {user.id !== talent.id && (
                    <button
                      onClick={() => navigate(`/messages?with=${talent.id}`)}
                      className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
                    >
                      <MessageSquare className="h-4 w-4" /> Direct Message
                    </button>
                  )}
                  {user.role === 'recruiter' && (
                    <button
                      onClick={() => void toggleSave()}
                      className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        isSaved
                          ? 'border-gold-500 bg-gold-500/20 text-gold-300'
                          : 'border-white/15 bg-white/5 text-white hover:border-gold-400'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                      {isSaved ? 'Saved Talent' : 'Save Talent'}
                    </button>
                  )}
                  {user.id !== talent.id && (
                    <button
                      onClick={() => setShowReport(true)}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-xs text-zinc-400 hover:border-amber-500/40 hover:text-amber-300"
                    >
                      <Flag className="h-3.5 w-3.5" /> Report Profile
                    </button>
                  )}
                </>
              ) : (
                <Link to="/login" className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm">
                  Sign in to Message or Shortlist
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CONTACT PRIVACY & RESUME */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="cinema-card rounded-2xl p-6">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
            <Lock className="h-4 w-4 text-gold-400" /> Contact Details (Privacy Controlled)
          </h2>
          {talent.contactDetails.visible ? (
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2 text-zinc-200">
                <Mail className="h-4 w-4 text-gold-400" /> {talent.contactDetails.email}
              </p>
              <p className="flex items-center gap-2 text-zinc-200">
                <Phone className="h-4 w-4 text-gold-400" /> {talent.contactDetails.phone || 'Not provided'}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-gold-500/25 bg-gold-500/5 p-4 text-xs text-zinc-300">
              <p className="font-semibold text-gold-300">{talent.contactDetails.reason}</p>
              <p className="mt-1 text-zinc-400">
                Privacy Level: <span className="font-mono">{talent.contactPrivacy}</span>
              </p>
            </div>
          )}
        </div>

        <div className="cinema-card space-y-4 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <FileText className="h-4 w-4 text-gold-400" /> Resume &amp; Protected Story PDFs
            </h2>
            {(talent.pdfAccess?.count ?? 0) > 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  talent.pdfAccess?.allowed
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                <Lock className="h-3 w-3" />
                {talent.pdfAccess?.allowed ? 'Authorized' : 'Candidate Authorization Required'}
              </span>
            )}
          </div>

          {talent.resumeUrl && (
            <div>
              <a
                href={talent.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-xs font-semibold text-gold-300 hover:bg-gold-500/20"
              >
                <FileText className="h-4 w-4" /> Open / Download Resume PDF
              </a>
            </div>
          )}

          {talent.pdfAccess?.allowed && (talent.portfolioPdfs?.length ?? 0) > 0 ? (
            <div className="flex flex-wrap gap-2.5">
              {talent.portfolioPdfs.map((doc, idx) => (
                <a
                  key={idx}
                  href={doc.viewUrl || doc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                >
                  <FileText className="h-4 w-4 text-emerald-400" /> {doc.title || `Story PDF ${idx + 1}`}
                </a>
              ))}
            </div>
          ) : !talent.pdfAccess?.allowed && (talent.pdfAccess?.count ?? 0) > 0 ? (
            <div className="space-y-3 rounded-xl border border-amber-500/25 bg-obsidian/70 p-4">
              <div className="flex items-start gap-2.5 text-xs text-zinc-300">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-semibold text-white">
                    {talent.pdfAccess?.count} Story / Script PDF{talent.pdfAccess!.count > 1 ? 's' : ''} uploaded (Locked)
                  </p>
                  <p className="mt-0.5 text-zinc-400">{talent.pdfAccess?.reason}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {talent.pdfAccess?.titles.map((title, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300"
                      >
                        <Lock className="h-3 w-3 text-amber-400" /> {title}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {pdfRequestNotice && (
                <p className="rounded-lg border border-gold-500/30 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">
                  {pdfRequestNotice}
                </p>
              )}

              {!user ? (
                <Link
                  to="/login"
                  className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                >
                  Sign In to Request PDF Authorization
                </Link>
              ) : talent.pdfAccess?.status === 'pending' ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300">
                  Your authorization request is pending approval from {talent.fullName}.
                </div>
              ) : (
                <form onSubmit={handleRequestPdfAccess} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={pdfRequestNote}
                    onChange={(e) => setPdfRequestNote(e.target.value)}
                    placeholder="Optional note (e.g. Project title / NDA context)"
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={pdfRequestLoading}
                    className="gold-button shrink-0 rounded-xl px-4 py-2 text-xs disabled:opacity-60"
                  >
                    {pdfRequestLoading ? 'Sending...' : 'Request PDF Authorization'}
                  </button>
                </form>
              )}
            </div>
          ) : !talent.resumeUrl ? (
            <p className="text-xs text-zinc-400">
              {talent.previousProjects.length} verified film/project credits listed below.
            </p>
          ) : null}
        </div>
      </div>

      {/* VIDEOS: INTRO, SHOWREEL, AUDITION TAPES & VIDEO LINKS */}
      {(talent.introVideoUrl ||
        talent.showreelUrl ||
        talent.auditionVideos.length > 0 ||
        (talent.videoLinks?.length ?? 0) > 0) && (
        <section className="mt-8">
          <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-bold text-white">
            <PlayCircle className="h-6 w-6 text-gold-400" /> Showreels, Video Links &amp; Audition Tapes
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {talent.introVideoUrl && (
              <VideoEmbedCard url={talent.introVideoUrl} label="Introduction Video" />
            )}
            {talent.showreelUrl && (
              <VideoEmbedCard url={talent.showreelUrl} label="Showreel / Demo Reel" />
            )}
            {talent.auditionVideos.map((v, idx) => (
              <VideoEmbedCard
                key={`aud-${idx}`}
                url={v.url}
                label="Audition Tape"
                title={v.title}
              />
            ))}
            {talent.videoLinks?.map((v, idx) => (
              <VideoEmbedCard
                key={`lnk-${idx}`}
                url={v.url}
                label="Video Link"
                title={v.title}
              />
            ))}
          </div>
        </section>
      )}

      {/* PORTFOLIO PHOTOGRAPHS */}
      {talent.portfolioPhotos.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 font-display text-2xl font-bold text-white">Portfolio Photographs</h2>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {talent.portfolioPhotos.map((photo, idx) => (
              <div key={idx} className="overflow-hidden rounded-2xl border border-white/10 bg-charcoal">
                <img src={photo} alt={`${talent.fullName} portfolio ${idx + 1}`} className="aspect-[4/3] w-full object-cover" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PREVIOUS MOVIE / PROJECT CREDITS */}
      <section className="mt-8">
        <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-bold text-white">
          <Film className="h-6 w-6 text-gold-400" /> Previous Movie &amp; Project Experience
        </h2>
        {talent.previousProjects.length === 0 ? (
          <p className="text-sm text-zinc-400">No credits listed yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {talent.previousProjects.map((proj, idx) => (
              <div key={idx} className="cinema-card rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white">{proj.title}</h3>
                  <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-2.5 py-0.5 text-xs text-gold-300">
                    {proj.year}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gold-400">{proj.role}</p>
                <p className="mt-1 text-xs text-zinc-400">{proj.format}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {showReport && (
        <ReportModal
          targetType="user"
          targetId={talent.id}
          targetName={talent.fullName}
          onClose={() => setShowReport(false)}
        />
      )}
    </div>
  );
};
