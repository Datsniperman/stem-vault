'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getMembershipTier } from '@/lib/auth/tiers';
import {
  ExternalLink,
  Check,
  RefreshCw,
  LogOut,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { FluidOrb } from '@/components/ui/fluid-orb';
import { GlassButton, GlassCard } from '@/components/liquid-glass';

const LAUNCHPASS_PLUS_URL = 'https://www.launchpass.com/all-access-by-tyler/plus';
const LAUNCHPASS_PREMIUM_URL = 'https://www.launchpass.com/all-access-by-tyler/membership';

const PLUS_PERKS = [
  'Full Access to The Mixing Vault (multitracks, stems, mixes)',
  '3-Day Early Access to Mix Competitions (including Christmas Special)',
  'Stream library of walkthroughs and archived video sessions',
  'Monthly Featured Track Competitions with live review chances',
  'Free Premium Plugin Chain Presets for major DAWs',
  'Exclusive audio mixing lessons made by Tyler',
  'Discord channels dedicated to your console brand',
  '25% discount on the official Shopify store',
];

const PREMIUM_PERKS = [
  'Everything included in the Plus Tier',
  'Pro Multitracks: high-quality sessions from pros & well-known churches',
  'Sunday Mix Reviews: direct, personalized feedback from Jared & pros',
  'Exclusive access to Live Monthly Streaming Sessions',
  'Priority access to emergency troubleshooting channel',
  'Connections & Opportunities: job postings, conference meetups, networking',
  '100% discount on the official Shopify store',
];

function MembershipContent() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo') || searchParams.get('next') || '/';

  const { user, profile, signOut } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState<string | null>(null);

  const displayName =
    profile?.server_display_name ||
    profile?.display_name ||
    user?.user_metadata?.server_display_name ||
    user?.user_metadata?.display_name ||
    user?.email?.split('@')[0] ||
    'Member';

  const avatarUrl =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    null;

  const userTier = getMembershipTier(user);

  const handleRefreshRoles = async () => {
    setRefreshing(true);
    setRefreshMessage(null);
    try {
      const res = await fetch('/api/auth/refresh-membership', { method: 'POST' });
      const data = await res.json();
      if (data.hasMembership) {
        if (data.session) {
          try {
            localStorage.setItem('mixingvault_session', JSON.stringify(data.session));
          } catch {}
        }
        const destination = returnTo.startsWith('/membership') ? '/' : returnTo;
        window.location.href = destination;
        return;
      }
      setRefreshMessage(
        data.message || 'Membership role not detected in Discord. Please ensure checkout is completed.'
      );
    } catch {
      const destination = returnTo.startsWith('/membership') ? '/' : returnTo;
      window.location.href = `/api/auth/discord?redirectTo=${encodeURIComponent(destination)}`;
    } finally {
      setRefreshing(false);
    }
  };

  const handleDiscordSignIn = () => {
    const destination = returnTo.startsWith('/membership') ? '/' : returnTo;
    window.location.href = `/api/auth/discord?redirectTo=${encodeURIComponent(destination)}`;
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-10 py-6">
      {/* Liquid Glass Hero */}
      <GlassCard className="relative overflow-hidden p-8 sm:p-12 text-center space-y-4">
        <div className="absolute -left-16 -top-16 opacity-30 blur-2xl pointer-events-none">
          <FluidOrb size={320} color="#4d3b1e" />
        </div>

        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-mono uppercase tracking-wider text-neutral-200">
            <span>MEMBERSHIP TIERS</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Tyler Kerpsack All Access
          </h1>
          <p className="text-neutral-300 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            Unlock multitracks, video lessons, plugin chains, and direct feedback from pros on The Mixing Vault.
          </p>
        </div>
      </GlassCard>

      {/* Account Status Strip */}
      {user && (
        <GlassCard className="p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-11 h-11 rounded-full border border-white/20 object-cover shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-sm font-bold text-white shrink-0">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">{displayName}</span>
                <span
                  className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                    userTier === 'PREMIUM'
                      ? 'bg-amber-400/15 text-amber-200 border-amber-400/35'
                      : userTier === 'PLUS'
                      ? 'bg-emerald-400/15 text-emerald-200 border-emerald-400/35'
                      : 'bg-white/[0.06] text-neutral-300 border-white/[0.12]'
                  }`}
                >
                  {userTier === 'PREMIUM' ? 'Premium Member' : userTier === 'PLUS' ? 'Plus Member' : 'Free Tier'}
                </span>
              </div>
              <p className="text-xs text-neutral-300 mt-0.5">
                {userTier === 'FREE'
                  ? 'Link your paid membership tier below to unlock access.'
                  : 'Membership active. You have full access to The Mixing Vault.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <GlassButton
              material="clear"
              size="sm"
              onClick={handleRefreshRoles}
              disabled={refreshing}
              icon={<RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
              iconPosition="start"
              className="flex-1 sm:flex-none"
            >
              {refreshing ? 'Refreshing...' : 'Refresh Roles'}
            </GlassButton>

            {userTier !== 'FREE' && (
              <GlassButton
                asChild
                material="tinted"
                size="sm"
                icon={<ArrowRight className="w-3.5 h-3.5" />}
                iconPosition="end"
                className="flex-1 sm:flex-none bg-white text-black shadow-md"
              >
                <a href={returnTo.startsWith('/membership') ? '/' : returnTo}>
                  Enter Vault
                </a>
              </GlassButton>
            )}

            <button
              onClick={() => signOut()}
              className="p-2 text-neutral-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </GlassCard>
      )}

      {refreshMessage && (
        <p className="text-xs text-amber-200 text-center px-4 py-2 bg-white/[0.06] border border-white/[0.12] rounded-full max-w-lg mx-auto backdrop-blur-md">
          {refreshMessage}
        </p>
      )}

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Plus Tier Card */}
        <GlassCard
          className={`p-7 sm:p-8 flex flex-col justify-between ${
            userTier === 'PLUS' ? 'ring-1 ring-white/40' : ''
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/[0.08] text-neutral-100 border border-white/[0.14]">
                <ShieldCheck className="w-3.5 h-3.5 text-neutral-300" />
                <span>Plus Tier</span>
              </div>
              {userTier === 'PLUS' && (
                <span className="text-[11px] text-white font-semibold uppercase tracking-wider font-mono">
                  Your Current Plan
                </span>
              )}
            </div>

            <h3 className="text-2xl font-bold text-white mb-1">Plus Member</h3>
            <p className="text-xs text-neutral-300 mb-6">
              Designed for those ready to actively level up their live mixing skills.
            </p>

            <div className="flex items-baseline gap-1 mb-6 pb-6 border-b border-white/[0.1]">
              <span className="text-4xl font-extrabold text-white">$15</span>
              <span className="text-xs text-neutral-300 font-medium">/ month</span>
            </div>

            <ul className="space-y-3 mb-8">
              {PLUS_PERKS.map((perk, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-neutral-200 leading-relaxed">
                  <Check className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <GlassButton
              asChild
              material={userTier === 'PLUS' ? 'clear' : 'tinted'}
              size="lg"
              icon={<ExternalLink className="w-3.5 h-3.5" />}
              iconPosition="end"
              className={`w-full ${userTier === 'PLUS' ? '' : 'bg-white text-black shadow-md'}`}
            >
              <a href={LAUNCHPASS_PLUS_URL} target="_blank" rel="noopener noreferrer">
                {userTier === 'PLUS' ? 'Manage Plus Subscription' : 'Join Plus Tier ($15/mo)'}
              </a>
            </GlassButton>
          </div>
        </GlassCard>

        {/* Premium Tier Card */}
        <GlassCard
          className={`relative p-7 sm:p-8 flex flex-col justify-between ${
            userTier === 'PREMIUM' ? 'ring-1 ring-amber-400/50' : ''
          }`}
        >
          <div className="absolute -top-3 right-6 bg-white text-black font-extrabold text-[10px] tracking-wider uppercase px-3 py-1 rounded-full shadow-md">
            Ultimate All-Access
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/15 text-amber-200 border border-amber-400/35">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Premium Tier</span>
              </div>
              {userTier === 'PREMIUM' && (
                <span className="text-[11px] text-amber-200 font-semibold uppercase tracking-wider font-mono">
                  Your Current Plan
                </span>
              )}
            </div>

            <h3 className="text-2xl font-bold text-white mb-1">Premium Member</h3>
            <p className="text-xs text-neutral-300 mb-6">
              The ultimate pass for hands-on professional feedback, direct reviews, and pro multitracks.
            </p>

            <div className="flex items-baseline gap-1 mb-6 pb-6 border-b border-white/[0.1]">
              <span className="text-4xl font-extrabold text-white">$30</span>
              <span className="text-xs text-neutral-300 font-medium">/ month</span>
            </div>

            <ul className="space-y-3 mb-8">
              {PREMIUM_PERKS.map((perk, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-neutral-200 leading-relaxed">
                  <Check className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <GlassButton
              asChild
              material="tinted"
              size="lg"
              icon={<ExternalLink className="w-3.5 h-3.5" />}
              iconPosition="end"
              className="w-full bg-white text-black shadow-lg"
            >
              <a href={LAUNCHPASS_PREMIUM_URL} target="_blank" rel="noopener noreferrer">
                {userTier === 'PREMIUM' ? 'Manage Premium Subscription' : 'Join Premium Tier ($30/mo)'}
              </a>
            </GlassButton>
          </div>
        </GlassCard>
      </div>

      {!user && (
        <GlassCard className="p-8 text-center space-y-3">
          <h3 className="text-base font-semibold text-white">Already a member?</h3>
          <p className="text-xs text-neutral-300 max-w-md mx-auto">
            Log in with your Discord account to verify your active role and immediately access your unlocked vault.
          </p>
          <div className="pt-1 flex justify-center">
            <GlassButton
              material="tinted"
              size="md"
              onClick={handleDiscordSignIn}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
              iconPosition="end"
              className="bg-[#5865F2] text-white shadow-md"
            >
              Log In with Discord
            </GlassButton>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

export default function MembershipPage() {
  return (
    <div className="min-h-screen text-neutral-200 flex flex-col justify-between font-sans">
      <Header />

      <main className="max-w-6xl mx-auto px-4 py-8 flex-1 w-full">
        <Suspense fallback={<div className="text-center py-20 text-xs text-neutral-400">Loading...</div>}>
          <MembershipContent />
        </Suspense>
      </main>
    </div>
  );
}
