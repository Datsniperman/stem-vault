import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Live Multitrack Sessions',
  description:
    'Download pristine, unmixed multitrack stem sessions recorded live and preview isolated stems in your browser.',
  path: '/multis',
});

export default function MultisLayout({ children }: { children: React.ReactNode }) {
  return children;
}
