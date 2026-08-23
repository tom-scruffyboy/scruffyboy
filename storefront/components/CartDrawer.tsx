'use client';

import { useCart } from '@shopify/hydrogen-react';
import { useCartUI } from '@/app/cart-ui';
import { Price } from '@/components/Price';

type LineAttr = { key: string; value: string | null };
type Line = {
  id: string;
  quantity: number;
  attributes?: LineAttr[];
  cost?: { totalAmount?: { amount: string; currencyCode: string } };
  merchandise?: {
    product?: { title?: string };
    image?: { url?: string; altText?: string | null } | null;
  };
};

function toLines(lines: unknown): Line[] {
  if (!lines) return [];
  if (Array.isArray(lines)) return lines as Line[];
  const l = lines as { nodes?: Line[]; edges?: { node: Line }[] };
  if (l.nodes) return l.nodes;
  if (l.edges) return l.edges.map((e) => e.node);
  return [];
}

export function CartDrawer() {
  const { open, setOpen } = useCartUI();
  const { lines, cost, checkoutUrl, linesRemove } = useCart();
  const items = toLines(lines);

  return (
    <>
      <div
        className={`drawer-overlay${open ? ' open' : ''}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`drawer${open ? ' open' : ''}`}
        role="dialog"
        aria-label="cart"
        aria-hidden={!open}
      >
        <div className="head">
          <h2>your cart</h2>
          <button className="close" onClick={() => setOpen(false)} aria-label="close cart">
            ×
          </button>
        </div>

        <div className="lines">
          {items.length === 0 && <p className="empty">nothing in here yet.</p>}
          {items.map((line) => (
            <div className="line" key={line.id}>
              {line.merchandise?.image?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={line.merchandise.image.url}
                  alt={line.merchandise.image.altText ?? ''}
                />
              ) : (
                <div style={{ width: 64, height: 64, background: 'var(--cream)', borderRadius: 6 }} />
              )}
              <div>
                <div className="t">
                  {line.merchandise?.product?.title ?? 'item'} × {line.quantity}
                </div>
                {line.attributes && line.attributes.length > 0 && (
                  <ul className="attrs">
                    {line.attributes.map((a) => (
                      <li key={a.key}>
                        {a.key}:{' '}
                        {a.key.toLowerCase() === 'photo' && a.value ? (
                          <a href={a.value} target="_blank" rel="noopener noreferrer">
                            view
                          </a>
                        ) : (
                          a.value
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                <button className="rm" onClick={() => linesRemove([line.id])}>
                  remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="foot">
          {items.length > 0 && cost?.totalAmount && (
            <div className="total">
              <span>total</span>
              <Price amount={cost.totalAmount.amount} currencyCode={cost.totalAmount.currencyCode} />
            </div>
          )}
          {checkoutUrl && items.length > 0 ? (
            <a className="btn btn-primary btn-lg" href={checkoutUrl}>
              checkout →
            </a>
          ) : (
            <button className="btn btn-secondary" onClick={() => setOpen(false)}>
              keep looking
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
