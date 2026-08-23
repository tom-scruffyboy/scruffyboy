import type { Metadata } from 'next';
import { getProductByHandle } from '@/lib/shopify';
import { Price } from '@/components/Price';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'shop — scruffyboy' };

export default async function ShopPage() {
  let ornament = null;
  try {
    ornament = await getProductByHandle('the-christmas-ornament');
  } catch {
    ornament = null;
  }
  const price = ornament?.variants.nodes[0]?.price;
  const img = ornament?.featuredImage;

  return (
    <main className="wrap section">
      <div className="shop-head">
        <div className="eyebrow eyebrow-row">the shop</div>
        <h1 className="display">the custom shop.</h1>
        <p className="sub">
          Made-to-order goods, built from your dog. One’s live now — the rest are close.
        </p>
      </div>

      <div className="shop-grid">
        {/* live: the ornament */}
        <a className="card" href="/the-ornament" aria-label="the christmas ornament">
          <div className="media">
            {img ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={img.url} alt={img.altText ?? 'the christmas ornament'} />
            ) : (
              <span className="placeholder-mark" style={{ margin: 'auto' }}>
                ornament
              </span>
            )}
          </div>
          <div className="body">
            <span className="name">the christmas ornament</span>
            <span className="desc">your dog, on the tree, forever. line-art on ceramic.</span>
            <span className="foot">
              <span className="price">
                {price ? <Price amount={price.amount} currencyCode={price.currencyCode} /> : 'shop'}
              </span>
              <span className="btn btn-primary" style={{ padding: '8px 18px', fontSize: 13 }}>
                make one →
              </span>
            </span>
          </div>
        </a>

        {/* coming soon */}
        <ComingSoon name="the canvas" desc="the same portrait, big, framed, on the wall." mark="canvas" />
        <ComingSoon name="the keychain" desc="your dog on your keys. small, tough, always there." mark="keychain" />
        <a className="card soon" href="https://scruffyboy.com/" aria-label="the range — grooming">
          <div className="media">
            <span className="soon-tag">in testing</span>
            <span className="placeholder-mark">the range</span>
          </div>
          <div className="body">
            <span className="name">the range — grooming</span>
            <span className="desc">quick-clean goods for the mess between grooms. on one patient dog.</span>
            <span className="foot">
              <span className="desc">join the list →</span>
            </span>
          </div>
        </a>
      </div>
    </main>
  );
}

function ComingSoon({ name, desc, mark }: { name: string; desc: string; mark: string }) {
  return (
    <div className="card soon">
      <div className="media">
        <span className="soon-tag">coming soon</span>
        <span className="placeholder-mark">{mark}</span>
      </div>
      <div className="body">
        <span className="name">{name}</span>
        <span className="desc">{desc}</span>
        <span className="foot">
          <span className="desc">soon.</span>
        </span>
      </div>
    </div>
  );
}
