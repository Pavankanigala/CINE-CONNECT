export const TALENT_PROFESSIONS = [
  'Actor',
  'Actress',
  'Supporting Artist',
  'Junior Artist',
  'Director',
  'Assistant Director',
  'Script Writer',
  'Story Writer',
  'Cinematographer',
  'Video Editor',
  'Music Director',
  'Singer',
  'Dancer',
  'Choreographer',
  'Makeup Artist',
  'Costume Designer',
  'Art Director',
  'Stunt Coordinator',
  'Technician',
  'Sound Engineer',
  'Production Manager',
  'Other Film Professional',
] as const;

export const RECRUITER_TYPES = [
  'Film Producer',
  'Director',
  'Casting Director',
  'Production House',
  'Advertising Agency',
  'OTT Production Team',
  'Short Film Creator',
  'Independent Filmmaker',
] as const;

export const OPPORTUNITY_CATEGORIES = [
  'Movie Casting',
  'Short Film Requirements',
  'Web Series Casting',
  'Story & Script Writing',
  'Advertisement Projects',
  'Music Videos',
  'Technical Crew Requirements',
  'Assistant Director Requirements',
  'Editing Projects',
  'Photography Assignments',
] as const;

export const AVAILABILITY_STATUSES = [
  'Available',
  'Busy',
  'On Shoot',
  'Available Next Month',
] as const;

export const CONTACT_PRIVACY_OPTIONS = [
  'public',
  'verified_recruiters_only',
  'shortlisted_only',
  'hidden',
] as const;

export const SUBSCRIPTION_PLANS = [
  {
    id: 'free',
    name: 'Basic Talent / Starter',
    role: 'all',
    priceInr: 0,
    period: '1 year',
    autoRenews: true,
    cancelAnytime: true,
    features: [
      'Free talent profile & portfolio showcase for 1 year',
      'Apply to approved casting calls & jobs',
      'Direct messaging with shortlisted recruiters',
      'Auto-renews yearly • Cancel anytime with zero penalty',
    ],
  },
  {
    id: 'talent_pro',
    name: 'Talent Spotlight Pro',
    role: 'talent',
    priceInr: 499,
    period: 'month',
    autoRenews: true,
    cancelAnytime: true,
    features: [
      'Priority placement in Recruiter Discovery',
      'Unlimited 4K showreel & audition uploads',
      'Priority profile verification review',
      'Auto-renews monthly • Cancel anytime',
    ],
  },
  {
    id: 'recruiter_pro',
    name: 'Casting & Production Pro',
    role: 'recruiter',
    priceInr: 1999,
    period: 'month',
    autoRenews: true,
    cancelAnytime: true,
    features: [
      'Unlimited verified casting call postings',
      'Instant access to shortlisted contact details',
      'Auto-renews monthly • Cancel anytime',
      'Verified Production House trust badge',
    ],
  },
] as const;
