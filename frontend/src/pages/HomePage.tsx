import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Briefcase,
  Camera,
  Clapperboard,
  Film,
  MapPin,
  Mic2,
  Palette,
  PenTool,
  Play,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { TalentCard } from '../components/TalentCard';
import { apiRequest } from '../lib/api';
import type { Opportunity, TalentProfile } from '../types';

const POPULAR_CATEGORIES = [
  { label: 'Actors & Actresses', profession: 'Actor', icon: Clapperboard, count: '1,240+ profiles' },
  { label: 'Supporting Artists', profession: 'Supporting Artist', icon: Users, count: '980+ profiles' },
  { label: 'Directors & ADs', profession: 'Director', icon: Film, count: '430+ profiles' },
  { label: 'Story Writers', profession: 'Story Writer', icon: PenTool, count: '340+ profiles' },
  { label: 'Cinematographers', profession: 'Cinematographer', icon: Camera, count: '310+ profiles' },
  { label: 'Video Editors', profession: 'Video Editor', icon: Scissors, count: '520+ profiles' },
  { label: 'Music & Sound', profession: 'Music Director', icon: Mic2, count: '390+ profiles' },
  { label: 'Makeup & Costume', profession: 'Makeup Artist', icon: Palette, count: '280+ profiles' },
  { label: 'Choreographers', profession: 'Choreographer', icon: Sparkles, count: '215+ profiles' },
];

const TESTIMONIALS = [
  {
    quote:
      'We needed a Telugu-speaking female supporting artist in Hyderabad on a 48-hour schedule. CineConnect’s filters gave us 6 verified reels in ten minutes.',
    author: 'Srinivasulu Reddy',
    role: 'Executive Producer, Deccan Horizon Pictures',
  },
  {
    quote:
      'As an independent actress, my contact number stays protected until I am shortlisted. I got my first OTT screen test within two weeks of uploading my showreel.',
    author: 'Ananya Sharma',
    role: 'Supporting Artist & Theatre Performer, Hyderabad',
  },
  {
    quote:
      'From 1st ADs to Dolby Atmos mixers, having technical crew credits and project rates in one place saves days of WhatsApp follow-ups.',
    author: 'Meera Deshmukh',
    role: 'Casting Director, Bombay Frames',
  },
];

