import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Plugin Chains',
  description:
    'Browse, import, and share structured audio signal processing blueprints for Logic Pro, Pro Tools, Ableton Live, and more.',
  path: '/plugin-chains',
});

export default function PluginChainsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
