# Nyebrang 🌉

**Get paid from abroad. Settled in seconds.**

Nyebrang gives Indonesian sellers a payment link and QR that buyers anywhere can pay
over [Fiber Network](https://www.fiber.world) (Nervos CKB) — final settlement in
seconds, 1% fee, no PayPal wait.

Built for the **Fiber Network Product Hackathon** ("Show Me the Use Case", CKBoost).

**Live demo:** https://bayusd.github.io/nyebrang/ · **Demo video (122s):** https://github.com/bayusd/nyebrang/releases/download/demo-video-v1/nyebrang-demo.mp4

Judge path: open the demo → "Demo store" shows Sari Surf Bali products with photos →
tap **Pay** on any product → pay with the demo payer button (or the in-browser Fiber
wallet) → watch the payment settle in seconds and the digital delivery unlock.

## The problem

Indonesia's QRIS Cross-Border reaches only six corridors (MY/TH/SG/CN + JP/KR).
Australia — Bali's #1 visitor market — and the US/EU diaspora corridors are outside
it. Sellers there face PayPal (~7% all-in, days to bank, ID friction) or nothing.

## What works today (testnet)

- **Payment links + QR** priced in USD (IDR shown at live rate)
- **Instant settlement** on Fiber — seller dashboard flips to *Settled* in seconds
- **Pay-to-unlock digital delivery** — downloads/codes release only on payment proof
- **Confirm-first deposits** — Fiber hold invoices keep buyer funds locked until the
  seller confirms; auto-refund at expiry
- **Tip jars** with buyer-chosen amounts (Fiber makes $0.10 viable)
- **Seller dashboard** — balances, settled feed, held payments, CKB withdrawal
- **Own LSP node** (fnn v0.10.1) with auto-accept channels; public status page
- **Browser payer wallet** — a real Fiber node (fiber-js WASM) in the page

Settlement asset in this demo is **testnet CKB**. Production settles **RUSD**
stablecoin; rupiah bank off-ramp is a licensed-partner roadmap item (see
[docs/BUSINESS.md](docs/BUSINESS.md)).

## Run it

Prereqs: Node 24+, two fnn v0.10.1 nodes (LSP + payer) — see
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```bash
cd server && npm install
node src/server.mjs        # API + web on :8787
node seed.mjs              # demo store "Sari Surf Bali"
```

Open http://127.0.0.1:8787 — try the demo store, pay with the demo payer node or the
in-browser wallet.

The in-browser payer wallet is bundled with esbuild (rebuild after changing
`web/payer-src/payer-entry.js`):

```bash
cd web/payer-src && npm install && npm run build   # writes ../payer-bundle.js
```

## Layout

- `web/` — static SPA (landing, storefront, pay page, dashboard, LSP status)
- `server/` — zero-framework Node API: invoices, hold-invoice confirms, fee ledger,
  CKB payouts (CCC), live rates
- `docs/BUSINESS.md` — market research, PMF, GTM, roadmap
- `docs/ARCHITECTURE.md` — system design, Fiber integration notes

## Honesty notes

Testnet demo: no real funds. Demo payer node and seeded store are labeled in the UI.
Fiat top-up and IDR off-ramp are roadmap/partner items, not implemented.
