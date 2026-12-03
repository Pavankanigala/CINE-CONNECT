import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  CreditCard,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';

interface AdminOverview {
  metrics: {
    totalUsers: number;
    totalTalent: number;
    totalRecruiters: number;
    verifiedAccounts: number;
    pendingJobs: number;
    totalJobs: number;
    totalApplications: number;
    openReports: number;
    revenueInr: number;
  };
  users: Array<{
    id: string;
    email: string;
    role: string;
    full_name: string;
    account_verified: number;
    status: string;
    subscription_tier: string;
    profession?: string;
    recruiter_type?: string;
    company_name?: string;
  }>;
  opportunities: Array<{
    id: string;
    project_name: string;
    category: string;
    required_talent: string;
    location: string;
    moderation_status: string;
    recruiter_name: string;
    company_name: string;
  }>;
  reports: Array<{
    id: string;
    target_type: string;
    target_id: string;
    reason: string;
    details: string;
    status: string;
    reporter_name: string;
    created_at: string;
  }>;
  subscriptions: Array<{
    id: string;
    full_name: string;
    email: string;
    role: string;
    plan_id: string;
    amount_inr: number;
    transaction_ref: string;
    status: string;
  }>;
}

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'users' | 'jobs' | 'reports' | 'subscriptions'>('users');

  const loadAdmin = useCallback(async () => {
    const res = await apiRequest<AdminOverview>('/admin/overview');
    setData(res);
  }, []);

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin]);

  const toggleVerifyUser = async (id: string, nextVerified: boolean) => {
    await apiRequest(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ accountVerified: nextVerified }),
    });
    void loadAdmin();
  };

  const toggleSuspendUser = async (id: string, nextStatus: string) => {
    await apiRequest(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    void loadAdmin();
  };

  const deleteUser = async (id: string) => {
    await apiRequest(`/admin/users/${id}`, { method: 'DELETE' });
    void loadAdmin();
  };

  const updateOpportunityStatus = async (id: string, moderationStatus: string) => {
    await apiRequest(`/admin/opportunities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ moderationStatus }),
    });
    void loadAdmin();
  };

  const updateReportStatus = async (id: string, status: string) => {
    await apiRequest(`/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolutionNote: `Marked ${status} by Admin` }),
    });
    void loadAdmin();
  };

  if (!data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-charcoal" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
          Trust, Safety &amp; Operations
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">
          CineConnect Admin Console
        </h1>
      </div>

      {/* METRICS */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Accounts</span>
            <Users className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {data.metrics.totalUsers}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {data.metrics.totalTalent} Talent &bull; {data.metrics.totalRecruiters} Recruiters
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Pending Job Approvals</span>
            <Briefcase className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-amber-400">
            {data.metrics.pendingJobs}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {data.metrics.totalJobs} total castings &bull; {data.metrics.totalApplications} applications
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Open Scam / Abuse Reports</span>
            <ShieldAlert className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-red-400">
            {data.metrics.openReports}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {data.metrics.verifiedAccounts} verified accounts active
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Subscription Revenue</span>
            <CreditCard className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-400">
            ₹{data.metrics.revenueInr.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-zinc-400">{data.subscriptions.length} transactions</p>
        </div>
      </div>

      {/* TABS */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { id: 'users', label: `Users & Verification (${data.users.length})` },
          { id: 'jobs', label: `Casting Moderation (${data.opportunities.length})` },
          { id: 'reports', label: `Complaints & Reports (${data.reports.length})` },
          { id: 'subscriptions', label: `Subscriptions & Payments (${data.subscriptions.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-gold-500 text-black'
                : 'border border-white/10 bg-white/5 text-zinc-300 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: USERS */}
      {tab === 'users' && (
        <div className="cinema-card overflow-x-auto rounded-2xl p-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-zinc-400">
                <th className="p-3">User</th>
                <th className="p-3">Role / Craft</th>
                <th className="p-3">Verification</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3">
                    <p className="font-semibold text-white">{u.full_name}</p>
                    <p className="text-zinc-400">{u.email}</p>
                  </td>
                  <td className="p-3 text-zinc-300">
                    <span className="uppercase text-gold-400">{u.role}</span> &bull;{' '}
                    {u.profession || u.company_name || u.recruiter_type || 'Admin'}
                  </td>
                  <td className="p-3">
                    {u.account_verified ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    ) : (
                      <span className="text-amber-300">Unverified</span>
                    )}
                  </td>
                  <td className="p-3 uppercase text-zinc-300">{u.status}</td>
                  <td className="p-3 text-right">
                    {u.role !== 'admin' && (
                      <div className="inline-flex gap-2">
                        <button
                          onClick={() => void toggleVerifyUser(u.id, !u.account_verified)}
                          className="rounded-lg border border-gold-500/40 bg-gold-500/10 px-2.5 py-1 text-gold-300"
                        >
                          {u.account_verified ? 'Unverify' : 'Verify'}
                        </button>
                        <button
                          onClick={() =>
                            void toggleSuspendUser(
                              u.id,
                              u.status === 'suspended' ? 'active' : 'suspended'
                            )
                          }
                          className="rounded-lg border border-white/15 px-2.5 py-1 text-zinc-300"
                        >
                          {u.status === 'suspended' ? 'Restore' : 'Suspend'}
                        </button>
                        <button
                          onClick={() => void deleteUser(u.id)}
                          className="rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/10"
                          title="Remove fraudulent account"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: JOBS */}
      {tab === 'jobs' && (
        <div className="space-y-3">
          {data.opportunities.map((o) => (
            <div key={o.id} className="cinema-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white">{o.project_name}</h3>
                  <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] uppercase text-gold-300">
                    {o.moderation_status}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  {o.company_name || o.recruiter_name} &bull; {o.category} &bull; Role:{' '}
                  {o.required_talent} &bull; {o.location}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => void updateOpportunityStatus(o.id, 'approved')}
                  className="rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-300"
                >
                  Approve
                </button>
                <button
                  onClick={() => void updateOpportunityStatus(o.id, 'rejected')}
                  className="rounded-xl bg-red-500/15 px-3.5 py-2 text-xs font-semibold text-red-300"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-3">
          {data.reports.map((r) => (
            <div key={r.id} className="cinema-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-amber-400" />
                  <h3 className="font-bold text-white">{r.reason}</h3>
                  <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] uppercase text-zinc-300">
                    {r.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Target: {r.target_type} ({r.target_id}) &bull; Reported by {r.reporter_name}
                </p>
                {r.details && <p className="mt-2 text-xs text-zinc-300">{r.details}</p>}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => void updateReportStatus(r.id, 'resolved')}
                  className="rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-300"
                >
                  Resolve
                </button>
                <button
                  onClick={() => void updateReportStatus(r.id, 'dismissed')}
                  className="rounded-xl border border-white/15 px-3.5 py-2 text-xs text-zinc-300"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: SUBSCRIPTIONS */}
      {tab === 'subscriptions' && (
        <div className="cinema-card overflow-x-auto rounded-2xl p-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-zinc-400">
                <th className="p-3">Member</th>
                <th className="p-3">Plan</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Transaction Ref</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.subscriptions.map((s) => (
                <tr key={s.id}>
                  <td className="p-3">
                    <p className="font-semibold text-white">{s.full_name}</p>
                    <p className="text-zinc-400">{s.email}</p>
                  </td>
                  <td className="p-3 uppercase text-gold-300">{s.plan_id}</td>
                  <td className="p-3 font-semibold text-white">₹{s.amount_inr}</td>
                  <td className="p-3 font-mono text-zinc-400">{s.transaction_ref}</td>
                  <td className="p-3 uppercase text-emerald-400">{s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
