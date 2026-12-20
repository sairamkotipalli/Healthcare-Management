import type { Metadata, Viewport } from 'next';
import { Source_Sans_3 } from 'next/font/google';
import type { ReactNode } from 'react';
import { Feedback } from '@/components/Feedback';
import '@/styles/globals.scss';

// Served from this site instead of Google, so text does not wait for another server
const font = Source_Sans_3({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'HealthCare | Appointments and medical records', template: '%s | HealthCare' },
  description: 'Book doctor appointments, see your medical records and print prescriptions.',
  applicationName: 'HealthCare',
};

export const viewport: Viewport = { themeColor: '#0f5673', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>
        <Feedback />
        {children}
      </body>
    </html>
  );
}
