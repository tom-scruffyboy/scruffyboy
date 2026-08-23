// Public Shopify config passed from the server layout into the client provider.
// The storefront token is a PUBLIC token (shipped to browsers by design).
export type PublicShopifyConfig = {
  storeDomain: string;
  storefrontToken: string;
  storefrontApiVersion: string;
};

// Fallbacks are non-empty on purpose: ShopifyProvider throws if handed empty
// props, which would break static prerender when env isn't present at build.
// The dynamic product page reads real env at request time; lib/shopify throws a
// clear error server-side if the token is genuinely unset.
export function publicShopifyConfig(): PublicShopifyConfig {
  return {
    storeDomain: process.env.SHOPIFY_STORE_DOMAIN || 'unset.myshopify.com',
    storefrontToken: process.env.SHOPIFY_STOREFRONT_API_TOKEN || 'unset-storefront-token',
    storefrontApiVersion: process.env.SHOPIFY_STOREFRONT_API_VERSION || '2024-10',
  };
}
