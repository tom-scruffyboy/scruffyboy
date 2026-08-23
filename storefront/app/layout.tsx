import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from './providers';
import { publicShopifyConfig } from './config';

export const metadata: Metadata = {
  title: 'scruffyboy — storefront',
  description: 'Headless commerce for scruffyboy. Phase 1: the christmas ornament.',
  robots: { index: false, follow: false }, // preview only until launch
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers config={publicShopifyConfig()}>{children}</Providers>
      </body>
    </html>
  );
}
