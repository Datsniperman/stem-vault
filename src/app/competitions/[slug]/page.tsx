import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDbPool } from '@/lib/db/pool';
import { CompetitionDetailClient } from '@/components/CompetitionDetailClient';
import { Competition } from '@/types';
import { buildMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface CompetitionPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CompetitionPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const pool = getDbPool();
    const res = await pool.query(
      `SELECT title, slug, description, deadline, "bannerUrl", "sponsorOrPrize"
       FROM public."Competition"
       WHERE slug = $1 OR id = $1
       LIMIT 1`,
      [slug]
    );

    const comp = res.rows[0];
    if (!comp) {
      return buildMetadata({
        title: 'Mix Competition',
        path: `/competitions/${slug}`,
      });
    }

    const parts: string[] = [];
    if (comp.deadline) parts.push(`Deadline: ${comp.deadline}`);
    if (comp.sponsorOrPrize) parts.push(`Prize: ${comp.sponsorOrPrize}`);
    if (comp.description?.trim()) parts.push(comp.description.trim());

    return buildMetadata({
      title: comp.title,
      description: parts.join(' • ') || 'Enter this mix competition on The Mixing Vault.',
      path: `/competitions/${comp.slug || slug}`,
      image: comp.bannerUrl || null,
      imageAlt: comp.title,
    });
  } catch {
    return buildMetadata({
      title: 'Mix Competition',
      path: `/competitions/${slug}`,
    });
  }
}

export default async function CompetitionDetailPage({ params }: CompetitionPageProps) {
  const { slug } = await params;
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
      c."hubChannelId",
      c."adminChannelId",
      c."categoryId",
      c."hubMessageId",
      c.status,
      c."createdBy",
      c."isSpecialLinkOnly",
      c."bannerUrl",
      c."sponsorOrPrize",
      c."maxSubmissionsPerUser",
      c."createdAt",
      c."updatedAt",
      COUNT(s.id)::int AS submission_count
     FROM public."Competition" c
     LEFT JOIN public."CompetitionSubmission" s ON c.id = s."competitionId" AND s.status = 'SUBMITTED'
     WHERE c.slug = $1 OR c.id = $1
     GROUP BY c.id
     LIMIT 1`,
    [slug]
  );

  if (compRes.rows.length === 0) {
    notFound();
  }

  const competition: Competition = compRes.rows[0];

  return <CompetitionDetailClient initialCompetition={competition} slug={slug} />;
}
