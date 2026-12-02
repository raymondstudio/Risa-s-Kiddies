# Risa's Kiddies

A lightweight storefront built with HTML, CSS, vanilla JavaScript and a JSON product catalogue. Supplied product photos remain in `assets/`.

## Run locally

The catalogue is loaded from JSON with `fetch`, so serve this folder over HTTP rather than opening `index.html` directly.

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`. Any static host that serves the project root and preserves the `data/` and `assets/` paths will work for deployment.

## Product and pricing updates

Edit `data/products.json`. Product prices are stored in NGN as `priceNGN`; `priceUSD` remains `null` because USD is calculated at display time. Do not mark an item orderable until its price and stock are confirmed: set an approved numeric `priceNGN` and `available: true`. Use `available: false` for confirmed out-of-stock products and `null` for unconfirmed stock. Product sizes and colors should only be populated after the owner confirms them.

`PRODUCT_REVIEW.md` lists each supplied image with proposed listing details and the questions that need owner approval.

## Currency

The storefront requests a current NGN-to-USD rate from the open.er-api.com public endpoint. If the provider is unavailable, the NGN catalogue continues to work and USD estimates are shown as unavailable. `FALLBACK_USD_PER_NGN` in `js/currency.js` is intentionally `null`; only configure a fallback rate with an owner-approved value and a documented refresh date.

USD values are indicative conversions for display only. NGN remains the source price.

## Ordering

WhatsApp click-to-chat opens a conversation with the official business number. Product inquiries are not presented as completed orders. Bag ordering remains disabled until each selected product has an approved price and confirmed availability.

Instagram inquiries copy a message first, then open `@raymond_iorliam`; the customer must paste the copied text into a DM.

## Motion and accessibility

GSAP and ScrollTrigger are loaded from cdnjs for the pinned editorial image transition on wider screens. If those scripts are unavailable or the visitor prefers reduced motion, the section remains a normal static layout. Below-the-fold product and editorial photos are lazy-loaded.
