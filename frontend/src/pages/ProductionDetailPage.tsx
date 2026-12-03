import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  ExternalLink,
  Film,
  Mail,
  MapPin,
  MessageSquare,
  Send,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { ProductionProfile } from '../types';

interface StudioOpportunity {
  id: string;
  project_name: string;
  category: string;
  required_talent: string;
  description: string;
  location: string;
  remuneration: string;
  project_duration: string;
  application_deadline: string;
  preferred_gender?: string;
  min_experience?: number;
  openings_count?: number;
  age_range?: string;
  required_skills?: string;
}

export const ProductionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [production, setProduction] = useState<ProductionProfile | null>(null);
  const [opportunities, setOpportunities] = useState<StudioOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickMessage, setQuickMessage] = useState('');
  const [sentNotice, setSentNotice] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    void apiRequest<{ production: ProductionProfile; opportunities: StudioOpportunity[] }>(
      `/productions/${id}`
    )
      .then((res) => {
        setProduction(res.production);
        setOpportunities(res.opportunities);
      })
      .catch(() => setProduction(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSendDirectInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!production || !quickMessage.trim()) return;
    await apiRequest('/messages', {
      method: 'POST',
      body: JSON.stringify({ receiverId: production.id, body: quickMessage.trim() }),
    });
    setQuickMessage('');
    setSentNotice(`Message sent to ${production.companyName}!`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-80 animate-pulse rounded-3xl bg-charcoal" />
      </div>
    );
  }

  if (!production) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-white">Production Studio Not Found</h2>
        <Link to="/productions" className="gold-button mt-6 inline-block rounded-xl px-6 py-3 text-sm">
          Back to Productions
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/productions"
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Productions Directory
      </Link>

      <div className="cinema-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <img
              src={production.avatarUrl || '/images/talent-arjun.png'}
              alt={production.companyName}
              className="h-20 w-20 rounded-2xl border border-gold-500/40 object-cover"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {production.companyName}
                </h1>
                {production.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 bg-gold-500/15 px-3 py-1 text-xs font-semibold text-gold-300">
                    <BadgeCheck className="h-4 w-4" /> Verified Production
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-gold-400">
                {production.fullName} &bull; {production.recruiterType}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-300">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-gold-400" /> {production.location}
                </span>
                {production.contactEmail && (
                  <a
                    href={`mailto:${production.contactEmail}`}
                    className="flex items-center gap-1 hover:text-gold-300"
                  >
                    <Mail className="h-3.5 w-3.5 text-gold-400" /> {production.contactEmail}
                  </a>
                )}
                {production.website && (
                  <a
                    href={production.website}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-gold-300 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Website
                  </a>
                )}
              </div>
            </div>
          </div>

          {user && user.id !== production.id ? (
            <button
              onClick={() => navigate(`/messages?with=${production.id}`)}
              className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
            >
              <MessageSquare className="h-4 w-4" /> Open Chat
            </button>
          ) : !user ? (
            <Link to="/login" className="gold-button rounded-xl px-5 py-2.5 text-sm">
              Sign in to Contact
            </Link>
          ) : null}
        </div>

        <p className="mt-6 text-sm leading-relaxed text-zinc-300">
          {production.bio || 'Registered film and entertainment production entity on CineConnect.'}
        </p>

        {production.notableCredits.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-zinc-400">Notable Credits:</span>
            {production.notableCredits.map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-200"
              >
                <Film className="h-3 w-3 text-gold-400" /> {c}
              </span>
            ))}
          </div>
        )}

        {production.introVideoUrl && (
          <div className="mt-6">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gold-400">
              Studio Showreel
            </p>
            <video
              controls
              src={production.introVideoUrl}
              className="aspect-video w-full max-w-xl rounded-2xl bg-black"
            />
          </div>
        )}
      </div>

      {/* DIRECT INQUIRY BOX FOR ARTISTS */}
      {user && user.id !== production.id && (
        <form onSubmit={handleSendDirectInquiry} className="cinema-card mt-6 space-y-3 rounded-2xl p-6">
          <h2 className="text-base font-bold text-white">
            Send a Direct Message to {production.companyName}
          </h2>
          {sentNotice && (
            <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
              {sentNotice}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              required
              value={quickMessage}
              onChange={(e) => setQuickMessage(e.target.value)}
              placeholder="Introduce yourself, craft, city, and share your portfolio..."
              className="flex-1 rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              className="gold-button inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-sm"
            >
              <Send className="h-4 w-4" /> Send Message
            </button>
          </div>
        </form>
      )}

      {/* ACTIVE CASTING CALLS FROM THIS PRODUCTION */}
      <section className="mt-8">
        <h2 className="mb-4 font-display text-2xl font-bold text-white">
          Active Casting Calls ({opportunities.length})
        </h2>
        {opportunities.length === 0 ? (
          <div className="cinema-card rounded-2xl p-8 text-center text-sm text-zinc-400">
            No open casting calls listed right now — you can still send a direct message above to
            introduce yourself!
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {opportunities.map((opp) => (
              <div key={opp.id} className="cinema-card flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-gold-300">
                    {opp.category}
                  </span>
                  <h3 className="mt-2.5 text-lg font-bold text-white">{opp.project_name}</h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-gold-400">
                    <Briefcase className="h-3.5 w-3.5" /> {opp.required_talent}
                    {(opp.openings_count ?? 1) > 1 ? ` (${opp.openings_count} needed)` : ''}
                  </p>
                  {(opp.preferred_gender || opp.age_range || (opp.min_experience ?? 0) > 0) && (
                    <p className="mt-1 text-[11px] text-zinc-400">
                      {[
                        opp.preferred_gender,
                        opp.age_range ? `Age ${opp.age_range}` : '',
                        (opp.min_experience ?? 0) > 0 ? `Min ${opp.min_experience} yrs exp` : '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  )}
                  <p className="mt-2 line-clamp-2 text-xs text-zinc-300">{opp.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <span className="text-zinc-300">{opp.remuneration}</span>
                  <Link
                    to="/opportunities"
                    className="rounded-lg bg-gold-500/15 px-3 py-1.5 font-semibold text-gold-300 hover:bg-gold-500 hover:text-black"
                  >
                    Apply on Board
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
