'use client';

import { useCart } from '@shopify/hydrogen-react';
import { useCartUI } from '@/app/cart-ui';

const WORDMARK = 'scruffyboy';

// Primary nav per the target IA. The non-shop links point back to the existing
// marketing site for now (separate app); they get wired up as those move over.
const NAV = [
  { label: 'shop', href: '/shop' },
  { label: 'the ornament', href: '/the-ornament' },
  { label: 'grooming', href: 'https://scruffyboy.com/' },
  { label: 'guides', href: 'https://scruffyboy.com/' },
  { label: 'about', href: 'https://scruffyboy.com/' },
];

export function Header() {
  const { totalQuantity } = useCart();
  const { setOpen } = useCartUI();
  const count = totalQuantity ?? 0;

  return (
    <>
      <div className="announce">the custom shop is open — the christmas ornament, made from your dog</div>
      <header className="site-header">
        <div className="wrap bar">
          <a href="/" aria-label="scruffyboy home">
            <span className="km" aria-hidden="true">
              {WORDMARK.split('').map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </span>
          </a>
          <nav className="main" aria-label="primary">
            {NAV.map((n) => (
              <a key={n.label} href={n.href}>
                {n.label}
              </a>
            ))}
          </nav>
          <button className="cart-btn" onClick={() => setOpen(true)} aria-label="open cart">
            cart
            {count > 0 && <span className="cart-count">{count}</span>}
          </button>
        </div>
      </header>
    </>
  );
}
