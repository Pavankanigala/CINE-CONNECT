import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, CreditCard, RefreshCw, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

interface Plan {
  id: string;
  name: string;
  role: string;
  priceInr: number;
  period: string;
  autoRenews?: boolean;
  cancelAnytime?: boolean;
  features: string[];
}

interface SubscriptionRecord {
  id: string;
  plan_id: string;
  amount_inr: number;
  status: 'active' | 'cancelled' | 'past_due';
  auto_renew: number;
  renews_at: string;
  cancelled_at: string;
  transaction_ref: string;
}

export const PlansPage: React.FC = () => {
  const { user, refreshSession } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [processing, setProcessing] = useState('');

  const loadSubscription = useCallback(async () => {
    if (!user) {
      setSubscription(null);
      return;
    }
    try {
      const res = await apiRequest<{ subscription: SubscriptionRecord }>('/subscriptions/mine');
      setSubscription(res.subscription);
    } catch {
      setSubscription(null);
    }
  }, [user]);

  useEffect(() => {
    void apiRequest<{ plans: Plan[] }>('/plans').then((res) => setPlans(res.plans));
  }, []);

  useEffect(() => {
    void loadSubscription();
  }, [loadSubscription]);

  const handleSubscribe = async (planId: string) => {
    setProcessing(planId);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await apiRequest<{ transactionRef: string; planId: string }>(
        '/subscriptions/checkout',
        {
          method: 'POST',
          body: JSON.stringify({ planId, autoRenew: true }),
        }
      );
      await refreshSession();
      await loadSubscription();
      setStatusMsg(
        `Plan activated with auto-renewal enabled (Ref: ${res.transactionRef}). You can cancel anytime.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setProcessing('');
    }
  };

  const handleToggleAutoRenew = async () => {
    if (!subscription) return;
    setProcessing('auto-renew');
    setStatusMsg('');
    setErrorMsg('');
    try {
      const next = subscription.auto_renew !== 1;
      await apiRequest('/subscriptions/auto-renew', {
        method: 'PATCH',
        body: JSON.stringify({ autoRenew: next }),
      });
      await loadSubscription();
      setStatusMsg(`Auto-renewal turned ${next ? 'ON' : 'OFF'}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update auto-renewal');
    } finally {
      setProcessing('');
    }
  };

  const handleCancelSubscription = async () => {
    setProcessing('cancel');
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await apiRequest<{ message: string }>('/subscriptions/cancel', {
        method: 'POST',
      });
      await refreshSession();
      await loadSubscription();
      setStatusMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not cancel subscription');
    } finally {
      setProcessing('');
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const currentPlanInfo = plans.find((p) => p.id === subscription?.plan_id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
          Transparent Membership
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          Free for 1 Year for Basic Talent. Built to Scale Studios.
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          Every actor, technician, and artist can register and apply free for 1 year. All plans
          auto-renew automatically for uninterrupted access and can be cancelled anytime.
        </p>
      </div>

      {/* CURRENT SUBSCRIPTION MANAGEMENT CARD */}
      {user && subscription && (
        <div className="cinema-card mb-8 flex flex-col justify-between gap-4 rounded-2xl border-gold-500/30 p-5 md:flex-row md:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gold-400">
                Your Current Subscription
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                  subscription.status === 'active'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-red-500/15 text-red-300 border border-red-500/30'
                }`}
              >
                {subscription.status}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white">
              {currentPlanInfo?.name || subscription.plan_id}
            </h2>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="h-3.5 w-3.5 text-gold-400" />
                {subscription.status === 'active'
                  ? subscription.auto_renew === 1
                    ? `Auto-renews on ${formatDate(subscription.renews_at)}`
                    : `Expires on ${formatDate(subscription.renews_at)} (Auto-renew OFF)`
                  : `Cancelled on ${formatDate(subscription.cancelled_at)}`}
              </span>
              <span>Ref: {subscription.transaction_ref}</span>
            </p>
          </div>

          {subscription.status === 'active' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={processing === 'auto-renew'}
                onClick={() => void handleToggleAutoRenew()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:border-gold-400"
              >
                <RefreshCw className="h-3.5 w-3.5 text-gold-400" />
                Auto-Renew: {subscription.auto_renew === 1 ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                disabled={processing === 'cancel'}
                onClick={() => void handleCancelSubscription()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
              >
                <XCircle className="h-3.5 w-3.5" />
                {processing === 'cancel' ? 'Cancelling...' : 'Cancel Subscription'}
              </button>
            </div>
          )}
        </div>
      )}

      {statusMsg && (
        <div className="mb-8 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center text-sm text-emerald-300">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-8 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-center text-sm text-red-300">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent =
            subscription?.status === 'active' && subscription?.plan_id === plan.id;
          return (
            <div
              key={plan.id}
              className={`cinema-card flex flex-col justify-between rounded-3xl p-7 ${
                plan.id !== 'free' ? 'border-gold-500/35' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-gold-400">
                    {plan.role === 'all' ? 'Everyone' : `${plan.role} tier`}
                  </span>
                  {plan.id !== 'free' && <Sparkles className="h-4 w-4 text-gold-400" />}
                </div>
                <h2 className="mt-2 text-xl font-bold text-white">{plan.name}</h2>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-bold text-white">
                    {plan.priceInr === 0 ? 'Free' : `₹${plan.priceInr.toLocaleString()}`}
                  </span>
                  <span className="text-xs text-zinc-400">/ {plan.period}</span>
                </div>

                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-gold-500/25 bg-gold-500/10 px-3 py-1 text-[11px] font-medium text-gold-300">
                  <RefreshCw className="h-3 w-3" />
                  Auto-renews &bull; Cancel anytime
                </div>

                <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                {user ? (
                  <button
                    disabled={isCurrent || processing === plan.id}
                    onClick={() => void handleSubscribe(plan.id)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
                      isCurrent
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'gold-button'
                    }`}
                  >
                    <CreditCard className="h-4 w-4" />
                    {isCurrent
                      ? 'Current Active Plan'
                      : processing === plan.id
                        ? 'Processing...'
                        : plan.priceInr === 0
                          ? 'Activate 1-Year Free Plan'
                          : 'Activate via Payment Gateway'}
                  </button>
                ) : (
                  <p className="rounded-xl border border-white/10 py-3 text-center text-xs text-zinc-400">
                    Sign in to manage subscription
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex items-center justify-center gap-2 text-xs text-zinc-500">
        <ShieldCheck className="h-4 w-4 text-gold-400" />
        Razorpay / Stripe gateway integration ready. Auto-renews cleanly with one-click
        cancellation anytime.
      </div>
    </div>
  );
};
