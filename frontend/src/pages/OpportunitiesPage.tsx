import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Briefcase,
  Calendar,
  Clock,
  Flag,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Send,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ReportModal } from '../components/ReportModal';
import { PostRequirementModal } from '../components/PostRequirementModal';
import { OPPORTUNITY_CATEGORIES, TALENT_PROFESSIONS } from '../constants/taxonomy';
import { useAuth } from '../context/AuthContext';
import { apiRequest, uploadFile } from '../lib/api';
import type { Opportunity } from '../types';

export const OpportunitiesPage: React.FC = () => {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('');
  const [requiredTalent, setRequiredTalent] = useState('All');

  const [applyTarget, setApplyTarget] = useState<Opportunity | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [auditionVideoUrl, setAuditionVideoUrl] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [applyMessage, setApplyMessage] = useState('');
  const [applyError, setApplyError] = useState('');

  const [reportTarget, setReportTarget] = useState<Opportunity | null>(null);
  const [showPostModal, setShowPostModal] = useState(false);
  const [postBanner, setPostBanner] = useState('');

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (category !== 'All') params.set('category', category);
      if (location.trim()) params.set('location', location.trim());
      if (requiredTalent !== 'All') params.set('requiredTalent', requiredTalent);

      const res = await apiRequest<{ opportunities: Opportunity[] }>(
        `/opportunities?${params.toString()}`
      );
      setOpportunities(res.opportunities);
    } finally {
      setLoading(false);
    }
  }, [q, category, location, requiredTalent]);

  useEffect(() => {
    void fetchOpportunities();
  }, [fetchOpportunities]);

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    try {
      const uploaded = await uploadFile(file);
      setAuditionVideoUrl(uploaded.url);
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    setApplyError('');
    try {
      const res = await apiRequest<{ message: string }>(
        `/opportunities/${applyTarget.id}/apply`,
        {
          method: 'POST',
          body: JSON.stringify({ coverNote, auditionVideoUrl }),
        }
      );
      setApplyMessage(res.message);
      void fetchOpportunities();
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Could not submit application');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
            Moderated Production Board
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Casting Calls &amp; Film Crew Opportunities
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Apply directly to verified feature films, OTT web series, commercials, and crew calls.
          </p>
        </div>

        {(user?.role === 'recruiter' || user?.role === 'admin') && (
          <button
            onClick={() => setShowPostModal(true)}
            className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
          >
            <Plus className="h-4 w-4" /> Post Artist Requirement
          </button>
        )}
      </div>

      {postBanner && (
        <div className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {postBanner}
        </div>
      )}

      {/* FILTER BAR */}
      <div className="cinema-card mb-8 grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search project, role, studio..."
            className="w-full rounded-xl border border-white/10 bg-obsidian py-2.5 pl-9 pr-3 text-sm text-white"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
        >
          <option value="All">All Opportunity Categories</option>
          {OPPORTUNITY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={requiredTalent}
          onChange={(e) => setRequiredTalent(e.target.value)}
          className="rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
        >
          <option value="All">All Required Roles</option>
          {TALENT_PROFESSIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Filter by city (e.g. Hyderabad)"
          className="rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
        />
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-charcoal" />
          ))}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="cinema-card rounded-2xl p-12 text-center">
          <p className="text-lg font-semibold text-white">No matching casting calls found</p>
          <p className="mt-1 text-sm text-zinc-400">Adjust your filters or check back soon.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {opportunities.map((opp) => (
            <div key={opp.id} className="cinema-card flex flex-col justify-between rounded-2xl p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs font-semibold text-gold-300">
                    {opp.category}
                  </span>
                  <div className="flex items-center gap-2">
                    {opp.recruiter.verified && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified Production
                      </span>
                    )}
                    {user && (
                      <button
                        onClick={() => setReportTarget(opp)}
                        className="text-zinc-500 hover:text-amber-400"
                        title="Report suspicious casting call"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="mt-3 text-xl font-bold text-white">{opp.projectName}</h2>
                <p className="mt-1 text-xs text-zinc-400">
                  <Link
                    to={`/productions/${opp.recruiter.id}`}
                    className="font-semibold text-zinc-200 hover:text-gold-400 hover:underline"
                  >
                    {opp.recruiter.companyName || opp.recruiter.fullName}
                  </Link>{' '}
                  ({opp.recruiter.recruiterType})
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1 text-xs font-semibold text-gold-300">
                    <Briefcase className="h-3.5 w-3.5" /> Required: {opp.requiredTalent}
                  </span>
                  {opp.openingsCount > 1 && (
                    <span className="rounded-lg border border-white/10 bg-obsidian px-2.5 py-1 text-[11px] text-zinc-200">
                      {opp.openingsCount} Artists Needed
                    </span>
                  )}
                  {opp.preferredGender && (
                    <span className="rounded-lg border border-white/10 bg-obsidian px-2.5 py-1 text-[11px] text-zinc-200">
                      {opp.preferredGender}
                    </span>
                  )}
                  {opp.ageRange && (
                    <span className="rounded-lg border border-white/10 bg-obsidian px-2.5 py-1 text-[11px] text-zinc-200">
                      Age {opp.ageRange}
                    </span>
                  )}
                  {opp.minExperience > 0 && (
                    <span className="rounded-lg border border-white/10 bg-obsidian px-2.5 py-1 text-[11px] text-zinc-200">
                      Min {opp.minExperience} yrs exp
                    </span>
                  )}
                </div>

                {opp.requiredSkills && (
                  <p className="mt-2 text-xs text-gold-300/90">
                    <strong>Skills Needed:</strong> {opp.requiredSkills}
                  </p>
                )}

                <p className="mt-3 text-sm leading-relaxed text-zinc-300">{opp.description}</p>

                {opp.eligibilityRequirements && (
                  <p className="mt-3 rounded-xl border border-white/5 bg-obsidian/70 p-3 text-xs text-zinc-300">
                    <strong className="text-zinc-200">Eligibility:</strong>{' '}
                    {opp.eligibilityRequirements}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-gold-400" /> {opp.location}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-gold-400" /> {opp.projectDuration}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-gold-400" /> Deadline: {opp.applicationDeadline}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-gold-400" /> {opp.applicantCount} applicants
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                <div>
                  <span className="block text-[11px] text-zinc-500">Remuneration</span>
                  <span className="text-sm font-bold text-white">{opp.remuneration}</span>
                </div>

                {user?.role === 'talent' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/messages?with=${opp.recruiter.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-zinc-200 hover:border-gold-400"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-gold-400" /> Contact Production
                    </Link>
                    <button
                      onClick={() => {
                        setApplyTarget(opp);
                        setApplyMessage('');
                        setApplyError('');
                        setCoverNote('');
                        setAuditionVideoUrl('');
                      }}
                      className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" /> Apply Now
                    </button>
                  </div>
                ) : !user ? (
                  <Link
                    to="/register?role=talent"
                    className="rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500 hover:text-black"
                  >
                    Register Free to Apply
                  </Link>
                ) : (
                  <span className="text-xs text-zinc-500">Recruiter / Admin View</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* APPLY MODAL */}
      {applyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-charcoal p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Apply: {applyTarget.projectName}</h3>
                <p className="text-xs text-gold-400">Role: {applyTarget.requiredTalent}</p>
              </div>
              <button onClick={() => setApplyTarget(null)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {applyMessage ? (
              <div className="space-y-4">
                <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                  {applyMessage}
                </p>
                <button
                  onClick={() => setApplyTarget(null)}
                  className="gold-button w-full rounded-xl py-2.5 text-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleApply} className="space-y-4">
                {applyError && (
                  <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    {applyError}
                  </p>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Cover Note &amp; Suitability *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Share your relevant credits, language fluency, and availability..."
                    className="w-full rounded-xl border border-white/10 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Audition Tape / Showreel URL or Upload Video
                  </label>
                  <input
                    value={auditionVideoUrl}
                    onChange={(e) => setAuditionVideoUrl(e.target.value)}
                    placeholder="Paste video URL or upload below"
                    className="mb-2 w-full rounded-xl border border-white/10 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-zinc-200 hover:border-gold-400">
                    <Upload className="h-3.5 w-3.5 text-gold-400" />
                    {uploadingVideo ? 'Uploading video...' : 'Upload Audition Video'}
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => void handleVideoUpload(e)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setApplyTarget(null)}
                    className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="gold-button flex-1 rounded-xl py-2.5 text-sm">
                    Submit Application
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {reportTarget && (
        <ReportModal
          targetType="opportunity"
          targetId={reportTarget.id}
          targetName={reportTarget.projectName}
          onClose={() => setReportTarget(null)}
        />
      )}

      {showPostModal && (
        <PostRequirementModal
          onClose={() => setShowPostModal(false)}
          onSuccess={(msg) => {
            setPostBanner(msg);
            void fetchOpportunities();
          }}
        />
      )}
    </div>
  );
};
