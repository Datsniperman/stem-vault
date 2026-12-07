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
        pc.id,
        pc.name,
        pc.daw,
        pc.description,
        COALESCE(p.server_display_name, p.display_name, p.email, 'Member') AS owner_name
       FROM public.plugin_chains pc
       LEFT JOIN public.profiles p ON pc.owner_id = p.id
       WHERE pc.id = $1
       LIMIT 1`,
      [id]
    );

    const chain = res.rows[0];
    if (!chain) {
      return buildMetadata({
        title: 'Plugin Chain',
        path: `/plugin-chains/${id}`,
      });
    }

    const title = `${chain.name} (${chain.daw})`;
    const parts = [`${chain.daw} Plugin Chain`, `By ${chain.owner_name || 'Member'}`];
    if (chain.description?.trim()) parts.push(chain.description.trim());

    return buildMetadata({
      title,
      description: parts.join(' • '),
      path: `/plugin-chains/${id}`,
    });
  } catch {
    return buildMetadata({
      title: 'Plugin Chain',
      path: `/plugin-chains/${id}`,
    });
  }
}

export default function PluginChainDetailLayout({ children }: LayoutProps) {
  return children;
}
