import { getProductByHandle } from '@/lib/shopify';
import { Price } from '@/components/Price';

export const dynamic = 'force-dynamic';

export default async function Home() {
  // Feature the ornament on the neutral house home. Fails soft if the token
  // isn't set — the hero still renders.
  let product = null;
  try {
    product = await getProductByHandle('the-christmas-ornament');
  } catch {
    product = null;
  }
  const price = product?.variants.nodes[0]?.price;
  const img = product?.featuredImage;

  return (
    <main>
      <section className="wrap home-hero">
        <div className="eyebrow eyebrow-row">the house of scruffyboy</div>
        <h1 className="display">good things for dirty dogs, and the people who love them.</h1>
        <p className="sub">
          We started with grooming goods for the mess between grooms. First out the door: something
          for the tree.
        </p>
        <div className="cta-row">
          <a className="btn btn-primary btn-lg" href="/the-ornament">
            shop the ornament
          </a>
          <a className="btn btn-secondary btn-lg" href="https://scruffyboy.com/">
            grooming, in testing
          </a>
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: 'clamp(48px,8vw,96px)' }}>
        <div className="feature">
          <div className="media">
            {img && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={img.url} alt={img.altText ?? 'the christmas ornament'} />
            )}
          </div>
          <div className="body">
            <div className="eyebrow eyebrow-row">the custom shop</div>
            <h2 className="display">the christmas ornament</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              your dog, on the tree, forever. upload one good photo and we turn your best mate into a
              hand-finished ceramic ornament. made to order.
            </p>
            <p style={{ marginTop: 16 }} className="price">
              {price ? <Price amount={price.amount} currencyCode={price.currencyCode} /> : null}
            </p>
            <p style={{ marginTop: 20 }}>
              <a className="btn btn-primary" href="/the-ornament">
                make one →
              </a>
            </p>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap section" style={{ textAlign: 'center' }}>
          <div className="eyebrow eyebrow-row">also in the house</div>
          <h2 className="display" style={{ fontSize: 'var(--text-h1)' }}>
            grooming goods, still in testing.
          </h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '46ch', margin: '14px auto 0' }}>
            The quick-clean line for trail mud, beach salt, and whatever that was. On one very patient
            dog. Join the list on the main site.
          </p>
        </div>
      </section>
    </main>
  );
}
