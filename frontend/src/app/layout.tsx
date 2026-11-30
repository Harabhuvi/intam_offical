import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { PublicShell } from '@/components/layout/PublicShell';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: {
    default: 'INTAM SOLUTIONS',
    template: '%s | INTAM SOLUTIONS',
  },
  description: 'Enterprise solutions built for the future.',
  keywords: ['INTAM', 'solutions', 'enterprise', 'software'],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: 'INTAM SOLUTIONS',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}
