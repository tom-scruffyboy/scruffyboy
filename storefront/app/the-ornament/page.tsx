import { getProductByHandle, type Image } from '@/lib/shopify';
import { Personalizer } from './Personalizer';
import { Gallery } from '@/components/Gallery';

export const dynamic = 'force-dynamic';

const HANDLE = 'the-christmas-ornament';

export default async function OrnamentPage() {
  let product = null;
  let fetchError: string | null = null;
  try {
    product = await getProductByHandle(HANDLE);
  } catch (e) {
    fetchError = e instanceof Error ? e.message : 'unknown error';
  }

  if (fetchError || !product) {
    return (
      <main className="wrap section">
        <h1 className="display" style={{ fontSize: 32 }}>
          {fetchError ? 'couldn’t load the product' : 'product not found'}
        </h1>
        <p className="msg-err">{fetchError ?? `nothing published for ${HANDLE}.`}</p>
        <p style={{ color: 'var(--text-muted)' }}>
          Set <code>SHOPIFY_STOREFRONT_API_TOKEN</code>, or run locally with{' '}
          <code>SB_MOCK=1</code>.
        </p>
      </main>
    );
  }

  const variant = product.variants.nodes[0];

  // Prefer product.media (all 5 images); fall back to images, then featured.
  const fromMedia = (product.media?.nodes ?? [])
    .map((n) => n.image)
    .filter((im): im is Image => Boolean(im));
  const gallery: Image[] =
    fromMedia.length > 0
      ? fromMedia
      : product.images?.nodes?.length
        ? product.images.nodes
        : product.featuredImage
          ? [product.featuredImage]
          : [];

  return (
    <main>
      <section className="wrap section" style={{ paddingBottom: 'clamp(32px,5vw,56px)' }}>
        <div className="pdp">
          <Gallery images={gallery} title={product.title} />

          <div>
            <div className="eyebrow eyebrow-row">the custom shop · made to order</div>
            <h1 className="display">{product.title}</h1>
            <Personalizer
              variantId={variant.id}
              price={variant.price}
              availableForSale={variant.availableForSale}
            />

            <div className="prose" style={{ marginTop: 24 }} dangerouslySetInnerHTML={{ __html: product.descriptionHtml }} />

            <div className="trust">
              <div>
                <div className="k">made to order</div>
                <div className="v">printed and finished once you order. worth the wait.</div>
              </div>
              <div>
                <div className="k">ships worldwide</div>
                <div className="v">tracked. hong kong first, then everywhere.</div>
              </div>
              <div>
                <div className="k">one good photo</div>
                <div className="v">we turn it into clean line art. no clip-art antlers.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap section">
          <div className="eyebrow eyebrow-row">how it’s made</div>
          <h2 className="display" style={{ fontSize: 'var(--text-h1)' }}>
            your dog, on the tree, forever.
          </h2>
          <div className="steps">
            <div>
              <div className="n">01</div>
              <h3>send one photo</h3>
              <p>Any good photo of your dog. Front-on, decent light. We do the rest.</p>
            </div>
            <div>
              <div className="n">02</div>
              <h3>we draw it</h3>
              <p>A clean line-art portrait, hand-checked. No filters, no baby talk.</p>
            </div>
            <div>
              <div className="n">03</div>
              <h3>on your tree</h3>
              <p>Printed on a ceramic disc, finished, boxed, and sent to your door.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
