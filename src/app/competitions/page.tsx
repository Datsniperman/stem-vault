import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { buildMetadata } from '@/lib/seo';
import {
  Trophy,
  Clock,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { getDbPool } from '@/lib/db/pool';
import { Competition } from '@/types';
import { FluidOrb } from '@/components/ui/fluid-orb';
import { GlassCard, GlassLayer } from '@/components/liquid-glass';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildMetadata({
  title: 'Mix Competitions',
  description:
    'Test your mixing skills against community engineers. Download multitrack stems and submit your mix directly through The Mixing Vault.',
  path: '/competitions',
});

export default async function CompetitionsPage() {
  const pool = getDbPool();

  const compRes = await pool.query(
    `SELECT
      c.id,
      c."guildId",
      c.title,
      c.slug,
      c.description,
      c.rules,
      c."multitrackUrl",
      c."multitrackId",
      c.deadline,
      c."earlyAccessEndsAt",
      c."publicReleaseAt",
      c.status,
      c."sponsorOrPrize",
      c."createdAt",
      COUNT(s.id)::int AS submission_count
     FROM public."Competition" c
     LEFT JOIN public."CompetitionSubmission" s ON c.id = s."competitionId" AND s.status = 'SUBMITTED'
     WHERE c.status = 'ACTIVE' OR c.slug = 'christmas'
     GROUP BY c.id
     ORDER BY c."createdAt" DESC
     LIMIT 1;`
  );

  const competition: Competition | undefined = compRes.rows[0];

  return (
    <div className="min-h-screen text-neutral-100 pb-24">
      <Header />

      {/* Liquid Glass Hero Canvas */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-6">
        <GlassCard className="relative overflow-hidden p-8 sm:p-10">
          <div className="absolute -right-20 -top-20 opacity-25 blur-2xl pointer-events-none">
            <FluidOrb size={320} color="#453560" />
          </div>

          <div className="relative z-10 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-neutral-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>THE MIXING VAULT / COMPETITIONS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-amber-300" />
              <span>Mix Competitions</span>
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 max-w-2xl leading-relaxed">
              Test your mixing skills against community engineers. Download multitrack stems, balance your mix, and submit directly through the vault with your linked Discord account.
            </p>
          </div>
        </GlassCard>
      </div>

      <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-8">
        {competition ? (
          <GlassCard className="p-7 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="px-3 py-1 rounded-full bg-white/[0.08] border border-white/[0.14] text-neutral-200">
                  FEATURED EVENT
                </span>
              </div>

              <span className="text-[11px] font-mono text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 rounded-full">
                ACTIVE
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {competition.title}
              </h2>
              {competition.description && (
                <p className="text-xs sm:text-sm text-neutral-300 max-w-3xl leading-relaxed">
                  {competition.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-white/[0.1]">
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-neutral-300">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-neutral-400" />
                  <span>
                    Deadline:{' '}
                    <strong className="text-white">
                      {competition.deadline || 'TBD (Following Sunday Service)'}
                    </strong>
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Limit is 1 submission per User</span>
                </span>
              </div>

              <Link
                href={`/competitions/${competition.slug || competition.id}`}
                data-glass-host=""
                className="relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none h-10 gap-2 px-5 text-xs bg-white text-black shadow-md hover:scale-[1.02] transition-transform"
              >
                <GlassLayer material="tinted" />
                <span className="relative z-10">Enter Competition</span>
                <ArrowRight className="relative z-10 w-3.5 h-3.5" />
              </Link>
            </div>
          </GlassCard>
        ) : (
          <GlassCard className="p-12 text-center text-xs text-neutral-300">
            No active competitions at this time.
          </GlassCard>
        )}
      </div>
    </div>
  );
}
