import type { Metadata } from 'next';
import { getDbPool } from '@/lib/db/pool';
import { buildMetadata } from '@/lib/seo';

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const pool = getDbPool();
    const res = await pool.query(
      `SELECT
        m.id,
        m.title,
        m.church,
        m.bpm,
        m.song_key,
        m.description,
        m.is_pro,
        COALESCE(p.server_display_name, p.display_name, p.email, 'Member') AS uploader_name,
        COUNT(mt.id)::int AS track_count
       FROM public.multis m
       LEFT JOIN public.profiles p ON m.owner_id = p.id
       LEFT JOIN public.multi_tracks mt ON m.id = mt.multi_id
       WHERE m.id = $1
       GROUP BY m.id, p.server_display_name, p.display_name, p.email
       LIMIT 1`,
      [id]
    );

    const multi = res.rows[0];
    if (!multi) {
      return buildMetadata({
        title: 'Multitrack Session',
        path: `/multis/${id}`,
      });
    }

    const church = multi.church?.trim() || null;
    const uploader = multi.uploader_name?.trim() || 'Member';
    const title = church ? `${multi.title} — ${church}` : multi.title;

    const details: string[] = [
      `Song: ${multi.title}`,
      ...(church ? [`Church: ${church}`] : []),
      `Uploaded by ${uploader}`,
    ];
    if (multi.track_count > 0) details.push(`${multi.track_count} stems`);
    if (multi.bpm) details.push(`${multi.bpm} BPM`);
    if (multi.song_key) details.push(`Key: ${multi.song_key}`);
    if (multi.is_pro) details.push('PRO');

    const description = multi.description?.trim()
      ? `${details.join(' • ')} — ${multi.description.trim()}`
      : details.join(' • ');

    return buildMetadata({
      title,
      description,
      path: `/multis/${id}`,
      type: 'music.song',
    });
  } catch {
    return buildMetadata({
      title: 'Multitrack Session',
      path: `/multis/${id}`,
    });
  }
}

export default function MultiDetailLayout({ children }: LayoutProps) {
  return children;
}
