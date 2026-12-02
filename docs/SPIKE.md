# Fiber Network Spike — End-to-End Testnet Payment Proof

**Date:** 1 Dec 2026 (21:00–22:30 WIB) · **Network:** CKB Pudge testnet · **Verdict: PAYMENT PROVEN** (direct, hold-invoice, keysend, and multi-hop all settled on-chain-backed channels)

Spike goal: prove node runs → channel opens on Pudge → payment settles end-to-end, as the critical path for the "Nyebrang" product (payment links/QR for Indonesian sellers paid from abroad; payer = browser WASM node, we run the LSP node).

---

## 1. What was proven (evidence)

All amounts testnet CKB. Full RPC transcripts in `spike/evidence.json`, `evidence2.json`, `evidence3.json`.

| # | Proof | Result |
|---|-------|--------|
| 1 | fnn v0.10.1 runs on this VM | ✅ 3 nodes up, RPC + P2P + WS listeners |
| 2 | Channel B→A opens + funding tx confirms | ✅ Channel `0x003a110e069883758726c0fed72203f3e2c723690dba0d66be556f0850afe348`, funding tx `0xfd7d93c2f832a44cf174f8493c44bf391db7f36be9525fd63a8b7a9f8af7181a` committed (block `0x36f3c1c3…`) |
| 3 | Invoice payment settles | ✅ 2× 10 CKB: payment hashes `0xcd4a517a…`, `0x941909a5…` → `Success`, receiver `get_invoice` = `Paid`, fee 0 (direct channel) |
| 4 | Hold invoice (pay-to-unlock gating) | ✅ 5 CKB: invoice `Open → Received` (TLC held) → `settle_invoice(preimage)` → `Paid` / payment `Success` |
| 5 | Keysend (invoice-free) | ✅ 3 CKB B→A, payment `0xbcb97c8e…` `Success` |
| 6 | Multi-hop routing B→A→C | ✅ Channel A–C `0x444cb1d53729db3cc866f6587d185d83a59717a5aa8f4c02cc83194cc884d909` (funding tx `0xfd0a6693…`); C invoice 7 CKB paid by B, fee `0xaae60` = 0.007 CKB (0.1% to A), C invoice `Paid` |
| 7 | WS transport between fnn nodes | ✅ C connected to A via `/ip4/127.0.0.1/tcp/8228/ws/p2p/…`; plain WS handshake to fnn port also verified with a raw WS client |
| 8 | Auto-accept (LSP behavior) | ✅ A auto-accepted both inbound channels with zero manual steps (default config) |

Final channel balances reconcile exactly: A–B channel B 864.993 / A 35.007 (= 10+10+5+3+7+0.007 fee); A–C channel A 393 / C 7.

Node identities: A (LSP/merchant) pubkey `03d9cb893dbaa84a400807ce92308c8e5172db726a855c08fde2d969c22845c93d`, peer id `QmQgti7Xwy8ckUAirpzLHWw7kRd4HyVysEVcDiLTGy3cXi`; B (payer) `03659092441b0216419e179eaab7ecf078dced57e5019313c5c3ff0556ba423a87`; C (merchant-2) `02cf57db14902fb50a831e6206e072fc3347a47eb584861032f7eecfc243a32cb7`. CKB funding addresses in `spike/addresses.json`; funding txs in `spike/funding-txs.json` / `funding-txs-c.json` (A 600 + 1000 top-up, B 2500, C 600, Box node 1500 — all from our CKBoost testnet wallet, testnet only).

---

## 2. Install + run (exact, reproducible)

```bash
cd ~/workspace/fiber-hackathon/spike
curl -sL --fail -o fnn.tar.gz https://github.com/nervosnetwork/fiber/releases/download/v0.10.1/fnn_v0.10.1-x86_64-linux-portable.tar.gz
mkdir bundle && tar --no-same-owner -xzf fnn.tar.gz -C bundle   # --no-same-owner required on this VM
./bundle/fnn --version   # fnn Fiber v0.10.1 (d9b6bbd 2026-11-14)
```

Per node: copy `bundle/config/testnet/config.yml`, set `fiber.listening_addr` P2P port (A 8228 / B 8238 / C 8248), `rpc.listening_addr` (8227/8237/8247), `announced_node_name`, and `ckb.rpc_url` (see relay note below). Key: fresh 32-byte hex (no `0x`) at `<node>/ckb/key` mode 600; fnn encrypts it on first start with `FIBER_SECRET_KEY_PASSWORD` (throwaway testnet password in `spike/.node-password`, mode 600).

