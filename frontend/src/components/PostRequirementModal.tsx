import React, { useState } from 'react';
import { Plus, Trash2, Users, X } from 'lucide-react';
import { OPPORTUNITY_CATEGORIES, TALENT_PROFESSIONS } from '../constants/taxonomy';
import { apiRequest } from '../lib/api';

interface ArtistRoleDraft {
  requiredTalent: string;
  openingsCount: string;
  preferredGender: string;
  ageRange: string;
  minExperience: string;
  remuneration: string;
  requiredSkills: string;
  eligibilityRequirements: string;
}

interface PostRequirementModalProps {
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const createEmptyRole = (): ArtistRoleDraft => ({
  requiredTalent: 'Actor',
  openingsCount: '1',
  preferredGender: '',
  ageRange: '',
  minExperience: '0',
  remuneration: '₹15,000 / day',
  requiredSkills: '',
  eligibilityRequirements: '',
});

export const PostRequirementModal: React.FC<PostRequirementModalProps> = ({
  onClose,
  onSuccess,
}) => {
  const [projectName, setProjectName] = useState('');
  const [category, setCategory] = useState<string>('Movie Casting');
  const [location, setLocation] = useState('Hyderabad');
  const [projectDuration, setProjectDuration] = useState('30 Days');
  const [applicationDeadline, setApplicationDeadline] = useState('2027-01-31');
  const [preferredLanguages, setPreferredLanguages] = useState('Telugu, Hindi');
  const [description, setDescription] = useState('');
  const [roles, setRoles] = useState<ArtistRoleDraft[]>([createEmptyRole()]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateRole = (idx: number, field: keyof ArtistRoleDraft, value: string) => {
    setRoles((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ message: string }>('/opportunities', {
        method: 'POST',
        body: JSON.stringify({
          projectName,
          category,
          location,
          projectDuration,
          applicationDeadline,
          preferredLanguages,
          description,
          roles: roles.map((r) => ({
            requiredTalent: r.requiredTalent,
            openingsCount: Number(r.openingsCount || 1),
            preferredGender: r.preferredGender,
            ageRange: r.ageRange,
            minExperience: Number(r.minExperience || 0),
            remuneration: r.remuneration,
            requiredSkills: r.requiredSkills,
            eligibilityRequirements: r.eligibilityRequirements,
          })),
        }),
      });
      onSuccess(res.message);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post project requirements');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="my-2 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-charcoal p-5 shadow-2xl sm:my-6 sm:rounded-3xl sm:p-8">
        <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Post Project Artist Requirements
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Specify your project details and add one or more artist/crew roles needed.
            </p>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Project Name *</label>
              <input
                required
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Nizam Chronicles"
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Project Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              >
                {OPPORTUNITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Shoot Location *</label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Project Duration *</label>
              <input
                required
                value={projectDuration}
                onChange={(e) => setProjectDuration(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Application Deadline *</label>
              <input
                required
                type="date"
                value={applicationDeadline}
                onChange={(e) => setApplicationDeadline(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">
                Preferred Languages (comma-separated)
              </label>
              <input
                value={preferredLanguages}
                onChange={(e) => setPreferredLanguages(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-300">Project Overview &amp; Brief *</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the story, shoot schedule, and production requirements..."
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>

          {/* ARTIST ROLE REQUIREMENTS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-400">
                <Users className="h-4 w-4" /> Artist / Crew Requirements ({roles.length})
              </span>
              <button
                type="button"
                onClick={() => setRoles((prev) => [...prev, createEmptyRole()])}
                className="inline-flex items-center gap-1 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3 py-1.5 text-xs font-semibold text-gold-300 hover:bg-gold-500/25"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Role for This Project
              </button>
            </div>

            {roles.map((roleItem, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-2xl border border-white/10 bg-obsidian/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Requirement #{idx + 1}</span>
                  {roles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRoles((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Artist / Crew Role *
                    </label>
                    <select
                      value={roleItem.requiredTalent}
                      onChange={(e) => updateRole(idx, 'requiredTalent', e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                    >
                      {TALENT_PROFESSIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      No. of Artists Needed *
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      max={200}
                      value={roleItem.openingsCount}
                      onChange={(e) => updateRole(idx, 'openingsCount', e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Payment / Remuneration *
                    </label>
                    <input
                      required
                      value={roleItem.remuneration}
                      onChange={(e) => updateRole(idx, 'remuneration', e.target.value)}
                      placeholder="e.g. ₹15,000 / day"
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Preferred Gender
                    </label>
                    <select
                      value={roleItem.preferredGender}
                      onChange={(e) => updateRole(idx, 'preferredGender', e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                    >
                      <option value="">Any Gender</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Non-Binary">Non-Binary</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">Age Range</label>
                    <input
                      value={roleItem.ageRange}
                      onChange={(e) => updateRole(idx, 'ageRange', e.target.value)}
                      placeholder="e.g. 22-32"
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Min Experience (Yrs)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={roleItem.minExperience}
                      onChange={(e) => updateRole(idx, 'minExperience', e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Required Skills / Equipment / Dialect
                    </label>
                    <input
                      value={roleItem.requiredSkills}
                      onChange={(e) => updateRole(idx, 'requiredSkills', e.target.value)}
                      placeholder="e.g. Telangana dialect, ARRI Alexa, Classical Dance"
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Role Eligibility / Audition Notes
                    </label>
                    <input
                      value={roleItem.eligibilityRequirements}
                      onChange={(e) => updateRole(idx, 'eligibilityRequirements', e.target.value)}
                      placeholder="e.g. Submit 1-min monologue self-tape"
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="rounded-xl border border-gold-500/25 bg-gold-500/5 px-3.5 py-2.5 text-xs text-gold-300">
            Matching registered artists (by profession, specialization, or skills) will
            automatically receive casting notifications on their registered mobile number, email ID,
            and CineConnect inbox.
          </p>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-white/10 py-3 text-sm text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="gold-button flex-1 rounded-xl py-3 text-sm disabled:opacity-60"
            >
              {submitting
                ? 'Publishing...'
                : `Publish ${roles.length} Artist Requirement${roles.length > 1 ? 's' : ''}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
