import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'DAW Session Generator & Converter',
  description:
    'Convert multitrack stems into native, color-coded REAPER, Ableton Live, or DAWproject session files in seconds.',
  path: '/daw-converter',
});

export default function DawConverterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