```bash
./run-nodes.sh start    # relay + nodeA + nodeB + nodeC (PIDs in *.pid)
./run-nodes.sh status
./run-nodes.sh stop     # clean SIGINT shutdown
python3 drive-payment.py        # connect → open channel → invoice → pay → verify
python3 drive-hold-keysend.py   # hold invoice + keysend
python3 drive-multihop.py       # C via /ws, A–C channel, B pays C via A
```

**Critical VM gotcha — CKB RPC relay required.** fnn's reqwest/rustls stack cannot talk to public CKB RPC endpoints from our sandboxes: on this VM the egress MITM CA is not in webpki roots (TLS fails → "Cannot resolve cell dep"); on Simular Box the same failure occurs (Cloudflare rejects the reqwest TLS fingerprint). Fix that works on both: local relay `spike/ckb-rpc-relay.py` — fnn talks plain HTTP to `127.0.0.1:8118`, relay forwards to `https://testnet.ckb.dev/rpc` over one persistent TLS connection with a browser User-Agent. Persistent connection matters: fresh TLS handshakes through the egress proxy take 10–14 s and fnn's RPC timeouts fire (funding txs fail); reused connection = 0.1–0.3 s. On a normal VPS (no MITM, no Cloudflare fingerprint block) fnn should reach `https://testnet.ckbapp.dev/` directly — but keep the relay pattern in mind; a self-hosted CKB node RPC also removes the dependency.

Other gotchas:
- fnn JSON-RPC params must be array-wrapped: `"params":[{...}]`. Object params → `missing field params` error.
- `connect_peer` with bare `/ip4/127.0.0.1/tcp/8228` (no `/p2p/`) works for dialing; `save:true` then logs a peer-store error (cannot extract peer id) — harmless.
- `node_info.addresses` is empty until gossip/announcement; use `list_peers` on a connected peer to learn a node's `/p2p/` id.
- Multi-hop needs gossip sync: B's `graph_channels` must include the A–C channel before `send_payment` finds a route (`PathFind error: no path found` until then; ~1 min after ChannelReady).
- Hold-invoice payment hash = blake2b-256 with personalization `ckb-default-hash` (CKB hash), **not** sha256 (`settle_invoice` → "Hash mismatch" otherwise).
- Channel funding tx needs the CKB indexer (`get_cells`) — `testnet.ckb.dev/rpc` has it; verify any replacement endpoint supports indexer queries.

---

## 3. Addendum answers

### Q1. WSS listening for browser peers?
fnn 0.10.1 natively listens for **plain WebSocket on the same port as TCP** (`fiber.reuse_port_for_websocket`, default `true`; startup log announces both `/ip4/0.0.0.0/tcp/8228/p2p/…` and `/ip4/0.0.0.0/tcp/8228/ws/p2p/…`). Proven: raw WS client handshake to `ws://127.0.0.1:8228` succeeds, and fnn↔fnn over `/ws` multiaddr works (C→A).
fnn does **not** terminate TLS and native fnn **cannot dial** `/wss` multiaddrs (`TransportError(NotSupported)` — verified in debug log). WSS is a browser-side dial capability; the native node accepts WSS only behind a TLS terminator. Minimal production setup (exactly what the public nodes do — `/dns4/bottle.fiber.channel/tcp/443/wss/…`):
- fnn listening on `0.0.0.0:8228` (TCP+WS multiplexed), `announced_addrs: ["/dns4/<our-domain>/tcp/443/wss"]`
- Caddy (or nginx) on 443 with a Let's Encrypt cert for `<our-domain>`, reverse-proxying WebSocket upgrades to `127.0.0.1:8228`. Caddy: `reverse_proxy 127.0.0.1:8228` handles WS upgrade automatically.
Browser payer config (`@nervosnetwork/fiber-js@0.10.1`): `bootnode_addrs: ["/dns4/<our-domain>/tcp/443/wss/p2p/<our-peer-id>"]`, `announce_listening_addr: false`, page served cross-origin isolated (COOP/COEP headers for SharedArrayBuffer).

