# Nyebrang architecture

Status: being finalized against the Fiber testnet spike (Dec 2026). This document will record
the exact node topology, RPC surface, and invoice lifecycle once proven end-to-end.

Planned shape:

- **Merchant/LSP node** — our own `fnn` Fiber node on Pudge testnet with pre-funded channels;
  provisions receiving capacity for sellers.
- **Backend API** (`server/`) — invoice creation, payment status polling, pay-to-unlock
  delivery gating on payment preimage, seller dashboard data.
- **Web app** (`web/`) — hosted UI: landing, seller onboarding/dashboard, create-link,
  public payment page (QR + status), receipt/unlock page, LSP status page for verifiability.
- **Payer** — any Fiber wallet, plus an in-page browser wallet for the demo.
