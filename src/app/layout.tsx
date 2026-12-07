import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { Analytics } from '@vercel/analytics/next';
import { Footer } from '@/components/Footer';
import { GlassStyles } from '@/components/liquid-glass';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'The Mixing Vault — Multitrack Archive & Mix Lab',
  description:
    'Download studio multitracks, stream recorded mixing sessions, share plugin chains, and enter community mix competitions on The Mixing Vault.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://beta.mixingvault.com'),
  openGraph: {
    title: 'The Mixing Vault — Multitrack Archive & Mix Lab',
    description:
      'Download studio multitracks, stream recorded mixing sessions, share plugin chains, and enter community mix competitions on The Mixing Vault.',
    type: 'website',
    siteName: 'The Mixing Vault',
  },
  twitter: {
    card: 'summary',
    title: 'The Mixing Vault — Multitrack Archive & Mix Lab',
    description:
      'Download studio multitracks, stream recorded mixing sessions, share plugin chains, and enter community mix competitions on The Mixing Vault.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.className} dark`}>
      <body className="antialiased bg-[#050508] text-neutral-100 selection:bg-sky-500/30 selection:text-white min-h-screen flex flex-col relative overflow-x-hidden">
        <GlassStyles />

        {/* Ambient Studio Refraction Backdrop for WebGL2 Liquid Glass */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="studio-grid absolute inset-0 opacity-60" />
          <div className="absolute -top-40 left-[10%] h-[520px] w-[520px] rounded-full bg-sky-500/12 blur-[140px]" />
          <div className="absolute top-[20%] right-[8%] h-[460px] w-[460px] rounded-full bg-violet-500/10 blur-[140px]" />
          <div className="absolute bottom-[-120px] left-[35%] h-[480px] w-[480px] rounded-full bg-emerald-500/8 blur-[150px]" />
        </div>

        <AuthProvider>
          <ToastProvider>
            <div className="flex-1 flex flex-col w-full">
              {children}
            </div>
            <Footer />
            <Analytics />
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