export const HomePage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [locationTerm, setLocationTerm] = useState('');
  const [featuredTalent, setFeaturedTalent] = useState<TalentProfile[]>([]);
  const [latestJobs, setLatestJobs] = useState<Opportunity[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    void apiRequest<{ talent: TalentProfile[] }>('/talent?featured=true')
      .then((res) => setFeaturedTalent(res.talent.slice(0, 4)))
      .catch(() => {});

    void apiRequest<{ opportunities: Opportunity[] }>('/opportunities')
      .then((res) => setLatestJobs(res.opportunities.slice(0, 4)))
      .catch(() => {});
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    if (locationTerm.trim()) params.set('location', locationTerm.trim());
    navigate(`/discover?${params.toString()}`);
  };

  return (
    <div className="min-h-screen">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url('/images/hero-cinema.png')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian/80 via-obsidian/75 to-obsidian" />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-gold-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold-300">
              <Sparkles className="h-3.5 w-3.5" />
              Verified Entertainment Industry Talent Marketplace
            </div>

            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your Talent. Your Opportunity.{' '}
              <span className="gold-gradient-text">Your Cinema.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
              Where actors, directors, writers, cinematographers, musicians, and film crew build
              verified portfolios and get discovered by producers, OTT teams, and casting directors.
            </p>

            {/* HERO SEARCH BAR */}
            <form
              onSubmit={handleHeroSearch}
              className="mx-auto mt-10 flex max-w-3xl flex-col gap-2.5 rounded-2xl border border-white/15 bg-charcoal/90 p-2.5 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 rounded-xl bg-obsidian/70 px-3.5 py-2.5">
                <Search className="h-4 w-4 shrink-0 text-gold-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Find Actors, Technicians and Film Professionals"
                  className="w-full bg-transparent text-sm text-white placeholder-zinc-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-obsidian/70 px-3.5 py-2.5 sm:w-48">
                <MapPin className="h-4 w-4 shrink-0 text-gold-400" />
                <input
                  type="text"
                  value={locationTerm}
                  onChange={(e) => setLocationTerm(e.target.value)}
                  placeholder="City (e.g. Hyderabad)"
                  className="w-full bg-transparent text-sm text-white placeholder-zinc-400 focus:outline-none"
                />
              </div>

              <button type="submit" className="gold-button rounded-xl px-6 py-3 text-sm">
                Search Talent
              </button>
            </form>

            {/* PRIMARY CTAS */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/register?role=talent"
                className="gold-button inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm shadow-gold"
              >
                Register as Talent <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?role=recruiter"
                className="inline-flex items-center gap-2 rounded-xl border border-gold-500/40 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white transition hover:border-gold-400 hover:bg-gold-500/10"
              >
                Hire Talent <Briefcase className="h-4 w-4 text-gold-400" />
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold-400" /> Free Basic Talent Registration
              </span>
              <span className="flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-gold-400" /> Verified Production Houses
              </span>
              <span className="flex items-center gap-1.5">
                <Award className="h-4 w-4 text-gold-400" /> Contact Privacy Controls
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
              Crafts &amp; Departments
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Popular Categories
            </h2>
          </div>
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-400 hover:text-gold-300"
          >
            Browse all 22 departments <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {POPULAR_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.label}
                to={`/discover?profession=${encodeURIComponent(cat.profession)}`}
                className="cinema-card group rounded-2xl p-5"
              >
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-gold-500/25 bg-gold-500/10 text-gold-400 transition group-hover:bg-gold-500 group-hover:text-black">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-white group-hover:text-gold-300">{cat.label}</h3>
                <p className="mt-1 text-xs text-zinc-400">{cat.count}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FEATURED TALENT */}
      <section className="border-y border-white/10 bg-charcoal/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
                Spotlight Portfolios
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Featured Talent
              </h2>
            </div>
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-400 hover:text-gold-300"
            >
              Open Talent Search Engine <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredTalent.map((talent) => (
              <TalentCard key={talent.id} talent={talent} />
            ))}
          </div>
        </div>
      </section>

      {/* LATEST CASTING CALLS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
              Verified Productions
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Latest Casting Calls
            </h2>
          </div>
          <Link
            to="/opportunities"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-400 hover:text-gold-300"
          >
            View all casting calls <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {latestJobs.map((job) => (
            <div key={job.id} className="cinema-card flex flex-col justify-between rounded-2xl p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs font-semibold text-gold-300">
                    {job.category}
                  </span>
                  {job.recruiter.verified && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified Production
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-xl font-bold text-white">{job.projectName}</h3>
                <p className="mt-1 text-xs font-medium text-zinc-400">
                  {job.recruiter.companyName || job.recruiter.fullName} &bull; Needed:{' '}
                  <span className="text-gold-300">{job.requiredTalent}</span>
                </p>
                <p className="mt-3 line-clamp-2 text-sm text-zinc-300">{job.description}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
                <div className="flex flex-wrap gap-3 text-zinc-300">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-gold-400" /> {job.location}
                  </span>
                  <span className="font-semibold text-white">{job.remuneration}</span>
                </div>
                <Link
                  to={`/opportunities?highlight=${job.id}`}
                  className="rounded-lg bg-gold-500/15 px-3.5 py-2 font-semibold text-gold-300 transition hover:bg-gold-500 hover:text-black"
                >
                  Apply Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-white/10 bg-charcoal/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
              Built for Real Film Workflows
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              How CineConnect Works
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Create Verified Cinema Profile',
                desc: 'Register free via email & mobile OTP. Showcase your headshots, showreel, audition tapes, credits, and set privacy controls for your phone/email.',
                icon: Play,
              },
              {
                step: '02',
                title: 'Smart Discovery & Casting Calls',
                desc: 'Directors filter instantly by craft, city, language, age, experience, and budget. Talent apply directly to verified feature, OTT, and ad projects.',
                icon: Search,
              },
              {
                step: '03',
                title: 'Shortlist, Audition & Hire Safely',
                desc: 'Track applications live, schedule screen tests or video auditions, chat directly, and confirm hires without middleman scams.',
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="cinema-card rounded-2xl p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-display text-3xl font-bold text-gold-500/40">
                      {item.step}
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500/15 text-gold-400">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
            Industry Voices
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Trusted Across Film Hubs
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.author} className="cinema-card flex flex-col justify-between rounded-2xl p-6">
              <p className="text-sm leading-relaxed text-zinc-300">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="text-sm font-bold text-white">{t.author}</p>
                <p className="text-xs text-gold-400">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