### Q2. Public reachability for ~2 weeks of judging?
Tested all three options; none of our current infrastructure can host an inbound-reachable node for 2 weeks:
- **This VM:** egress-proxy only, fake-IP DNS, no inbound. localhost.run tunnels registered twice but died within ~2 min from free-tier burst exhaustion (502 / Broken pipe) — not usable for judging. VM also cannot dial public Fiber peers (TCP 8119/8228 blocked; WSS dial unsupported by native fnn).
- **Simular Box `main`:** behind NAT (no public interface IP; inbound to its egress IP failed), disk 100% full (199 MB free), ~44 awake-hours of free credits left — cannot stay up 2 weeks. Box egress is proxy-only too (SOCKS5 allows port 443 only; fnn P2P dials to public peers fail). Box is fine for builds/tests, not hosting.
- **Free tunnels:** localhost.run (unstable, above), tunnelmole (HTTP only, no WS upgrade). Cloudflare Tunnel needs an always-on host + account/domain.
**Demonstrably works:** (a) WS/WSS transport mechanics (local WS + fnn↔fnn /ws + WSS upgrade 101 to the public bottle endpoint from Box via SOCKS5); (b) the hackathon's own rule — *"A publicly hosted product interface plus a video demonstration is sufficient"* — so the judging-safe plan is: static hosted UI (Cloudflare Pages, free, stable) + video proof of live Fiber payments + our LSP node online on a small VPS during the judging window. **Recommendation: rent the cheapest VPS with a public IP (~$4–6/mo, e.g. Hetzner/Vultr) for 18 Dec–early Jan, run fnn + Caddy there.** That is the only option that gives judges a live WSS endpoint for 2 weeks. Fallback if no VPS: outbound-peered topology — our node (wherever it runs) opens a channel to a public relay (bottle/bracer) and browser payers route through the relay to us; no inbound needed, only uptime. Note the hackathon bans a *shared public LSP as our service* — using public relays purely as transport/routing while our node is the merchant's LSP should be disclosed honestly in the technical breakdown; direct WSS to our VPS node is cleaner.

### Q3. Channel economics (testnet)
- V2 CKB channel reserve: **100 CKB per side** locked (99 commitment cell + 1 shutdown fee), not spendable. Fund 1000 → 900 spendable; fund 500 → 400.
- Auto-accept: fnn defaults `open_channel_auto_accept_min_ckb_funding_amount` = 100 CKB and acceptor contributes `auto_accept_channel_ckb_funding_amount` = 100 CKB of its own. Our LSP auto-accepted both channels with zero manual steps → **true LSP behavior out of the box**; tune the min up (e.g. 500 CKB) for production to avoid dust channels. Acceptor must hold ≥100 CKB + fees on-chain per inbound channel — budget LSP float accordingly.
- Public testnet relays (bottle/bracer) require ≥500 CKB funding (499 stays pending).
- Fresh payer flow: faucet (faucet.nervos.org, ~10,000 CKB) → tx commits (~30–60 s) → `open_channel` → `ChannelReady` in ~1–3 min (funding tx confirmation dominates; our clean runs: ~2 min). Payer needs funding amount + 100 reserve already included + small fee buffer (≈1110 CKB available for a 1000 CKB channel).
- Forwarding fee default: 0.1% (`tlc_fee_proportional_millionths` 1000) — observed exactly 0.007 CKB on 7 CKB.

### Q4. Invoice flow
`new_invoice {amount (hex shannons), currency:"Fibt", description, expiry}` → `invoice_address` (`fibt1…`) → payer `send_payment {invoice}` → poll `get_payment` until `Success` → receiver `get_invoice` = `Paid`. Settlement is automatic for ordinary invoices (preimage supplied at creation or generated). **Hold invoices** (`payment_hash` only, blake2b CKB-hash): payment arrives as `Received` with TLC held; `settle_invoice {payment_hash, payment_preimage}` releases → `Paid`. This is the pay-to-unlock primitive for Nyebrang (e.g. hold until merchant confirms order/stock, then settle; cancel/expiry refunds payer). **Keysend** (`send_payment {target_pubkey, amount, keysend:true}`) works invoice-free — good for tips/streaming, but invoices are the right default for commerce (amount + description + expiry bound to a payment hash the merchant can reconcile). Demo recommendation: invoice flow primary, hold-invoice as the "escrow-lite" feature, keysend only as a secondary demo beat.

