import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Recorded Sessions',
  description:
    'Watch live console breakdowns, multitrack mix walkthroughs, and audio engineering masterclasses.',
  path: '/sessions',
});

export default function SessionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
