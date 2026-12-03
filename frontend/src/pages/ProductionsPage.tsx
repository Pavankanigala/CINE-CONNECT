import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Briefcase,
  Building2,
  ExternalLink,
  Film,
  Mail,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react';
import { PostRequirementModal } from '../components/PostRequirementModal';
import { RECRUITER_TYPES } from '../constants/taxonomy';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { ProductionProfile } from '../types';

export const ProductionsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [productions, setProductions] = useState<ProductionProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [recruiterType, setRecruiterType] = useState('All');
  const [location, setLocation] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  // Quick Contact Production Modal
  const [contactTarget, setContactTarget] = useState<ProductionProfile | null>(null);
  const [messageBody, setMessageBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [sendError, setSendError] = useState('');
  const [showPostModal, setShowPostModal] = useState(false);
  const [postBanner, setPostBanner] = useState('');

  const fetchProductions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (recruiterType !== 'All') params.set('recruiterType', recruiterType);
      if (location.trim()) params.set('location', location.trim());
      if (verifiedOnly) params.set('verifiedOnly', 'true');

      const res = await apiRequest<{ productions: ProductionProfile[] }>(
        `/productions?${params.toString()}`
      );
      setProductions(res.productions);
    } finally {
      setLoading(false);
    }
  }, [q, recruiterType, location, verifiedOnly]);

  useEffect(() => {
    void fetchProductions();
  }, [fetchProductions]);

  const openContactModal = (prod: ProductionProfile) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setContactTarget(prod);
    setMessageBody(
      `Hi ${prod.fullName}, I am ${user.full_name} on CineConnect. I would love to share my portfolio and connect regarding upcoming opportunities at ${prod.companyName}.`
    );
    setSentOk(false);
    setSendError('');
  };

  const handleSendPitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactTarget || !messageBody.trim()) return;
    setSending(true);
    setSendError('');
    try {
      await apiRequest('/messages', {
        method: 'POST',
        body: JSON.stringify({
          receiverId: contactTarget.id,
          body: messageBody.trim(),
        }),
      });
      setSentOk(true);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
            Productions &amp; Casting Studios
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Connect with Registered Productions
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Browse registered production houses, directors, OTT teams, and casting agencies, and
            reach out directly with your profile.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {(user?.role === 'recruiter' || user?.role === 'admin') && (
            <button
              onClick={() => setShowPostModal(true)}
              className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" /> Post Artist Requirement
            </button>
          )}
          <Link
            to="/opportunities"
            className="rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-xs font-semibold text-gold-300 hover:bg-gold-500/20"
          >
            View Active Casting Calls
          </Link>
        </div>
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
            placeholder="Search studio, producer, credit..."
            className="w-full rounded-xl border border-white/10 bg-obsidian py-2.5 pl-9 pr-3 text-sm text-white"
          />
        </div>

        <select
          value={recruiterType}
          onChange={(e) => setRecruiterType(e.target.value)}
          className="rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
        >
          <option value="All">All Organization Types</option>
          {RECRUITER_TYPES.map((rt) => (
            <option key={rt} value={rt}>
              {rt}
            </option>
          ))}
        </select>

        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Filter by city (e.g. Hyderabad)"
          className="rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
        />

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-xs text-zinc-300">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="h-4 w-4 accent-gold-500"
          />
          Verified Productions Only
        </label>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-charcoal" />
          ))}
        </div>
      ) : productions.length === 0 ? (
        <div className="cinema-card rounded-2xl p-12 text-center">
          <p className="text-lg font-semibold text-white">No matching productions found</p>
          <p className="mt-1 text-sm text-zinc-400">Try clearing your city or type filter.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {productions.map((prod) => (
            <div key={prod.id} className="cinema-card flex flex-col justify-between rounded-2xl p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={prod.avatarUrl || '/images/talent-arjun.png'}
                      alt={prod.companyName}
                      className="h-12 w-12 rounded-xl border border-white/10 object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-base font-bold text-white">{prod.companyName}</h2>
                        {prod.verified && <BadgeCheck className="h-4 w-4 text-gold-400" />}
                      </div>
                      <p className="text-xs text-zinc-400">
                        {prod.fullName} &bull; {prod.recruiterType}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-300">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-gold-400" /> {prod.location}
                  </span>
                  <span className="flex items-center gap-1 text-gold-300">
                    <Briefcase className="h-3.5 w-3.5" /> {prod.activeOpportunitiesCount} active
                    casting{prod.activeOpportunitiesCount === 1 ? '' : 's'}
                  </span>
                </div>

                <p className="mt-3 line-clamp-3 text-sm text-zinc-300">
                  {prod.bio || 'Registered film & entertainment production team on CineConnect.'}
                </p>

                {prod.notableCredits.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {prod.notableCredits.slice(0, 3).map((credit) => (
                      <span
                        key={credit}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300"
                      >
                        <Film className="h-3 w-3 text-gold-400" /> {credit}
                      </span>
                    ))}
                  </div>
                )}

                {prod.contactEmail && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-400">
                    <Mail className="h-3.5 w-3.5 text-gold-400" /> {prod.contactEmail}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                {user?.id !== prod.id && (
                  <button
                    onClick={() => openContactModal(prod)}
                    className="gold-button inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Contact Production
                  </button>
                )}
                <Link
                  to={`/productions/${prod.id}`}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-white hover:border-gold-400"
                >
                  <Building2 className="h-3.5 w-3.5 text-gold-400" /> Studio Profile
                </Link>
                {prod.website && (
                  <a
                    href={prod.website}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-white/10 p-2.5 text-zinc-400 hover:border-gold-400 hover:text-gold-300"
                    title="Visit Website"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QUICK CONTACT PRODUCTION MODAL */}
      {contactTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-charcoal p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Contact {contactTarget.companyName}
                </h3>
                <p className="text-xs text-gold-400">
                  {contactTarget.fullName} ({contactTarget.recruiterType})
                </p>
              </div>
              <button
                onClick={() => setContactTarget(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {sentOk ? (
              <div className="space-y-4">
                <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                  Your message has been sent to <strong>{contactTarget.companyName}</strong>!
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setContactTarget(null)}
                    className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs text-zinc-300"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => navigate(`/messages?with=${contactTarget.id}`)}
                    className="gold-button flex-1 rounded-xl py-2.5 text-xs"
                  >
                    Open Direct Messages
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendPitch} className="space-y-4">
                {sendError && (
                  <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    {sendError}
                  </p>
                )}

                {contactTarget.contactEmail && (
                  <div className="rounded-xl border border-white/10 bg-obsidian/70 px-3.5 py-2.5 text-xs text-zinc-300">
                    <span className="text-zinc-500">Business Email: </span>
                    <a
                      href={`mailto:${contactTarget.contactEmail}`}
                      className="font-medium text-gold-300 hover:underline"
                    >
                      {contactTarget.contactEmail}
                    </a>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Direct Message / Introduction to Production *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    placeholder="Introduce your craft, languages, city, and availability..."
                    className="w-full rounded-xl border border-white/10 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setContactTarget(null)}
                    className="flex-1 rounded-xl border border-white/10 py-2.5 text-xs text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sending}
                    className="gold-button inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sending ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {showPostModal && (
        <PostRequirementModal
          onClose={() => setShowPostModal(false)}
          onSuccess={(msg) => {
            setPostBanner(msg);
            void fetchProductions();
          }}
        />
      )}
    </div>
  );
};