### Q5. UDT / RUSD
Channels can carry UDTs; the stock testnet config whitelists **RUSD** (Stable++ testnet stablecoin) with `auto_accept_amount` 1,000,000,000 base units — our nodes report it in `node_info.udt_cfg_infos`, so RUSD channels work config-free *if both sides hold RUSD*. Acquiring test RUSD requires the Stable++ faucet web dApp (wallet-connect claim; no extractable API — could not claim headlessly). Issuing our own mock xUDT is feasible (issue via CCC from our testnet wallet, add `udt_whitelist` entry to both nodes' configs) but adds a token-issuance + whitelist-sync step to the demo. **Decision: demo denominated in CKB with USD/IDR reference pricing in the UI** (amounts shown as "Rp 50.000 ≈ 61,000 CKB testnet"), RUSD channel as a stretch goal if faucet claim succeeds via a browser session. Rationale: CKB channel path is fully proven today; RUSD adds faucet dependency without changing the product story (Fiber is multi-asset — state that in the breakdown).

### Q6. Multi-hop vs single-hop topology
Multi-hop **works** (proven B→A→C with 0.1% routing fee, gossip-synced graph). For Nyebrang, two topologies:
- **Single-hop (recommended for MVP):** payer's browser node opens a channel directly to our LSP node; our node creates the merchant's invoice and receives as the merchant's agent (custodial-in-demo, balances shown on merchant dashboard; merchant withdraws on-chain via cooperative close / shutdown script). One channel per payer, no routing dependency, works even if the payer's browser is the only other node. Merchant needs no node — matches Indonesian SME reality (phone-only sellers).
- **Multi-hop (roadmap):** merchant also runs a node (or a hosted channel with us); payer→LSP→merchant routing keeps merchant self-custodial. Requires merchant-side liquidity management (our LSP must fund outbound liquidity toward merchants — capital lockup per merchant) and gossip propagation delays.
Recommend single-hop for the hackathon demo (simpler, proven, honest custody disclosure), multi-hop as the "further development" slide with this spike's routing proof behind it.

---

## 4. Recommended MVP architecture (Nyebrang)

1. **LSP node (ours):** fnn v0.10.1 on a small VPS, Caddy TLS on 443 → WS 8228, auto-accept ≥500 CKB, RUSD whitelisted. CKB RPC: own light RPC or public endpoint + relay pattern if needed.
2. **Backend API (same VPS):** thin service wrapping fnn JSON-RPC (`@ckb-ccc/fiber` or raw RPC): create payment link (new_invoice, hold-invoice variant), poll `get_invoice` for settlement, merchant ledger (SQLite), webhook/websocket push to dashboard.
3. **Merchant UI (hosted static, Cloudflare Pages):** create link/QR (invoice_address encoded as QR + `fibt:` URI), live settlement feed, balance + withdraw (cooperative `shutdown_channel` to merchant CKB address).
4. **Payer page (same hosted app, cross-origin isolated):** `@nervosnetwork/fiber-js` WASM node → WSS to our LSP → fund from faucet (guided) → open channel → pay invoice. Fallback demo path: pre-funded demo payer node server-side for judges who won't faucet-fund.
5. **Demo insurance:** video of the full flow recorded against the live VPS node; hosted UI stays up even if the node restarts (channel state persists in fnn store; back up the data dir).

## 5. Files

- `spike/bundle/` fnn v0.10.1 binaries + configs · `spike/nodeA|B|C/` node data (keys mode 600, encrypted by fnn)
- `spike/run-nodes.sh` start/stop/status · `spike/ckb-rpc-relay.py` RPC relay (required on this VM)
- `spike/drive-payment.py`, `drive-hold-keysend.py`, `drive-multihop.py` (+retry) — reproducible drivers
- `spike/evidence.json|evidence2.json|evidence3.json` — RPC evidence · `spike/fund-nodes.mjs`, `fund-nodec.mjs`, `fund-boxnode.mjs` — funding scripts (keys never printed)
- `spike/tunnel-fnn.sh` — localhost.run tunnel attempt (documented unstable)
- Box nodeX (fresh throwaway key, 1500 testnet CKB, channel never opened — egress-blocked) left stopped on Simular Box `/workspace/fiber-spike/`; Box hibernated.

## 6. Limits / honesty notes

- Testnet only, $0 spent; all keys are fresh throwaway testnet keys; CKBoost wallet key untouched (read-only use for funding transfers of testnet CKB).
- Public-peer (bottle/bracer) channel from our sandboxes: **not proven** — blocked by sandbox egress policy (VM: MITM + non-443 block; Box: SOCKS5 443-only + native fnn cannot dial /wss). Transport-level WSS to bottle verified (101 upgrade). On a VPS this is expected to work (Fiber's own browser lab + docs use bottle as the default peer), but it remains an assumption to verify in the first VPS session.
- RUSD channel: config-supported, not live-proven (faucet is a wallet-connect dApp).
- Channel Ready times measured under relay-assisted RPC; on direct RPC expect the same order (~1–3 min, funding-tx bound).
