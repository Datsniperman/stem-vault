import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Membership Tiers — Tyler Kerpsack All Access',
  description:
    'Unlock multitracks, recorded video sessions, plugin chains, and Sunday Mix Reviews on The Mixing Vault.',
  path: '/membership',
});

export default function MembershipLayout({ children }: { children: React.ReactNode }) {
  return children;
}
