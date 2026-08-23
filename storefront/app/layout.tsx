import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from './providers';
import { publicShopifyConfig } from './config';
import { Header } from '@/components/Header';
import { CartDrawer } from '@/components/CartDrawer';

// noindex stays ON while STOREFRONT_PREVIEW=1 (or any non-production build), so
// preview deploys and local dev never get indexed. To go public, remove the
// STOREFRONT_PREVIEW env var on the production deployment — then pages become
// indexable for ads + social previews.
export function generateMetadata(): Metadata {
  const noindex =
    process.env.STOREFRONT_PREVIEW === '1' || process.env.NODE_ENV !== 'production';
  return {
    title: 'scruffyboy — the custom shop',
    description: 'the house of scruffyboy. the christmas ornament, made from your dog.',
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
  };
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap inner">
        <span className="km" aria-hidden="true">
          {'scruffyboy'.split('').map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </span>
        <nav aria-label="footer">
          <a href="/the-ornament">the ornament</a>
          <a href="https://scruffyboy.com/">grooming</a>
          <a href="https://scruffyboy.com/privacy">privacy</a>
          <a href="mailto:hello@scruffyboy.com">contact</a>
        </nav>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers config={publicShopifyConfig()}>
          <Header />
          {children}
          <Footer />
          <CartDrawer />
        </Providers>
      </body>
    </html>
  );
}
