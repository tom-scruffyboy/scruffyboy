# scruffyboy storefront — headless commerce (Phase 1)

A separate Next.js (App Router) app that adds a Shopify Storefront-API commerce
layer to scruffyboy **without** touching the existing static marketing site or
switching to a Shopify theme. Phase 1 proves one product — **the christmas
ornament** — buys end-to-end, personaliser attributes and all.

Lives in `/storefront`. Deployed as its **own Vercel project** so the live
marketing site (repo root, static) is untouched.

## What Phase 1 does

- Fetches `the-christmas-ornament` from the Storefront API (`lib/shopify.ts`).
- Renders a minimal product page with the **personaliser** (photo + pet name).
- Cart via `@shopify/hydrogen-react` (`CartProvider`) — add / remove, money
  rendered currency-agnostically from the API (`<Money>`), never hardcoded.
- Photo upload API route (`app/api/upload/route.ts`) → returns a URL that is
  attached to the cart line, alongside the pet name, as **line-item
  attributes**. These carry through to Shopify's hosted checkout and onto the
  order, which is what CJ Dropshipping reads to fulfil.

Design is intentionally minimal here — this is plumbing. The design system
lands in Phase 2.

## Environment

Copy `.env.example` → `.env.local` (local) and set the same keys in the Vercel
project. Never commit real tokens.

| var | required | notes |
|---|---|---|
| `SHOPIFY_STORE_DOMAIN` | yes | `e0scrm-cg.myshopify.com` |
| `SHOPIFY_STOREFRONT_API_TOKEN` | yes | public storefront token (safe client-side) |
| `SHOPIFY_STOREFRONT_API_VERSION` | no | defaults to `2025-07` |
| `BLOB_READ_WRITE_TOKEN` | no | enables Vercel Blob photo storage (recommended) |
| `SHOPIFY_ADMIN_API_TOKEN` | no | enables Shopify Files photo storage (needs `write_files`) |

**Photo store precedence:** Vercel Blob → Shopify Files → **stub**. If neither
token is set, `/api/upload` returns a clearly-marked stub URL so the attribute
path is still verifiable. Set a real store before launch.

## Local dev

```bash
cd storefront
npm install
cp .env.example .env.local   # then fill in SHOPIFY_STOREFRONT_API_TOKEN
npm run dev                  # http://localhost:3000/the-ornament
npm run build                # production build / typecheck
```

## Vercel project setup (one-time)

1. New Vercel project from the `tom-scruffyboy/scruffyboy` repo.
2. **Root Directory = `storefront`** (this is what keeps it separate from the
   static marketing site, which stays on the existing `scruffyboy-site` project).
3. Framework preset: Next.js (auto-detected).
4. Add the env vars above (Production + Preview).
5. (Recommended) Storage → connect a **Blob** store → `BLOB_READ_WRITE_TOKEN`
   is injected automatically.
6. Deploy. The branch `headless-commerce` gets a preview URL.

`shop.scruffyboy.com` DNS is **not** needed for Phase 1 — the preview URL is the
deliverable.

## Verifying the deliverable

On the preview URL, open `/the-ornament`:

1. Enter a pet name + choose a test photo → **add to cart**.
2. In the cart panel, confirm the line shows **Pet name** and **Photo** (URL).
3. Click **checkout** → you land on Shopify's hosted checkout for the ornament.
4. Full proof: complete one test order and confirm the two attributes appear on
   the order's line item in Shopify admin (that's what CJ reads).

## Known blocker (Shopify admin, outside this app)

The ornament variant is currently `availableForSale: false` (inventory tracked +
policy DENY + 0 stock). For a made-to-order product, untrack inventory (or set
the policy to continue selling). Until then, checkout will reject the line.
