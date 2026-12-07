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
      `SELECT id, title, presenter, thumbnail_url, description, duration_seconds
       FROM public.recorded_sessions
       WHERE id = $1
       LIMIT 1`,
      [id]
    );

    const session = res.rows[0];
    if (!session) {
      return buildMetadata({
        title: 'Recorded Session',
        path: `/sessions/${id}`,
      });
    }

    const presenter = session.presenter?.trim() || null;
    const title = presenter ? `${session.title} — ${presenter}` : session.title;
    const durationMin = session.duration_seconds ? Math.floor(session.duration_seconds / 60) : null;

    const parts: string[] = [];
    if (presenter) parts.push(`By ${presenter}`);
    if (durationMin) parts.push(`${durationMin} min`);
    if (session.description?.trim()) parts.push(session.description.trim());

    const description =
      parts.join(' • ') || 'Watch this recorded mixing session on The Mixing Vault.';

    return buildMetadata({
      title,
      description,
      path: `/sessions/${id}`,
      image: session.thumbnail_url || null,
      imageAlt: title,
      type: 'video.other',
    });
  } catch {
    return buildMetadata({
      title: 'Recorded Session',
      path: `/sessions/${id}`,
    });
  }
}

export default function SessionDetailLayout({ children }: LayoutProps) {
  return children;
}
