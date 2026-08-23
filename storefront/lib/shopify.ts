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
  media: { nodes: Array<{ image: Image | null }> };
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
      images(first: 10) { nodes { url altText width height } }
      media(first: 10) {
        nodes {
          ... on MediaImage { image { url altText width height } }
        }
      }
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

// Local fixture: lets the pages render without a Storefront token (for local
// design work / screenshots). Never active in production — gated on SB_MOCK=1.
// Values mirror the real product fetched from the live store.
function mockProduct(handle: string): Product | null {
  if (handle !== 'the-christmas-ornament') return null;
  const img = {
    url: 'https://cdn.shopify.com/s/files/1/0735/3558/6369/files/ba8ad81c-0ed0-4e53-a199-87d26ba788f6_fine.jpg?v=1786681838',
    altText: 'the christmas ornament — a dog portrait in line art on a ceramic disc',
    width: 1200,
    height: 1200,
  };
  return {
    id: 'gid://shopify/Product/8036905320513',
    title: 'the christmas ornament',
    handle,
    descriptionHtml:
      '<p>your dog. on the tree. forever. upload one good photo and we turn your best mate into a hand-finished ceramic ornament — a clean line-art portrait, no clip-art antlers, no baby talk.</p><p>made to order, so it takes a little longer than a stocking filler. worth it.</p>',
    featuredImage: img,
    images: { nodes: [img] },
    media: {
      nodes: [
        { image: img },
        { image: { ...img, altText: 'the ornament — detail' } },
        { image: { ...img, altText: 'the ornament — boxed' } },
      ],
    },
    priceRange: { minVariantPrice: { amount: '243.0', currencyCode: 'HKD' } },
    variants: {
      nodes: [
        {
          id: 'gid://shopify/ProductVariant/44396618383425',
          title: 'Default Title',
          availableForSale: true,
          price: { amount: '243.0', currencyCode: 'HKD' },
        },
      ],
    },
  };
}

export async function getProductByHandle(handle: string): Promise<Product | null> {
  if (process.env.SB_MOCK === '1') return mockProduct(handle);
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
