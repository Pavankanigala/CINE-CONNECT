import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Bookmark, Briefcase, MapPin, Sparkles, Star } from 'lucide-react';
import { formatExperience } from '../lib/format';
import type { TalentProfile } from '../types';

interface TalentCardProps {
  talent: TalentProfile;
  saved?: boolean;
  onToggleSave?: (id: string) => void;
  showSave?: boolean;
}

export const TalentCard: React.FC<TalentCardProps> = ({
  talent,
  saved = false,
  onToggleSave,
  showSave = false,
}) => {
  const statusColor =
    talent.availabilityStatus === 'Available'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : talent.availabilityStatus === 'On Shoot'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30';

  return (
    <div className="cinema-card group flex flex-col overflow-hidden rounded-2xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-900">
        <img
          src={talent.avatarUrl || '/images/talent-ananya.png'}
          alt={talent.fullName}
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {talent.accountVerified && (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-gold-300 backdrop-blur">
              <BadgeCheck className="h-3.5 w-3.5 text-gold-400" /> Verified
            </span>
          )}
          {talent.subscriptionTier === 'talent_pro' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
              <Sparkles className="h-3 w-3" /> Pro
            </span>
          )}
        </div>

        {showSave && onToggleSave && (
          <button
            onClick={(e) => {
              e.preventDefault();
              onToggleSave(talent.id);
            }}
            className={`absolute right-3 top-3 rounded-full border p-2 backdrop-blur transition ${
              saved
                ? 'border-gold-400 bg-gold-500 text-black'
                : 'border-white/20 bg-black/60 text-white hover:border-gold-400'
            }`}
            title={saved ? 'Remove from Saved Talent' : 'Save Talent'}
          >
            <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}

        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-white group-hover:text-gold-300 transition-colors">
              {talent.fullName}
            </h3>
            <p className="text-xs font-semibold text-gold-400">{talent.profession}</p>
          </div>
          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusColor}`}>
            {talent.availabilityStatus}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-3">
          {talent.specialization && (
            <p className="line-clamp-1 text-xs text-zinc-400">{talent.specialization}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-300">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-gold-400" />
              {talent.currentLocation || 'India'}
            </span>
            <span className="flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5 text-gold-400" />
              {formatExperience(talent.yearsExperience, talent.experienceMonths)} exp
            </span>
            {talent.featured && (
              <span className="flex items-center gap-1 text-gold-300">
                <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" /> Featured
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {talent.languages.slice(0, 3).map((lang) => (
              <span
                key={lang}
                className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300"
              >
                {lang}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
          <div className="text-xs">
            <span className="text-zinc-500">Rate: </span>
            <span className="font-semibold text-white">
              {talent.expectedRemuneration > 0
                ? `₹${talent.expectedRemuneration.toLocaleString()} ${talent.remunerationUnit}`
                : 'Negotiable'}
            </span>
          </div>
          <Link
            to={`/talent/${talent.id}`}
            className="rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-1.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500 hover:text-black"
          >
            View Portfolio
          </Link>
        </div>
      </div>
    </div>
  );
};
