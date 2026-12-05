'use client';

import Link from 'next/link';
import { GlassButton, GlassCard } from '@/components/liquid-glass';

interface HeroProps {
  totalSessions: number;
  totalTracks: number;
  activeEngineers: number;
}

export function Hero({ totalSessions, totalTracks, activeEngineers }: HeroProps) {
  return (
    <section className="max-w-7xl mx-auto w-full px-3 sm:px-6 pt-6">
      <GlassCard className="p-8 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          {/* Left: Minimal Liquid Glass Header */}
          <div className="space-y-3 max-w-2xl">
            <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-[11px] font-mono uppercase tracking-widest text-neutral-300">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
              Tyler Kerpsack All Access
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Multitrack Archive &amp; Mix Lab
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed pt-1">
              Download studio multitracks, share session templates, and submit finished mixes for feedback in the Discord community.
            </p>

            {/* Quick Access Glass Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-3">
              <GlassButton asChild size="sm">
                <Link href="/multis">Multitrack Packs</Link>
              </GlassButton>
              <GlassButton asChild size="sm">
                <Link href="/mixes">Finished Mixes</Link>
              </GlassButton>
              <GlassButton asChild size="sm">
                <Link href="/plugin-chains">Plugin Chains</Link>
              </GlassButton>
            </div>
          </div>

          {/* Right: Clean Glass Stats */}
          <div className="flex items-center gap-5 px-5 py-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.1] text-xs text-neutral-400 shrink-0">
            <div>
              <p className="text-base sm:text-lg font-mono font-semibold text-white">{totalSessions}</p>
              <p className="text-[11px] text-neutral-400">Sessions</p>
            </div>
            <div className="w-px h-7 bg-white/10" />
            <div>
              <p className="text-base sm:text-lg font-mono font-semibold text-white">{totalTracks}</p>
              <p className="text-[11px] text-neutral-400">Channels</p>
            </div>
            <div className="w-px h-7 bg-white/10" />
            <div>
              <p className="text-base sm:text-lg font-mono font-semibold text-white">{activeEngineers}</p>
              <p className="text-[11px] text-neutral-400">Mixers</p>
            </div>
          </div>
        </div>
      </GlassCard>
    </section>
  );
}
