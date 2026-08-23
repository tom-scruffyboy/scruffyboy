import { getProductByHandle } from '@/lib/shopify';
import { Personalizer } from './Personalizer';
import { CartPanel } from '@/components/CartPanel';

// Commerce data is per-request, never build-time cached.
export const dynamic = 'force-dynamic';

const HANDLE = 'the-christmas-ornament';

export default async function OrnamentPage() {
  let product;
  let fetchError: string | null = null;
  try {
    product = await getProductByHandle(HANDLE);
  } catch (e) {
    fetchError = e instanceof Error ? e.message : 'unknown error';
  }

  if (fetchError) {
    return (
      <Shell>
        <h1 className="display" style={{ fontSize: 32 }}>couldn’t load the product</h1>
        <p className="err">{fetchError}</p>
        <p>Check that <code>SHOPIFY_STOREFRONT_API_TOKEN</code> is set for this deployment.</p>
      </Shell>
    );
  }

  if (!product) {
    return (
      <Shell>
        <h1 className="display" style={{ fontSize: 32 }}>product not found</h1>
        <p>
          The API returned nothing for <code>{HANDLE}</code> — usually this means the product
          isn’t published to the sales channel this Storefront token reads.
        </p>
      </Shell>
    );
  }

  const variant = product.variants.nodes[0];

  return (
    <Shell>
      <p style={{ marginBottom: 8 }}>
        <a href="/">← the house of scruffyboy</a>
      </p>
      <h1 className="display" style={{ fontSize: 'clamp(34px, 6vw, 56px)', margin: '6px 0 20px' }}>
        {product.title}
      </h1>

      <div style={{ display: 'grid', gap: 28, gridTemplateColumns: 'minmax(0,320px) minmax(0,1fr)' }}>
        <div>
          {product.featuredImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={product.featuredImage.url}
              alt={product.featuredImage.altText ?? product.title}
              style={{ width: '100%', borderRadius: 8, border: '1px solid var(--hairline)' }}
            />
          ) : null}
        </div>

        <div>
          <Personalizer
            variantId={variant.id}
            price={variant.price}
            availableForSale={variant.availableForSale}
          />
          <div
            className="panel"
            style={{ marginTop: 22, background: 'transparent', border: 0, padding: 0 }}
            dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
          />
        </div>
      </div>

      <hr style={{ margin: '36px 0', border: 0, borderTop: '1px solid var(--hairline)' }} />
      <CartPanel />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main style={{ maxWidth: 960, margin: '0 auto', padding: '32px 24px 80px' }}>{children}</main>;
}
