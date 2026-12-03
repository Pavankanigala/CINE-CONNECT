import { db, initDatabase } from './database.js';
import { hashPassword } from '../utils/auth.js';

export function seedIfEmpty(): void {
  initDatabase();
  const count = (db.prepare(`SELECT COUNT(*) AS c FROM users`).get() as { c: number }).c;
  if (count > 0) return;

  const demoPasswordHash = hashPassword('Cinema@123');

  // 1. Admin Account
  db.prepare(
    `INSERT INTO users (id, email, phone, password_hash, role, full_name, avatar_url, email_verified, phone_verified, account_verified, status, subscription_tier)
     VALUES (?, ?, ?, ?, 'admin', ?, ?, 1, 1, 1, 'active', 'studio_enterprise')`
  ).run(
    'usr_admin_1',
    'admin@cineconnect.in',
    '+919000000001',
    demoPasswordHash,
    'Vikramaditya Rao (Admin)',
    '/images/talent-karthik.png'
  );

  // 2. Recruiters
  const recruiters = [
    {
      id: 'usr_rec_1',
      email: 'casting@hyderabadstudios.in',
      phone: '+919848011223',
      fullName: 'Srinivasulu Reddy',
      avatarUrl: '/images/talent-arjun.png',
      verified: 1,
      tier: 'recruiter_pro',
      recruiterType: 'Production House',
      companyName: 'Deccan Horizon Pictures',
      location: 'Hyderabad',
      website: 'https://deccanhorizon.example.com',
      bio: 'Leading Telugu & Pan-India feature film and OTT production house based in Jubilee Hills, Hyderabad.',
      credits: ['Nizam Chronicles (Feature Film)', 'Godavari Shadows (OTT Series)', 'Monsoon Echoes'],
    },
    {
      id: 'usr_rec_2',
      email: 'meera.casting@bombayframes.in',
      phone: '+919820044556',
      fullName: 'Meera Deshmukh',
      avatarUrl: '/images/talent-meera.png',
      verified: 1,
      tier: 'recruiter_pro',
      recruiterType: 'Casting Director',
      companyName: 'Bombay Frames Casting',
      location: 'Mumbai',
      website: 'https://bombayframes.example.com',
      bio: 'Boutique casting studio curating actors, supporting artists, and crew for Hindi & regional cinema.',
      credits: ['Midnight Express 99', 'Urban Raag (Web Series)', 'Saffron Skies'],
    },
    {
      id: 'usr_rec_3',
      email: 'aravind.indie@madrascollective.in',
      phone: '+919840077889',
      fullName: 'Aravind Subramanian',
      avatarUrl: '/images/talent-rohan.png',
      verified: 0,
      tier: 'free',
      recruiterType: 'Independent Filmmaker',
      companyName: 'Madras Indie Collective',
      location: 'Chennai',
      website: '',
      bio: 'Festival-focused independent director producing bilingual Tamil and Telugu short films and documentaries.',
      credits: ['Marina Dawn (Short Film)'],
    },
  ];

  for (const r of recruiters) {
    db.prepare(
      `INSERT INTO users (id, email, phone, password_hash, role, full_name, avatar_url, email_verified, phone_verified, account_verified, status, subscription_tier)
       VALUES (?, ?, ?, ?, 'recruiter', ?, ?, 1, 1, ?, 'active', ?)`
    ).run(r.id, r.email, r.phone, demoPasswordHash, r.fullName, r.avatarUrl, r.verified, r.tier);

    db.prepare(
      `INSERT INTO recruiter_profiles (user_id, recruiter_type, company_name, location, website, bio, notable_credits, verification_requested)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(
      r.id,
      r.recruiterType,
      r.companyName,
      r.location,
      r.website,
      r.bio,
      JSON.stringify(r.credits)
    );
  }

  // 3. Talent Profiles (diverse roles, including Telugu-speaking female Supporting Artist in Hyderabad!)
  const talents = [
    {
      id: 'usr_tal_1',
      email: 'ananya.sharma@cineconnect.in',
      phone: '+919849123456',
      fullName: 'Ananya Sharma',
      avatarUrl: '/images/talent-ananya.png',
      verified: 1,
      tier: 'talent_pro',
      profession: 'Supporting Artist',
      specialization: 'Dramatic & Character Roles, Dialogue Delivery',
      age: 27,
      gender: 'Female',
      currentLocation: 'Hyderabad',
      preferredLocations: ['Hyderabad', 'Vijayawada', 'Chennai', 'Mumbai'],
      languages: ['Telugu', 'Hindi', 'English'],
      skills: ['Method Acting', 'Telugu Dialects (Telangana & Coastal)', 'Classical Dance', 'Dubbing', 'Improvisation'],
      yearsExperience: 4,
      bio: 'Trained theatre and screen performer fluent in Telugu, Hindi, and English. Experienced in feature film character arcs, OTT web series, and commercial shoots across Hyderabad and Mumbai.',
      previousProjects: [
        { title: 'Deccan Diaries', role: 'Lead Sister (Supporting)', year: '2025', format: 'Feature Film' },
        { title: 'Charminar Nights', role: 'Journalist Priya', year: '2024', format: 'OTT Series' },
        { title: 'Heritage Silk Campaign', role: 'Featured Talent', year: '2024', format: 'TVC' },
      ],
      portfolioPhotos: ['/images/talent-ananya.png', '/images/hero-cinema.png'],
      introVideoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      showreelUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      auditionVideos: [
        { title: 'Emotional Monologue — Telugu', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', category: 'Drama' },
      ],
      resumeUrl: '',
      expectedRemuneration: 12000,
      remunerationUnit: 'per day',
      availabilityStatus: 'Available',
      contactPrivacy: 'verified_recruiters_only',
      profileViews: 428,
      featured: 1,
    },
    {
      id: 'usr_tal_2',
      email: 'lakshmi.devi@cineconnect.in',
      phone: '+919849223344',
      fullName: 'Lakshmi Prasanna',
      avatarUrl: '/images/talent-ananya.png',
      verified: 1,
      tier: 'free',
      profession: 'Supporting Artist',
      specialization: 'Family Drama, Village & Urban Supporting Roles',
      age: 32,
      gender: 'Female',
      currentLocation: 'Hyderabad',
      preferredLocations: ['Hyderabad', 'Visakhapatnam', 'Tirupati'],
      languages: ['Telugu', 'Tamil', 'Kannada'],
      skills: ['Naturalistic Acting', 'Telugu Lip-Sync', 'Kuchipudi Basics', 'Stage Theatre'],
      yearsExperience: 6,
      bio: 'Versatile Telugu-speaking supporting artist based in Film Nagar, Hyderabad with 14+ feature film appearances and strong theatre foundation.',
      previousProjects: [
        { title: 'Palletoori Katha', role: 'Supporting Character', year: '2025', format: 'Feature Film' },
        { title: 'Banjara Hills', role: 'Corporate Executive', year: '2023', format: 'Web Series' },
      ],
      portfolioPhotos: ['/images/talent-ananya.png'],
      introVideoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
      showreelUrl: '',
      auditionVideos: [],
      resumeUrl: '',
      expectedRemuneration: 8000,
      remunerationUnit: 'per day',
      availabilityStatus: 'Available',
      contactPrivacy: 'shortlisted_only',
      profileViews: 312,
      featured: 0,
    },
    {
      id: 'usr_tal_3',
      email: 'arjun.kapoor@cineconnect.in',
      phone: '+919821112233',
      fullName: 'Arjun Malhotra',
      avatarUrl: '/images/talent-arjun.png',
      verified: 1,
      tier: 'talent_pro',
      profession: 'Actor',
      specialization: 'Lead Action, Thriller & Intense Drama',
      age: 31,
      gender: 'Male',
      currentLocation: 'Mumbai',
      preferredLocations: ['Mumbai', 'Hyderabad', 'Delhi', 'Pune'],
      languages: ['Hindi', 'English', 'Punjabi', 'Telugu'],
      skills: ['Action Choreography', 'Horse Riding', 'Kalaripayattu', 'Voice Modulation', 'Hindi & Urdu Diction'],
      yearsExperience: 7,
      bio: 'FTII-trained lead actor known for gritty OTT thrillers and high-energy action dramas. Comfortable with multi-lingual sync sound shoots.',
      previousProjects: [
        { title: 'Shadow Protocol', role: 'Inspector Kabir (Lead)', year: '2025', format: 'OTT Series' },
        { title: 'Dusk Over Marine Drive', role: 'Vikram', year: '2024', format: 'Feature Film' },
      ],
      portfolioPhotos: ['/images/talent-arjun.png', '/images/hero-cinema.png'],
      introVideoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
      showreelUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
      auditionVideos: [
        { title: 'Action Thriller Scene', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4', category: 'Thriller' },
      ],
      resumeUrl: '',
      expectedRemuneration: 45000,
      remunerationUnit: 'per day',
      availabilityStatus: 'Available',
      contactPrivacy: 'verified_recruiters_only',
      profileViews: 890,
      featured: 1,
    },
    {
      id: 'usr_tal_4',
      email: 'karthik.dop@cineconnect.in',
      phone: '+919900112233',
      fullName: 'Karthik Varma',
      avatarUrl: '/images/talent-karthik.png',
      verified: 1,
      tier: 'talent_pro',
      profession: 'Cinematographer',
      specialization: 'Anamorphic Narrative Cinematography & Color Pipeline',
      age: 35,
      gender: 'Male',
      currentLocation: 'Hyderabad',
      preferredLocations: ['Hyderabad', 'Chennai', 'Mumbai', 'Bengaluru'],
      languages: ['Telugu', 'Tamil', 'English', 'Hindi'],
      skills: ['ARRI Alexa 35', 'RED V-Raptor', 'Anamorphic Lighting', 'Steadicam Supervision', 'DaVinci Color Science'],
      yearsExperience: 10,
      bio: 'Director of Photography with 8 theatrical feature credits and 25+ national commercials. Specializes in moody high-contrast storytelling and natural night exteriors.',
      previousProjects: [
        { title: 'Nizam Chronicles', role: 'Director of Photography', year: '2025', format: 'Feature Film' },
        { title: 'Monsoon Echoes', role: 'Cinematographer', year: '2023', format: 'Feature Film' },
      ],
      portfolioPhotos: ['/images/talent-karthik.png', '/images/hero-cinema.png'],
      introVideoUrl: '',
      showreelUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackSeeTheWorld.mp4',
      auditionVideos: [],
      resumeUrl: '',
      expectedRemuneration: 65000,
      remunerationUnit: 'per day',
      availabilityStatus: 'Available',
      contactPrivacy: 'public',
      profileViews: 615,
      featured: 1,
    },
    {
      id: 'usr_tal_5',
      email: 'zoya.khan@cineconnect.in',
      phone: '+919820998877',
      fullName: 'Zoya Merchant',
      avatarUrl: '/images/talent-zoya.png',
      verified: 1,
      tier: 'free',
      profession: 'Choreographer',
      specialization: 'Contemporary, Fusion & Musical Cinema Sequences',
      age: 28,
      gender: 'Female',
      currentLocation: 'Mumbai',
      preferredLocations: ['Mumbai', 'Hyderabad', 'Goa', 'Dubai'],
      languages: ['Hindi', 'English', 'Marathi'],
      skills: ['Contemporary Dance', 'Semi-Classical', 'Ensemble Staging', 'Camera-Blocked Movement', 'Rehearsal Direction'],
      yearsExperience: 6,
      bio: 'Film and music-video choreographer blending contemporary athleticism with Indian classical grace for large ensemble song sequences.',
      previousProjects: [
        { title: 'Rhythm of Gold', role: 'Lead Choreographer', year: '2025', format: 'Music Video' },
        { title: 'Saffron Skies', role: 'Associate Choreographer', year: '2024', format: 'Feature Film' },
      ],
      portfolioPhotos: ['/images/talent-zoya.png'],
      introVideoUrl: '',
      showreelUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
      auditionVideos: [],
      resumeUrl: '',
      expectedRemuneration: 35000,
      remunerationUnit: 'per project',
      availabilityStatus: 'Available',
      contactPrivacy: 'verified_recruiters_only',
      profileViews: 384,
      featured: 1,
    },
    {
      id: 'usr_tal_6',
      email: 'rohan.sound@cineconnect.in',
      phone: '+919811445566',
      fullName: 'Rohan Deshpande',
      avatarUrl: '/images/talent-rohan.png',
      verified: 1,
      tier: 'talent_pro',
      profession: 'Music Director',
      specialization: 'Original Film Score, Sound Design & Dolby Atmos Mixing',
      age: 34,
      gender: 'Male',
      currentLocation: 'Bengaluru',
      preferredLocations: ['Bengaluru', 'Mumbai', 'Chennai', 'Hyderabad'],
      languages: ['Hindi', 'Kannada', 'English', 'Marathi'],
      skills: ['Background Score', 'Orchestral Arrangement', 'Dolby Atmos', 'Pro Tools HD', 'Synth Design'],
      yearsExperience: 9,
      bio: 'Award-winning film composer and sound engineer crafting evocative orchestral-electronic scores for thrillers, indie dramas, and OTT originals.',
      previousProjects: [
        { title: 'Silent Horizon', role: 'Music Director & Sound Designer', year: '2025', format: 'Feature Film' },
        { title: 'Echoes of Coorg', role: 'Composer', year: '2024', format: 'Documentary' },
      ],
      portfolioPhotos: ['/images/talent-rohan.png'],
      introVideoUrl: '',
      showreelUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      auditionVideos: [],
      resumeUrl: '',
      expectedRemuneration: 150000,
      remunerationUnit: 'per project',
      availabilityStatus: 'Available',
      contactPrivacy: 'verified_recruiters_only',
      profileViews: 510,
      featured: 1,
    },
    {
      id: 'usr_tal_7',
      email: 'divya.edit@cineconnect.in',
      phone: '+919845667788',
      fullName: 'Divya Krishnan',
      avatarUrl: '/images/talent-meera.png',
      verified: 1,
      tier: 'free',
      profession: 'Video Editor',
      specialization: 'Offline Narrative Editing, Trailers & DaVinci Conform',
      age: 29,
      gender: 'Female',
      currentLocation: 'Chennai',
      preferredLocations: ['Chennai', 'Hyderabad', 'Kochi', 'Remote'],
      languages: ['Tamil', 'Malayalam', 'Telugu', 'English'],
      skills: ['Avid Media Composer', 'Premiere Pro', 'DaVinci Resolve', 'Trailer Pacing', 'Multi-Cam Sync'],
      yearsExperience: 5,
      bio: 'Narrative film editor and trailer specialist with credits across Tamil, Telugu, and Malayalam cinema. Fast turnaround for remote dailies.',
      previousProjects: [
        { title: 'Marina Dawn', role: 'Lead Editor', year: '2025', format: 'Short Film' },
        { title: 'Coastal Noir', role: 'Associate Editor', year: '2024', format: 'Feature Film' },
      ],
      portfolioPhotos: ['/images/talent-meera.png'],
      introVideoUrl: '',
      showreelUrl: '',
      auditionVideos: [],
      resumeUrl: '',
      expectedRemuneration: 20000,
      remunerationUnit: 'per week',
      availabilityStatus: 'Available',
      contactPrivacy: 'verified_recruiters_only',
      profileViews: 267,
      featured: 0,
    },
    {
      id: 'usr_tal_8',
      email: 'siddharth.ad@cineconnect.in',
      phone: '+919700554433',
      fullName: 'Siddharth Nair',
      avatarUrl: '/images/talent-arjun.png',
      verified: 0,
      tier: 'free',
      profession: 'Assistant Director',
      specialization: '1st AD Scheduling, Continuity & Floor Management',
      age: 26,
      gender: 'Male',
      currentLocation: 'Kochi',
      preferredLocations: ['Kochi', 'Hyderabad', 'Chennai', 'Mumbai'],
      languages: ['Malayalam', 'Tamil', 'Telugu', 'English', 'Hindi'],
      skills: ['Movie Magic Scheduling', 'Call Sheets', 'Crowd Direction', 'Script Breakdown', 'Set Safety'],
      yearsExperience: 3,
      bio: 'Detail-obsessed 1st & 2nd Assistant Director skilled in tight multi-location schedules and bilingual sets.',
      previousProjects: [
        { title: 'Backwater Blues', role: '1st Assistant Director', year: '2025', format: 'Feature Film' },
      ],
      portfolioPhotos: ['/images/talent-arjun.png'],
      introVideoUrl: '',
      showreelUrl: '',
      auditionVideos: [],
      resumeUrl: '',
      expectedRemuneration: 6500,
      remunerationUnit: 'per day',
      availabilityStatus: 'On Shoot',
      contactPrivacy: 'hidden',
      profileViews: 145,
      featured: 0,
    },
  ];

  for (const t of talents) {
    db.prepare(
      `INSERT INTO users (id, email, phone, password_hash, role, full_name, avatar_url, email_verified, phone_verified, account_verified, status, subscription_tier)
       VALUES (?, ?, ?, ?, 'talent', ?, ?, 1, 1, ?, 'active', ?)`
    ).run(t.id, t.email, t.phone, demoPasswordHash, t.fullName, t.avatarUrl, t.verified, t.tier);

    db.prepare(
      `INSERT INTO talent_profiles (
        user_id, profession, specialization, age, gender, current_location,
        preferred_locations, languages, skills, years_experience, bio,
        previous_projects, portfolio_photos, intro_video_url, showreel_url,
        audition_videos, resume_url, expected_remuneration, remuneration_unit,
        availability_status, contact_privacy, profile_views, featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      t.id,
      t.profession,
      t.specialization,
      t.age,
      t.gender,
      t.currentLocation,
      JSON.stringify(t.preferredLocations),
      JSON.stringify(t.languages),
      JSON.stringify(t.skills),
      t.yearsExperience,
      t.bio,
      JSON.stringify(t.previousProjects),
      JSON.stringify(t.portfolioPhotos),
      t.introVideoUrl,
      t.showreelUrl,
      JSON.stringify(t.auditionVideos),
      t.resumeUrl,
      t.expectedRemuneration,
      t.remunerationUnit,
      t.availabilityStatus,
      t.contactPrivacy,
      t.profileViews,
      t.featured
    );
  }

  // 4. Casting Calls & Crew Opportunities
  const opportunities = [
    {
      id: 'opp_1',
      recruiterId: 'usr_rec_1',
      projectName: 'Nizam Chronicles — Season 2',
      category: 'Web Series Casting',
      requiredTalent: 'Supporting Artist',
      description:
        'Seeking a fluent Telugu-speaking female supporting artist (age 24–34) for a recurring 18-episode political thriller role shot across Ramoji Film City and Old City Hyderabad.',
      location: 'Hyderabad',
      remuneration: '₹12,000 – ₹18,000 / day',
      budgetAmount: 18000,
      projectDuration: '45 Days (Jan – Feb)',
      applicationDeadline: '2026-12-28',
      eligibility: 'Must speak natural Telangana or Coastal Telugu; prior screen/theatre credits preferred.',
      languages: ['Telugu', 'Hindi'],
      gender: 'Female',
      minExp: 2,
      status: 'approved',
    },
    {
      id: 'opp_2',
      recruiterId: 'usr_rec_2',
      projectName: 'Bombay Noir (Theatrical Feature)',
      category: 'Movie Casting',
      requiredTalent: 'Actor',
      description:
        'Auditioning male lead and parallel lead actors (28–36) for a neo-noir crime drama produced in Mumbai. Sync-sound dialogue clarity and intense dramatic range required.',
      location: 'Mumbai',
      remuneration: '₹40,000 – ₹60,000 / day',
      budgetAmount: 60000,
      projectDuration: '60 Days',
      applicationDeadline: '2027-01-10',
      eligibility: 'Fluent Hindi & English. Submit 2-minute dramatic monologue self-tape.',
      languages: ['Hindi', 'English'],
      gender: 'Male',
      minExp: 4,
      status: 'approved',
    },
    {
      id: 'opp_3',
      recruiterId: 'usr_rec_1',
      projectName: 'Godavari Shadows — Unit B',
      category: 'Technical Crew Requirements',
      requiredTalent: 'Cinematographer',
      description:
        'Looking for an experienced Cinematographer / DOP comfortable with ARRI Alexa Mini LF and night river exterior lighting for a 3-week second unit schedule.',
      location: 'Hyderabad & Rajahmundry',
      remuneration: '₹55,000 / day + travel & stay',
      budgetAmount: 55000,
      projectDuration: '21 Days',
      applicationDeadline: '2026-12-22',
      eligibility: 'Minimum 5 years narrative DOP experience with anamorphic showreel.',
      languages: ['Telugu', 'English'],
      gender: '',
      minExp: 5,
      status: 'approved',
    },
    {
      id: 'opp_4',
      recruiterId: 'usr_rec_2',
      projectName: 'Aura Luxury Fragrance Commercial',
      category: 'Advertisement Projects',
      requiredTalent: 'Choreographer',
      description:
        'High-fashion commercial film requiring a contemporary movement choreographer for a 2-day studio shoot in Goregaon Film City.',
      location: 'Mumbai',
      remuneration: '₹45,000 fixed project fee',
      budgetAmount: 45000,
      projectDuration: '4 Days (incl. rehearsals)',
      applicationDeadline: '2026-12-18',
      eligibility: 'Portfolio of fashion films or music videos.',
      languages: ['Hindi', 'English'],
      gender: '',
      minExp: 3,
      status: 'approved',
    },
    {
      id: 'opp_5',
      recruiterId: 'usr_rec_3',
      projectName: 'Marina Dawn — Festival Short',
      category: 'Short Film Requirements',
      requiredTalent: 'Video Editor',
      description:
        'Seeking an offline narrative editor for a 22-minute Tamil/Telugu bilingual drama targeting international film festivals.',
      location: 'Chennai (Hybrid/Remote)',
      remuneration: '₹25,000 project honorarium',
      budgetAmount: 25000,
      projectDuration: '2 Weeks',
      applicationDeadline: '2026-12-30',
      eligibility: 'Experience cutting narrative dramas in Premiere or DaVinci Resolve.',
      languages: ['Tamil', 'Telugu', 'English'],
      gender: '',
      minExp: 2,
      status: 'pending',
    },
  ];

  for (const o of opportunities) {
    db.prepare(
      `INSERT INTO opportunities (
        id, recruiter_id, project_name, category, required_talent, description,
        location, remuneration, budget_amount, project_duration, application_deadline,
        eligibility_requirements, preferred_languages, preferred_gender, min_experience, moderation_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      o.id,
      o.recruiterId,
      o.projectName,
      o.category,
      o.requiredTalent,
      o.description,
      o.location,
      o.remuneration,
      o.budgetAmount,
      o.projectDuration,
      o.applicationDeadline,
      o.eligibility,
      JSON.stringify(o.languages),
      o.gender,
      o.minExp,
      o.status
    );
  }

  // 5. Seed Sample Applications, Interviews, Saved Talent, Messages, Reports, Subscriptions
  db.prepare(
    `INSERT INTO applications (id, opportunity_id, talent_id, cover_note, audition_video_url, status, recruiter_notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'app_seed_1',
    'opp_1',
    'usr_tal_1',
    'Native Telugu speaker based in Jubilee Hills with 4 years of OTT and feature experience. Attached emotional monologue.',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    'Interview Invited',
    'Strong dialogue delivery and ideal screen age.'
  );

  db.prepare(
    `INSERT INTO applications (id, opportunity_id, talent_id, cover_note, status)
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    'app_seed_2',
    'opp_1',
    'usr_tal_2',
    'Available throughout Jan-Feb in Hyderabad; 6 years of Telugu feature credits.',
    'Shortlisted'
  );

  db.prepare(
    `INSERT INTO applications (id, opportunity_id, talent_id, cover_note, status)
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    'app_seed_3',
    'opp_2',
    'usr_tal_3',
    'FTII alum with 7 years action/noir experience. Ready for look test in Mumbai.',
    'Applied'
  );

  db.prepare(
    `INSERT INTO interviews (id, application_id, recruiter_id, talent_id, opportunity_id, scheduled_at, mode, location_or_link, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'int_seed_1',
    'app_seed_1',
    'usr_rec_1',
    'usr_tal_1',
    'opp_1',
    '2026-12-10 11:30 AM IST',
    'In-Person Screen Test',
    'Deccan Horizon Studios, Road No. 45, Jubilee Hills, Hyderabad',
    'Please prepare the 2-page Telugu courtroom scene shared via chat.',
    'Invited'
  );

  db.prepare(`INSERT INTO saved_talent (recruiter_id, talent_id) VALUES (?, ?)`).run(
    'usr_rec_1',
    'usr_tal_4'
  );
  db.prepare(`INSERT INTO saved_talent (recruiter_id, talent_id) VALUES (?, ?)`).run(
    'usr_rec_2',
    'usr_tal_5'
  );

  db.prepare(
    `INSERT INTO messages (id, sender_id, receiver_id, opportunity_id, body, is_read)
     VALUES (?, ?, ?, ?, ?, 0)`
  ).run(
    'msg_seed_1',
    'usr_rec_1',
    'usr_tal_1',
    'opp_1',
    'Hi Ananya, our director loved your Telugu monologue reel. We have sent an audition invitation for Dec 10 at Jubilee Hills.'
  );

  db.prepare(
    `INSERT INTO messages (id, sender_id, receiver_id, opportunity_id, body, is_read)
     VALUES (?, ?, ?, ?, ?, 1)`
  ).run(
    'msg_seed_2',
    'usr_tal_1',
    'usr_rec_1',
    'opp_1',
    'Thank you so much Srinivasulu garu! Looking forward to the screen test.'
  );

  db.prepare(
    `INSERT INTO notifications (id, user_id, title, message, type, link, is_read)
     VALUES (?, ?, ?, ?, ?, ?, 0)`
  ).run(
    'notif_seed_1',
    'usr_tal_1',
    'Interview Invitation: Nizam Chronicles',
    'Deccan Horizon Pictures invited you for an In-Person Screen Test on Dec 10.',
    'interview',
    '/dashboard'
  );

  db.prepare(
    `INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status)
     VALUES (?, ?, ?, ?, ?, ?, 'open')`
  ).run(
    'rep_seed_1',
    'usr_tal_2',
    'opportunity',
    'opp_5',
    'Unverified recruiter check',
    'Requesting verification check on independent recruiter before submitting personal portfolio files.'
  );

  db.prepare(
    `INSERT INTO subscriptions (id, user_id, plan_id, amount_inr, status, payment_provider, transaction_ref)
     VALUES (?, ?, ?, ?, 'active', 'razorpay_ready', ?)`
  ).run('sub_seed_1', 'usr_tal_1', 'talent_pro', 499, 'PAY_DEMO_TALENT_01');

  db.prepare(
    `INSERT INTO subscriptions (id, user_id, plan_id, amount_inr, status, payment_provider, transaction_ref)
     VALUES (?, ?, ?, ?, 'active', 'razorpay_ready', ?)`
  ).run('sub_seed_2', 'usr_rec_1', 'recruiter_pro', 1999, 'PAY_DEMO_REC_01');
}
