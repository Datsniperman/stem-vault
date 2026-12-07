import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Finished Mixes & Critiques',
  description:
    'Stream finished community mixes in lossless audio, compare processing chains, and submit for Sunday Mix Reviews.',
  path: '/mixes',
});

export default function MixesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
