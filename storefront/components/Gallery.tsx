'use client';

import { useState } from 'react';
import type { Image } from '@/lib/shopify';

// Sticky product gallery: one main image + a thumbnail row that swaps it.
export function Gallery({ images, title }: { images: Image[]; title: string }) {
  const [active, setActive] = useState(0);
  if (!images.length) return null;
  const main = images[Math.min(active, images.length - 1)];

  return (
    <div className="gallery">
      <div className="main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={main.url} alt={main.altText ?? title} />
      </div>

      {images.length > 1 && (
        <div className="thumbs">
          {images.map((im, i) => (
            <button
              key={`${im.url}-${i}`}
              type="button"
              className={`thumb${i === active ? ' on' : ''}`}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-label={`view image ${i + 1} of ${images.length}`}
              aria-current={i === active}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.url} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
