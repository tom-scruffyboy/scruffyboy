'use client';

import { useCart } from '@shopify/hydrogen-react';
import { Price } from '@/components/Price';

// Phase 1 cart is an always-visible panel (a drawer arrives in P2). Its job is
// to prove the line attributes are on the cart and that checkoutUrl carries
// them into Shopify's hosted checkout.
type LineAttr = { key: string; value: string | null };
type Line = {
  id: string;
  quantity: number;
  attributes?: LineAttr[];
  cost?: { totalAmount?: { amount: string; currencyCode: string } };
  merchandise?: { product?: { title?: string }; title?: string };
};

function toLines(lines: unknown): Line[] {
  if (!lines) return [];
  if (Array.isArray(lines)) return lines as Line[];
  const l = lines as { nodes?: Line[]; edges?: { node: Line }[] };
  if (l.nodes) return l.nodes;
  if (l.edges) return l.edges.map((e) => e.node);
  return [];
}

export function CartPanel() {
  const { lines, cost, checkoutUrl, status, linesRemove } = useCart();
  const items = toLines(lines);

  return (
    <section>
      <h2 className="display" style={{ fontSize: 24, marginBottom: 12 }}>
        cart{status ? ` · ${status}` : ''}
      </h2>

      {items.length === 0 && <p style={{ color: 'rgba(22,19,16,0.6)' }}>nothing in the cart yet.</p>}

      {items.map((line) => (
        <div key={line.id} className="panel" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <strong>
              {line.merchandise?.product?.title ?? 'item'} × {line.quantity}
            </strong>
            {line.cost?.totalAmount && (
              <Price
                amount={line.cost.totalAmount.amount}
                currencyCode={line.cost.totalAmount.currencyCode}
              />
            )}
          </div>

          {line.attributes && line.attributes.length > 0 && (
            <ul style={{ margin: '10px 0 0', paddingLeft: 18 }}>
              {line.attributes.map((a) => (
                <li key={a.key}>
                  <span style={{ color: 'rgba(22,19,16,0.6)' }}>{a.key}: </span>
                  {a.key.toLowerCase() === 'photo' && a.value ? (
                    <a href={a.value} target="_blank" rel="noopener noreferrer">
                      {a.value}
                    </a>
                  ) : (
                    a.value
                  )}
                </li>
              ))}
            </ul>
          )}

          <button
            className="btn btn-secondary"
            style={{ marginTop: 12, padding: '6px 16px', fontSize: 13 }}
            onClick={() => linesRemove([line.id])}
          >
            remove
          </button>
        </div>
      ))}

      {items.length > 0 && (
        <div style={{ marginTop: 16 }}>
          {cost?.totalAmount && (
            <p style={{ fontSize: 18 }}>
              total: <Price amount={cost.totalAmount.amount} currencyCode={cost.totalAmount.currencyCode} />
            </p>
          )}
          {checkoutUrl && (
            <a className="btn btn-primary" href={checkoutUrl}>
              checkout →
            </a>
          )}
        </div>
      )}
    </section>
  );
}
