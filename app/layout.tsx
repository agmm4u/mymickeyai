import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import AppProviders from '@/contexts/AppProviders';

export const metadata: Metadata = {
  title: 'MyMickey.ai',
  description: 'A private AI chat workspace.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
