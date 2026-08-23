'use client';

import { ShopifyProvider, CartProvider } from '@shopify/hydrogen-react';
import type { ReactNode } from 'react';
import type { PublicShopifyConfig } from './config';
import { CartUIProvider } from './cart-ui';

// hydrogen-react provides the cart engine (create/add/update/remove +
// checkoutUrl) and money formatting. We only supply config + the buyer's
// market context (HK today; AUD/NZD markets flip currency automatically).
export function Providers({
  config,
  children,
}: {
  config: PublicShopifyConfig;
  children: ReactNode;
}) {
  return (
    <ShopifyProvider
      storeDomain={config.storeDomain}
      storefrontToken={config.storefrontToken}
      storefrontApiVersion={config.storefrontApiVersion}
      countryIsoCode="HK"
      languageIsoCode="EN"
    >
      <CartProvider>
        <CartUIProvider>{children}</CartUIProvider>
      </CartProvider>
    </ShopifyProvider>
  );
}
