import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Clapperboard,
  FileText,
  KeyRound,
  Link2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Video,
} from 'lucide-react';
import { RECRUITER_TYPES, TALENT_PROFESSIONS } from '../constants/taxonomy';
import { useAuth } from '../context/AuthContext';
import { apiRequest, setStoredToken, uploadFile } from '../lib/api';
import type { User } from '../types';

export const AuthPage: React.FC<{ mode: 'login' | 'register' }> = ({ mode }) => {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const lockedRole: 'talent' | 'recruiter' | null =
    roleParam === 'recruiter' ? 'recruiter' : roleParam === 'talent' ? 'talent' : null;
  const initialRole = lockedRole ?? 'talent';

  const [role, setRole] = useState<'talent' | 'recruiter'>(initialRole);

  useEffect(() => {
    if (lockedRole) {
      setRole(lockedRole);
    }
  }, [lockedRole]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');

  // Talent-specific
  const [profession, setProfession] = useState<string>('Actor');
  const [specialization, setSpecialization] = useState('');
  const [currentLocation, setCurrentLocation] = useState('Hyderabad');
  const [languages, setLanguages] = useState('Telugu, Hindi, English');
  const [gender, setGender] = useState('');
  const [age, setAge] = useState('');
  const [yearsExperience, setYearsExperience] = useState('1');
  const [experienceMonths, setExperienceMonths] = useState('0');
  const [expectedRemuneration, setExpectedRemuneration] = useState('');

  // Recruiter-specific
  const [recruiterType, setRecruiterType] = useState<string>('Film Producer');
  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');

  // Optional artist picture & video upload on registration
  const [avatarUrlInput, setAvatarUrlInput] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState('');

  const [videoKind, setVideoKind] = useState<'intro' | 'showreel'>('intro');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');

  // Optional PDF upload (Story / Script / Resume) & extra video links on registration
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfUrlInput, setPdfUrlInput] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [extraVideoLinks, setExtraVideoLinks] = useState<Array<{ title: string; url: string }>>([]);
  const [extraVideoTitle, setExtraVideoTitle] = useState('');
  const [extraVideoUrl, setExtraVideoUrl] = useState('');

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    };
  }, [avatarPreviewUrl]);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setAvatarFile(file);
    setAvatarPreviewUrl(URL.createObjectURL(file));
  };

  const clearAvatarSelection = () => {
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setAvatarFile(null);
    setAvatarPreviewUrl('');
    setAvatarUrlInput('');
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
  };

  const clearVideoSelection = () => {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(null);
    setVideoPreviewUrl('');
    setVideoUrlInput('');
  };

  // OTP state (independent Email & Mobile OTP support)
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailOtpPreview, setEmailOtpPreview] = useState('');
  const [emailOtpSentMsg, setEmailOtpSentMsg] = useState('');
  const [emailOtpVerified, setEmailOtpVerified] = useState(false);

  const [phoneOtpCode, setPhoneOtpCode] = useState('');
  const [phoneOtpPreview, setPhoneOtpPreview] = useState('');
  const [phoneOtpSentMsg, setPhoneOtpSentMsg] = useState('');
  const [phoneOtpVerified, setPhoneOtpVerified] = useState(false);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  const handleSendOtp = async (channel: 'email' | 'phone') => {
    setError('');
    const identifier = channel === 'email' ? email : phone;
    if (!identifier.trim()) {
      setError(
        `Please enter your ${channel === 'email' ? 'email address' : 'mobile number'} first to receive an OTP.`
      );
      return;
    }
    try {
      const res = await apiRequest<{
        devOtpPreview?: string;
        smsDelivered?: boolean;
        message: string;
      }>('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier, channel }),
      });
      if (channel === 'email') {
        setEmailOtpPreview(res.devOtpPreview || '');
        setEmailOtpSentMsg(res.message);
        setEmailOtpVerified(false);
      } else {
        setPhoneOtpPreview(res.devOtpPreview || '');
        setPhoneOtpSentMsg(res.message);
        setPhoneOtpVerified(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    }
  };

  const handleVerifyOtp = async (channel: 'email' | 'phone') => {
    setError('');
    const identifier = channel === 'email' ? email : phone;
    const code = channel === 'email' ? emailOtpCode : phoneOtpCode;
    try {
      await apiRequest('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier, channel, code }),
      });
      if (channel === 'email') {
        setEmailOtpVerified(true);
      } else {
        setPhoneOtpVerified(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid OTP');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier: loginIdentifier, password }),
        });
        await loginWithToken(res.token, res.user);
        navigate(res.user.role === 'admin' ? '/admin' : '/dashboard');
      } else {
        const otpVerifiedIdentifier = emailOtpVerified
          ? email
          : phoneOtpVerified
            ? phone
            : undefined;
        const res = await apiRequest<{ token: string; user: User }>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            role,
            fullName,
            email,
            phone,
            password,
            otpVerifiedIdentifier,
            profession,
            specialization,
            currentLocation,
            languages,
            gender,
            age: age ? Number(age) : null,
            yearsExperience: Number(yearsExperience || 0),
            experienceMonths: Number(experienceMonths || 0),
            expectedRemuneration: expectedRemuneration ? Number(expectedRemuneration) : 0,
            remunerationUnit: 'per day',
            recruiterType,
            companyName,
            website,
            avatarUrl: role === 'talent' && !avatarFile ? avatarUrlInput.trim() : '',
            introVideoUrl:
              role === 'talent' && !videoFile && videoKind === 'intro'
                ? videoUrlInput.trim()
                : '',
            showreelUrl:
              role === 'talent' && !videoFile && videoKind === 'showreel'
                ? videoUrlInput.trim()
                : '',
            videoLinks: role === 'talent' ? extraVideoLinks : [],
            resumeUrl: role === 'talent' && !pdfFile ? pdfUrlInput.trim() : '',
            portfolioPdfs:
              role === 'talent' && !pdfFile && pdfUrlInput.trim()
                ? [{ title: pdfTitle.trim() || 'Portfolio / Story PDF', url: pdfUrlInput.trim() }]
                : [],
          }),
        });

        if (role === 'talent' && (avatarFile || videoFile || pdfFile)) {
          setStoredToken(res.token);
          const talentUpdatePayload: Record<string, unknown> = {};
          if (avatarFile) {
            const uploadedAvatar = await uploadFile(avatarFile);
            talentUpdatePayload.avatarUrl = uploadedAvatar.url;
            talentUpdatePayload.portfolioPhotos = [uploadedAvatar.url];
          }
          if (videoFile) {
            const uploadedVideo = await uploadFile(videoFile);
            if (videoKind === 'showreel') {
              talentUpdatePayload.showreelUrl = uploadedVideo.url;
            } else {
              talentUpdatePayload.introVideoUrl = uploadedVideo.url;
            }
          }
          if (pdfFile) {
            const uploadedPdf = await uploadFile(pdfFile);
            const fallbackName = pdfFile.name.replace(/\.pdf$/i, '');
            talentUpdatePayload.resumeUrl = uploadedPdf.url;
            talentUpdatePayload.portfolioPdfs = [
              { title: pdfTitle.trim() || fallbackName, url: uploadedPdf.url },
            ];
          }
          await apiRequest('/talent/me', {
            method: 'PUT',
            body: JSON.stringify(talentUpdatePayload),
          });
        }

        await loginWithToken(res.token, res.user);
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (identifier: string) => {
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password: 'Cinema@123' }),
      });
      await loginWithToken(res.token, res.user);
      navigate(res.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="cinema-card rounded-3xl p-6 sm:p-10">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-500/15 text-gold-400">
            <Clapperboard className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {mode === 'login'
              ? 'Sign In to CineConnect'
              : lockedRole === 'talent'
                ? 'Talent Registration (Free)'
                : lockedRole === 'recruiter'
                  ? 'Recruiter / Casting Registration'
                  : 'Create Your CineConnect Account'}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {mode === 'login'
              ? 'Login using your registered email or mobile number.'
              : lockedRole === 'recruiter'
                ? 'Hire verified actors, supporting artists, directors, and film crew.'
                : 'Free talent registration & verified casting discovery.'}
          </p>
        </div>

        {/* Demo Quick Access Bar */}
        <div className="mb-7 rounded-2xl border border-gold-500/25 bg-gold-500/5 p-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-300">
            <Sparkles className="h-3.5 w-3.5" /> Instant Demo Accounts (Password: Cinema@123)
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => void quickDemoLogin('ananya.sharma@cineconnect.in')}
              className="rounded-xl border border-white/10 bg-obsidian/80 px-3 py-2 text-left text-xs transition hover:border-gold-400"
            >
              <span className="block font-semibold text-white">Talent Demo</span>
              <span className="text-zinc-400">Ananya Sharma (Hyderabad)</span>
            </button>
            <button
              type="button"
              onClick={() => void quickDemoLogin('casting@hyderabadstudios.in')}
              className="rounded-xl border border-white/10 bg-obsidian/80 px-3 py-2 text-left text-xs transition hover:border-gold-400"
            >
              <span className="block font-semibold text-white">Recruiter Demo</span>
              <span className="text-zinc-400">Deccan Horizon Pictures</span>
            </button>
            <button
              type="button"
              onClick={() => void quickDemoLogin('admin@cineconnect.in')}
              className="rounded-xl border border-white/10 bg-obsidian/80 px-3 py-2 text-left text-xs transition hover:border-gold-400"
            >
              <span className="block font-semibold text-white">Admin Demo</span>
              <span className="text-zinc-400">Trust &amp; Safety Console</span>
            </button>
          </div>
        </div>

        {mode === 'register' && lockedRole === 'talent' && (
          <div className="mb-6 rounded-2xl border border-gold-500/40 bg-gold-500 py-2.5 text-center text-sm font-semibold text-black">
            Talent Registration (Free)
          </div>
        )}

        {mode === 'register' && lockedRole === 'recruiter' && (
          <div className="mb-6 rounded-2xl border border-gold-500/40 bg-gold-500 py-2.5 text-center text-sm font-semibold text-black">
            Recruiter / Casting Registration
          </div>
        )}

        {mode === 'register' && !lockedRole && (
          <div className="mb-6 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-obsidian p-1.5">
            <button
              type="button"
              onClick={() => setRole('talent')}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                role === 'talent'
                  ? 'bg-gold-500 text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              A. Talent Registration (Free)
            </button>
            <button
              type="button"
              onClick={() => setRole('recruiter')}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                role === 'recruiter'
                  ? 'bg-gold-500 text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              B. Recruiter / Casting
            </button>
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'login' ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Email or Mobile Number
                </label>
                <input
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="e.g. ananya.sharma@cineconnect.in or +919849123456"
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-3 text-sm text-white focus:border-gold-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Password</label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-3 text-sm text-white focus:border-gold-500 focus:outline-none"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">Full Name *</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your professional name"
                    className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Current City *
                  </label>
                  <input
                    required
                    value={currentLocation}
                    onChange={(e) => setCurrentLocation(e.target.value)}
                    placeholder="Hyderabad, Mumbai, Chennai..."
                    className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">Email *</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Mobile Number *
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 "
                    className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* OTP Verification Box (Email & Mobile Number) */}
              <div className="space-y-3 rounded-2xl border border-white/10 bg-obsidian/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                  <KeyRound className="h-4 w-4 text-gold-400" />
                  OTP Verification (Send OTP to Email and/or Mobile Number)
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {/* Email OTP */}
                  <div className="rounded-xl border border-white/10 bg-charcoal/60 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-zinc-300">Email OTP</span>
                      {emailOtpVerified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleSendOtp('email')}
                          className="rounded-lg border border-gold-500/40 bg-gold-500/15 px-2.5 py-1 text-[11px] font-semibold text-gold-300 hover:bg-gold-500/25"
                        >
                          Send Email OTP
                        </button>
                      )}
                    </div>
                    {emailOtpSentMsg && !emailOtpVerified && (
                      <div className="mt-2.5 space-y-2">
                        <p className="text-[11px] text-gold-300">
                          {emailOtpPreview ? (
                            <>
                              OTP sent! Demo code:{' '}
                              <strong className="font-mono text-white">{emailOtpPreview}</strong>
                            </>
                          ) : (
                            emailOtpSentMsg
                          )}
                        </p>
                        <div className="flex gap-1.5">
                          <input
                            value={emailOtpCode}
                            onChange={(e) => setEmailOtpCode(e.target.value)}
                            placeholder="6-digit OTP"
                            className="w-full rounded-lg border border-white/10 bg-obsidian px-2.5 py-1.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => void handleVerifyOtp('email')}
                            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-black"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Mobile Number OTP */}
                  <div className="rounded-xl border border-white/10 bg-charcoal/60 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-zinc-300">Mobile Number OTP</span>
                      {phoneOtpVerified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleSendOtp('phone')}
                          className="rounded-lg border border-gold-500/40 bg-gold-500/15 px-2.5 py-1 text-[11px] font-semibold text-gold-300 hover:bg-gold-500/25"
                        >
                          Send Mobile OTP
                        </button>
                      )}
                    </div>
                    {phoneOtpSentMsg && !phoneOtpVerified && (
                      <div className="mt-2.5 space-y-2">
                        <p className="text-[11px] text-gold-300">
                          {phoneOtpPreview ? (
                            <>
                              OTP sent! Demo code:{' '}
                              <strong className="font-mono text-white">{phoneOtpPreview}</strong>
                            </>
                          ) : (
                            phoneOtpSentMsg
                          )}
                        </p>
                        <div className="flex gap-1.5">
                          <input
                            value={phoneOtpCode}
                            onChange={(e) => setPhoneOtpCode(e.target.value)}
                            placeholder="6-digit OTP"
                            className="w-full rounded-lg border border-white/10 bg-obsidian px-2.5 py-1.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => void handleVerifyOtp('phone')}
                            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-black"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {role === 'talent' ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Primary Profession *
                      </label>
                      <select
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                      >
                        {TALENT_PROFESSIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Specialization / Craft
                      </label>
                      <input
                        value={specialization}
                        onChange={(e) => setSpecialization(e.target.value)}
                        placeholder="e.g. Character Roles, Action, Sync Sound"
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Languages Known
                      </label>
                      <input
                        value={languages}
                        onChange={(e) => setLanguages(e.target.value)}
                        placeholder="Telugu, Hindi, English"
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Gender *
                      </label>
                      <select
                        required
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
                      >
                        <option value="">Select gender</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Non-Binary">Non-Binary</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Experience (Years)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={yearsExperience}
                        onChange={(e) => setYearsExperience(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Experience (Months)
                      </label>
                      <select
                        value={experienceMonths}
                        onChange={(e) => setExperienceMonths(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
                      >
                        {Array.from({ length: 12 }, (_, i) => (
                          <option key={i} value={String(i)}>
                            {i} {i === 1 ? 'Month' : 'Months'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Age *
                      </label>
                      <input
                        required
                        type="number"
                        min={5}
                        max={95}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="Enter age"
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Payment Expected Per Day (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={expectedRemuneration}
                        onChange={(e) => setExpectedRemuneration(e.target.value)}
                        placeholder="e.g. 5000 (leave blank if negotiable)"
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Recruiter / Organization Type *
                      </label>
                      <select
                        value={recruiterType}
                        onChange={(e) => setRecruiterType(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                      >
                        {RECRUITER_TYPES.map((rt) => (
                          <option key={rt} value={rt}>
                            {rt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                        Production House / Studio Name
                      </label>
                      <input
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Deccan Horizon Pictures"
                        className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                      IMDb / Company Website (for Verification)
                    </label>
                    <input
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                    />
                  </div>
                </>
              )}

              {/* Optional Artist Picture & Video Columns (Talent Only) */}
              {role === 'talent' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Column 1: Artist Picture */}
                  <div className="rounded-2xl border border-white/10 bg-obsidian/70 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                      <Camera className="h-4 w-4 text-gold-400" />
                      Upload Artist Picture (Optional)
                    </div>

                    <div className="flex flex-col gap-2">
                      <input
                        value={avatarUrlInput}
                        onChange={(e) => setAvatarUrlInput(e.target.value)}
                        disabled={Boolean(avatarFile)}
                        placeholder="Paste photo URL or upload below"
                        className="w-full rounded-xl border border-white/10 bg-charcoal px-3.5 py-2 text-xs text-white disabled:opacity-50"
                      />
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/15 px-4 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/25">
                        <Upload className="h-3.5 w-3.5" />
                        {avatarFile ? 'Change Picture' : 'Upload Picture'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {(avatarPreviewUrl || avatarUrlInput.trim()) && (
                      <div className="space-y-2 rounded-xl border border-white/10 bg-charcoal/80 p-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate font-medium text-emerald-300">
                            {avatarFile ? `Selected: ${avatarFile.name}` : 'Image URL preview'}
                          </span>
                          <button
                            type="button"
                            onClick={clearAvatarSelection}
                            className="inline-flex items-center gap-1 text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                        <img
                          src={avatarPreviewUrl || avatarUrlInput.trim()}
                          alt="Artist preview"
                          className="h-36 w-full rounded-lg object-cover object-top bg-black"
                        />
                      </div>
                    )}
                  </div>

                  {/* Column 2: Intro / Audition Video */}
                  <div className="rounded-2xl border border-white/10 bg-obsidian/70 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                        <Video className="h-4 w-4 text-gold-400" />
                        Upload Video / Video Link (Optional)
                      </div>
                      <select
                        value={videoKind}
                        onChange={(e) => setVideoKind(e.target.value as 'intro' | 'showreel')}
                        className="rounded-lg border border-white/10 bg-charcoal px-2 py-1 text-[11px] text-white"
                      >
                        <option value="intro">Introduction Video</option>
                        <option value="showreel">Showreel / Audition</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-2">
                      <input
                        value={videoUrlInput}
                        onChange={(e) => setVideoUrlInput(e.target.value)}
                        disabled={Boolean(videoFile)}
                        placeholder="Paste YouTube/Vimeo/Reel link or upload below"
                        className="w-full rounded-xl border border-white/10 bg-charcoal px-3.5 py-2 text-xs text-white disabled:opacity-50"
                      />
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/15 px-4 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/25">
                        <Upload className="h-3.5 w-3.5" />
                        {videoFile ? 'Change Video' : 'Upload Video'}
                        <input
                          type="file"
                          accept="video/*"
                          onChange={handleVideoFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {videoFile && (
                      <div className="space-y-2 rounded-xl border border-white/10 bg-charcoal/80 p-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate font-medium text-emerald-300">
                            Selected: {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(1)} MB)
                          </span>
                          <button
                            type="button"
                            onClick={clearVideoSelection}
                            className="inline-flex items-center gap-1 text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                        {videoPreviewUrl && (
                          <video
                            controls
                            src={videoPreviewUrl}
                            className="max-h-36 w-full rounded-lg bg-black"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Optional PDF Upload & Video Links (Talent Only) */}
              {role === 'talent' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* PDF Upload Column */}
                  <div className="rounded-2xl border border-white/10 bg-obsidian/70 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                      <FileText className="h-4 w-4 text-gold-400" />
                      Upload PDF File (Story / Script / Resume PDF)
                    </div>
                    <input
                      value={pdfTitle}
                      onChange={(e) => setPdfTitle(e.target.value)}
                      placeholder="PDF title (e.g. Action Story Synopsis or Resume)"
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3.5 py-2 text-xs text-white"
                    />
                    <div className="flex flex-col gap-2">
                      <input
                        value={pdfUrlInput}
                        onChange={(e) => setPdfUrlInput(e.target.value)}
                        disabled={Boolean(pdfFile)}
                        placeholder="Paste PDF URL or upload .pdf below"
                        className="w-full rounded-xl border border-white/10 bg-charcoal px-3.5 py-2 text-xs text-white disabled:opacity-50"
                      />
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/15 px-4 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/25">
                        <FileText className="h-3.5 w-3.5" />
                        {pdfFile ? 'Change PDF File' : 'Upload PDF File'}
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setPdfFile(f);
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {pdfFile && (
                      <div className="flex items-center justify-between rounded-xl border border-white/10 bg-charcoal/80 p-3 text-xs">
                        <span className="truncate font-medium text-emerald-300">
                          Selected: {pdfFile.name} ({(pdfFile.size / 1024).toFixed(0)} KB)
                        </span>
                        <button
                          type="button"
                          onClick={() => setPdfFile(null)}
                          className="inline-flex items-center gap-1 text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Video Links Column */}
                  <div className="rounded-2xl border border-white/10 bg-obsidian/70 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                      <Link2 className="h-4 w-4 text-gold-400" />
                      Links of Videos (YouTube, Vimeo, Reels)
                    </div>
                    <input
                      value={extraVideoTitle}
                      onChange={(e) => setExtraVideoTitle(e.target.value)}
                      placeholder="Video title (e.g. Dialogue Reel / Short Film)"
                      className="w-full rounded-xl border border-white/10 bg-charcoal px-3.5 py-2 text-xs text-white"
                    />
                    <div className="flex gap-2">
                      <input
                        value={extraVideoUrl}
                        onChange={(e) => setExtraVideoUrl(e.target.value)}
                        placeholder="https://youtube.com/... or Vimeo link"
                        className="min-w-0 flex-1 rounded-xl border border-white/10 bg-charcoal px-3.5 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (extraVideoUrl.trim()) {
                            setExtraVideoLinks((prev) => [
                              ...prev,
                              {
                                title: extraVideoTitle.trim() || `Video Link ${prev.length + 1}`,
                                url: extraVideoUrl.trim(),
                              },
                            ]);
                            setExtraVideoTitle('');
                            setExtraVideoUrl('');
                          }
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gold-500/20 px-3 py-2 text-xs font-semibold text-gold-300 hover:bg-gold-500/30"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                    {extraVideoLinks.length > 0 && (
                      <div className="space-y-1.5">
                        {extraVideoLinks.map((lnk, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-charcoal/80 px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="truncate text-zinc-200">{lnk.title}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setExtraVideoLinks((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="text-red-400 hover:text-red-300"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Create Password *
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-white/10 bg-obsidian px-4 py-2.5 text-sm text-white"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="gold-button mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm disabled:opacity-60"
          >
            <UserCheck className="h-4 w-4" />
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : role === 'talent'
                  ? 'Create Free Talent Profile'
                  : 'Register Recruiter Account'}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-zinc-400 sm:flex-row">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-gold-400" />
            CineConnect never charges fees for casting applications.
          </span>
          {mode === 'login' ? (
            <Link to="/register" className="font-semibold text-gold-400 hover:underline">
              New to CineConnect? Register Free
            </Link>
          ) : (
            <Link to="/login" className="font-semibold text-gold-400 hover:underline">
              Already registered? Sign In
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
