'use client';

import { useState } from 'react';
import { useCart } from '@shopify/hydrogen-react';
import type { Money as MoneyType } from '@/lib/shopify';
import { Price } from '@/components/Price';

// The critical component. Captures photo + pet name, uploads the photo, then
// attaches BOTH to the cart line as attributes. These carry through checkout
// into the Shopify order, where CJ reads them to make the product.
export function Personalizer({
  variantId,
  price,
  availableForSale,
}: {
  variantId: string;
  price: MoneyType;
  availableForSale: boolean;
}) {
  const { linesAdd, status } = useCart();
  const [petName, setPetName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);

  async function addToCart() {
    setMsg(null);
    if (!petName.trim()) {
      setMsg({ kind: 'err', text: 'give us your dog’s name.' });
      return;
    }
    if (!file) {
      setMsg({ kind: 'err', text: 'add one good photo.' });
      return;
    }

    setBusy(true);
    try {
      // 1) upload the photo → public URL
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (!res.ok) {
        const { error } = await res.json().catch(() => ({ error: 'upload failed' }));
        throw new Error(error || 'upload failed');
      }
      const { url, backend } = (await res.json()) as { url: string; backend: string };

      // 2) attach photo + name to the cart line. Visible attribute keys so the
      //    order (and CJ) show them plainly.
      linesAdd([
        {
          merchandiseId: variantId,
          quantity: 1,
          attributes: [
            { key: 'Pet name', value: petName.trim() },
            { key: 'Photo', value: url },
          ],
        },
      ]);

      setMsg({
        kind: 'ok',
        text:
          backend === 'stub'
            ? 'added to cart. (photo stored as a STUB url — set a real photo store before launch.)'
            : 'added to cart.',
      });
      setPetName('');
      setFile(null);
      // reset the file input element
      const input = document.getElementById('photo') as HTMLInputElement | null;
      if (input) input.value = '';
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'something went wrong.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <p style={{ margin: '0 0 6px', fontSize: 22 }} className="display">
        <Price amount={price.amount} currencyCode={price.currencyCode} />
      </p>
      <p style={{ marginTop: 0, color: 'rgba(22,19,16,0.6)' }}>made to order from your photo.</p>

      {!availableForSale && (
        <p className="err" style={{ fontWeight: 'bold' }}>
          heads up: this variant is <code>availableForSale: false</code> in Shopify (inventory
          setting). add-to-cart works, but checkout will reject it until that’s fixed.
        </p>
      )}

      <label htmlFor="petName">dog’s name</label>
      <input
        id="petName"
        type="text"
        value={petName}
        onChange={(e) => setPetName(e.target.value)}
        placeholder="moose"
        maxLength={60}
      />

      <label htmlFor="photo">photo</label>
      <input
        id="photo"
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />

      <p style={{ marginTop: 18 }}>
        <button className="btn btn-primary" onClick={addToCart} disabled={busy || status === 'creating'}>
          {busy ? 'adding…' : 'add to cart'}
        </button>
      </p>

      {msg && <p className={msg.kind === 'err' ? 'err' : ''}>{msg.text}</p>}
    </div>
  );
}
