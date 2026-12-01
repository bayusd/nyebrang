# Nyebrang — Architecture

## System

```
Buyer browser ──(fiber-js WASM node, WS)──► Nyebrang LSP (fnn v0.10.1, auto-accept)
     │                                            ▲  channel (100 CKB LSP contribution)
     │ invoice (fibt…)                            │
     ▼                                            │
Nyebrang API (Node 24, node:sqlite) ──RPC──► LSP node (merchant-side invoices)
     │  fee ledger · hold-invoice confirms · settlement poller (2.5s)
     ▼
Payout wallet (CKB L1 via CCC) ──► seller withdrawal (on-chain transfer)
```

- **LSP**: our own fnn node, `auto_accept_channel_ckb_funding_amount = 100 CKB`,
  `open_channel_auto_accept_min_ckb_funding_amount = 100 CKB`. Browser wallets open
  channels to it directly; inbound liquidity is seeded by the LSP contribution.
- **Invoices**: `new_invoice` (payment_hash from `parse_invoice`). Confirm-first links
  use hold invoices: payment_hash = blake2b-256(preimage, person "ckb-default-hash"),
  preimage stored server-side, released via `settle_invoice` on seller confirm;
  `cancel_invoice` refunds at expiry.
- **Ledger**: SQLite; payments recorded on `Paid` (gross, 1% fee, net). Balances are
  ledger sums; withdrawals are real CKB L1 transfers from the payout wallet.
- **Rates**: CoinGecko CKB/USD + USD/IDR, cached 60s with last-good fallback.
- **Demo payer**: a second fnn node pays invoices for judges without a funded wallet
  (labeled in UI). It routes over a direct channel to the LSP; the multi-hop path
  (payer → relay → LSP) was proven in the spike.

## Fiber integration notes (fnn v0.10.1)

- RPC params are array-wrapped: `{"method":"new_invoice","params":[{...}]}`.
- fnn speaks plain WebSocket natively; WSS needs a TLS proxy (Caddy) in front.
- Hold-invoice hash is blake2b-256 with person `ckb-default-hash`, NOT sha256.
- CKB RPC from this VM goes through a local relay (TLS MITM CA constraint).

## Production path

RUSD (xUDT) settlement on Fiber mainnet, licensed Indonesian payment partner for
IDR off-ramp (QRIS/e-wallet/bank), passkey seller auth, hosted LSP with monitoring.
See BUSINESS.md roadmap.
