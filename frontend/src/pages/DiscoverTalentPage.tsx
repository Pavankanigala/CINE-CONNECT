import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, Sparkles } from 'lucide-react';
import { TalentCard } from '../components/TalentCard';
import { AVAILABILITY_STATUSES, TALENT_PROFESSIONS } from '../constants/taxonomy';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { TalentProfile } from '../types';

export const DiscoverTalentPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [profession, setProfession] = useState(searchParams.get('profession') || 'All');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [language, setLanguage] = useState(searchParams.get('language') || '');
  const [gender, setGender] = useState(searchParams.get('gender') || 'All');
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [minExp, setMinExp] = useState('');
  const [availability, setAvailability] = useState('All');
  const [maxBudget, setMaxBudget] = useState('');
  const [skill, setSkill] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [talent, setTalent] = useState<TalentProfile[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const fetchTalent = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (profession !== 'All') params.set('profession', profession);
      if (location.trim()) params.set('location', location.trim());
      if (language.trim()) params.set('language', language.trim());
      if (gender !== 'All') params.set('gender', gender);
      if (minAge) params.set('minAge', minAge);
      if (maxAge) params.set('maxAge', maxAge);
      if (minExp) params.set('minExp', minExp);
      if (availability !== 'All') params.set('availability', availability);
      if (maxBudget) params.set('maxBudget', maxBudget);
      if (skill.trim()) params.set('skill', skill.trim());
      if (verifiedOnly) params.set('verifiedOnly', 'true');

      const res = await apiRequest<{ talent: TalentProfile[] }>(`/talent?${params.toString()}`);
      setTalent(res.talent);
    } finally {
      setLoading(false);
    }
  }, [
    q,
    profession,
    location,
    language,
    gender,
    minAge,
    maxAge,
    minExp,
    availability,
    maxBudget,
    skill,
    verifiedOnly,
  ]);

  useEffect(() => {
    void fetchTalent();
  }, [fetchTalent]);

  useEffect(() => {
    if (user?.role === 'recruiter') {
      void apiRequest<{ talent: TalentProfile[] }>('/talent/saved/list')
        .then((res) => setSavedIds(new Set(res.talent.map((t) => t.id))))
        .catch(() => {});
    }
  }, [user]);

  const handleToggleSave = async (talentId: string) => {
    const isSaved = savedIds.has(talentId);
    await apiRequest(`/talent/${talentId}/save`, {
      method: isSaved ? 'DELETE' : 'POST',
    });
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (isSaved) next.delete(talentId);
      else next.add(talentId);
      return next;
    });
  };

  const applyDirectorExample = () => {
    setQ('');
    setProfession('Supporting Artist');
    setLanguage('Telugu');
    setGender('Female');
    setLocation('Hyderabad');
    setMinAge('');
    setMaxAge('');
    setMinExp('');
    setAvailability('All');
    setMaxBudget('');
    setSkill('');
    setVerifiedOnly(false);
  };

  const resetFilters = () => {
    setQ('');
    setProfession('All');
    setLocation('');
    setLanguage('');
    setGender('All');
    setMinAge('');
    setMaxAge('');
    setMinExp('');
    setAvailability('All');
    setMaxBudget('');
    setSkill('');
    setVerifiedOnly(false);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
            Recruiter Search Engine
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Discover Film &amp; Entertainment Talent
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Filter verified actors, supporting artists, directors, technicians, and crew in real time.
          </p>
        </div>

        <button
          onClick={applyDirectorExample}
          className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20"
        >
          <Sparkles className="h-4 w-4" />
          Example: Telugu Female Supporting Artist in Hyderabad
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* FILTERS SIDEBAR */}
        <aside className="cinema-card h-fit space-y-4 rounded-2xl p-5 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="flex items-center gap-2 text-sm font-bold text-white">
              <Filter className="h-4 w-4 text-gold-400" /> Filters
            </span>
            <button
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs text-zinc-400 hover:text-gold-400"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Keyword / Name</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, skill, role..."
                className="w-full rounded-xl border border-white/10 bg-obsidian py-2 pl-9 pr-3 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Profession</label>
            <select
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
            >
              <option value="All">All Professions</option>
              {TALENT_PROFESSIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Location / Hub</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Hyderabad, Mumbai, Chennai..."
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Language Known</label>
            <input
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="Telugu, Hindi, Tamil..."
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-2.5 py-2 text-sm text-white"
              >
                <option value="All">Any</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-Binary">Non-Binary</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Min Exp (Yrs)</label>
              <input
                type="number"
                min={0}
                value={minExp}
                onChange={(e) => setMinExp(e.target.value)}
                placeholder="0+"
                className="w-full rounded-xl border border-white/10 bg-obsidian px-2.5 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Min Age</label>
              <input
                type="number"
                value={minAge}
                onChange={(e) => setMinAge(e.target.value)}
                placeholder="18"
                className="w-full rounded-xl border border-white/10 bg-obsidian px-2.5 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Max Age</label>
              <input
                type="number"
                value={maxAge}
                onChange={(e) => setMaxAge(e.target.value)}
                placeholder="60"
                className="w-full rounded-xl border border-white/10 bg-obsidian px-2.5 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Availability</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
            >
              <option value="All">Any Status</option>
              {AVAILABILITY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Max Expected Budget (₹)
            </label>
            <input
              type="number"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              placeholder="e.g. 25000"
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Specific Skill</label>
            <input
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              placeholder="e.g. ARRI Alexa, Dubbing"
              className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 accent-gold-500"
            />
            Verified Profiles Only
          </label>
        </aside>

        {/* RESULTS GRID */}
        <main className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs text-zinc-400">
            <span>
              Showing <strong className="text-white">{talent.length}</strong> matching film
              professionals
            </span>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl bg-charcoal" />
              ))}
            </div>
          ) : talent.length === 0 ? (
            <div className="cinema-card rounded-2xl p-12 text-center">
              <p className="text-lg font-semibold text-white">No matching talent found</p>
              <p className="mt-2 text-sm text-zinc-400">
                Try broadening your city, budget, or language filters.
              </p>
              <button onClick={resetFilters} className="gold-button mt-5 rounded-xl px-5 py-2.5 text-xs">
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {talent.map((t) => (
                <TalentCard
                  key={t.id}
                  talent={t}
                  showSave={user?.role === 'recruiter'}
                  saved={savedIds.has(t.id)}
                  onToggleSave={(id) => void handleToggleSave(id)}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
