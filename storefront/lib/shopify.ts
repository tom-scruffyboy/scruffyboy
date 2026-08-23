import { createStorefrontApiClient } from '@shopify/storefront-api-client';

// ── Money ─────────────────────────────────────────────────────
// Everything money-shaped comes straight from Shopify with its currencyCode.
// Never hardcode a symbol or amount — HKD today, AUD/NZD once markets are on.
export type Money = { amount: string; currencyCode: string };

export type Image = {
  url: string;
  altText: string | null;
  width: number | null;
  height: number | null;
};

export type Variant = {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money;
};

export type Product = {
  id: string;
  title: string;
  handle: string;
  descriptionHtml: string;
  featuredImage: Image | null;
  images: { nodes: Image[] };
  priceRange: { minVariantPrice: Money };
  variants: { nodes: Variant[] };
};

const storeDomain = process.env.SHOPIFY_STORE_DOMAIN;
const publicAccessToken = process.env.SHOPIFY_STOREFRONT_API_TOKEN;
const apiVersion = process.env.SHOPIFY_STOREFRONT_API_VERSION || '2024-10';

let client: ReturnType<typeof createStorefrontApiClient> | null = null;

function getClient() {
  if (!storeDomain || !publicAccessToken) {
    throw new Error(
      'Shopify env missing: set SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_API_TOKEN.',
    );
  }
  if (!client) {
    client = createStorefrontApiClient({
      storeDomain,
      apiVersion,
      publicAccessToken,
    });
  }
  return client;
}

const PRODUCT_QUERY = `#graphql
  query Product($handle: String!) {
    product(handle: $handle) {
      id
      title
      handle
      descriptionHtml
      featuredImage { url altText width height }
      images(first: 8) { nodes { url altText width height } }
      priceRange { minVariantPrice { amount currencyCode } }
      variants(first: 1) {
        nodes {
          id
          title
          availableForSale
          price { amount currencyCode }
        }
      }
    }
  }
`;

export async function getProductByHandle(handle: string): Promise<Product | null> {
  const { data, errors } = await getClient().request<{ product: Product | null }>(
    PRODUCT_QUERY,
    { variables: { handle } },
  );
  if (errors) {
    throw new Error(
      `Storefront API error for "${handle}": ${errors.message ?? JSON.stringify(errors)}`,
    );
  }
  return data?.product ?? null;
}
