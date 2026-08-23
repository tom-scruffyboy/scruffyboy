'use client';

import { useState } from 'react';
import { useCart } from '@shopify/hydrogen-react';
import type { Money as MoneyType } from '@/lib/shopify';
import { Price } from '@/components/Price';
import { useCartUI } from '@/app/cart-ui';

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
  const { setOpen } = useCartUI();
  const [petName, setPetName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);

  async function addToCart() {
    setMsg(null);
    if (!petName.trim()) return setMsg({ kind: 'err', text: 'give us your dog’s name.' });
    if (!file) return setMsg({ kind: 'err', text: 'add one good photo.' });

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (!res.ok) {
        const { error } = await res.json().catch(() => ({ error: 'upload failed' }));
        throw new Error(error || 'upload failed');
      }
      const { url, backend } = (await res.json()) as { url: string; backend: string };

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

      setPetName('');
      setFile(null);
      const input = document.getElementById('photo') as HTMLInputElement | null;
      if (input) input.value = '';
      setOpen(true); // slide the cart open so the attributes are visible
      if (backend === 'stub') {
        setMsg({ kind: 'ok', text: 'added — note: photo stored as a stub url (no store set yet).' });
      }
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'something went wrong.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="personaliser">
      <div className="price">
        <Price amount={price.amount} currencyCode={price.currencyCode} />
      </div>

      {!availableForSale && (
        <p className="msg-err">
          heads up: this variant is not available for sale in Shopify right now — checkout will
          reject it until that’s fixed.
        </p>
      )}

      <div className="field">
        <label htmlFor="petName">your dog’s name</label>
        <input
          id="petName"
          type="text"
          value={petName}
          onChange={(e) => setPetName(e.target.value)}
          placeholder="moose"
          maxLength={60}
        />
      </div>

      <div className="field">
        <label htmlFor="photo">one good photo</label>
        <input id="photo" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>

      <div className="cta">
        <button className="btn btn-primary btn-lg" onClick={addToCart} disabled={busy || status === 'creating'}>
          {busy ? 'adding…' : 'add to cart'}
        </button>
      </div>

      {msg && <p className={msg.kind === 'err' ? 'msg-err' : 'msg-ok'}>{msg.text}</p>}
    </div>
  );
}
