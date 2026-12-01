# Fiber Network Product Hackathon — Concept Lock

**Entry:** Jabrik78 (solo) · **Deadline:** 18 Dec 2026 23:59 UTC · **Locked:** 1 Dec 2026
**Product name (recommended): Nyebrang** — *payment links for Indonesian sellers getting paid from abroad, settled instantly on Fiber.*

> One-line pitch: An Indonesian digital seller, freelancer, or Bali tourism merchant creates a payment link/QR in 30 seconds, shares it on WhatsApp/Instagram, and a buyer anywhere in the world pays in seconds. The seller sees instant, final settlement in dollar-stable value (RUSD on Fiber) — no PayPal 7% haircut, no T+1/weekend wait, no Stripe invite, and digital goods unlock automatically on payment.

---

## 0. Verdict on the original direction (honest)

The starting direction — "QR checkout for Indonesian UMKM to replace domestic QR payments" — is **weak as a domestic wedge and we do not lead with it.** Evidence:

- QRIS is already near-universal and cheap domestically: Bank Indonesia reported ~42.75 million QRIS merchants and 59.53 million users in 2025, with 6.24 billion transactions worth Rp659.94 trillion in 2024 [1][2].
- Since 1 Oct 2026, QRIS merchant fees are **0% up to Rp100,000** for regular merchants and **0% up to Rp500,000 for micro merchants** (0.7% / 0.3% above those lines) [3][4]. A new domestic QR rail cannot win on price against a state-run 0% band.
- QRIS gives real-time payment notification; only the bank settlement lags (typically T+1 business day, nothing on weekends) [4][5].

**Where Fiber genuinely wins is where QRIS stops:** cross-border buyers outside the six QRIS corridors, USD-denominated digital sales, instant final settlement on weekends, programmable pay-to-unlock delivery, and sub-$1 micropayments that card fixed fees kill. That is the wedge we build on. Domestic UMKM QR remains in the product as a secondary surface (same link/QR works in-store), but the PMF story is cross-border.

---

## 1. Market research (cited)

### 1.1 Indonesia: scale of digital payments and QRIS

- QRIS volume grew from ~2.14B transactions (Rp226T) in 2023 to **6.24B (Rp659.93T) in 2024**, with first-half 2025 value already Rp579T, >57M users and 39.3M merchants [2]. Bank Indonesia's full-year 2025 figures reported in Dec 2025: ~13.66B transactions, ~59M users, ~42M merchants, ~90% MSMEs [1]. Merchant count series: 5.80M (2020) → 35.90M (2024) → 42.75M (2025) [6].
- Indonesia's digital economy reached **US$90B GMV in 2024** (+13% YoY), the largest in Southeast Asia; e-commerce US$65B; digital payments GTV ~US$404B in 2024 (Google/Temasek/Bain e-Conomy SEA 2024) [7][8].
- Average QRIS ticket is roughly Rp67,000–97,000 (~US$4–6), i.e. micro-ticket commerce is the norm [3] — exactly the ticket size where card fixed fees (e.g. US$0.30 + %) are punitive and payment channels shine.

### 1.2 Pain points of current rails

**Domestic:**
- QRIS MDR from 1 Oct 2026: 0% ≤Rp100k (regular) / ≤Rp500k (micro); 0.7% / 0.3% above, charged on the whole ticket; merchants may not pass it to buyers [3][4].
- Settlement is the hidden cost: QRIS settlement typically lands **T+1 business day** (e.g. Xendit), with weekend/holiday gaps; a worked QRIS-portal example shows Rp10M accumulated Friday arriving Monday as Rp9,927,000 after MDR + Rp3,000 payout charge [4][5]. Gateways add per-transaction processing fees on top (e.g. IDR 4,000 at Xendit/Midtrans VA pricing) and cards settle as late as T+5 [5].
- Cards cost merchants ~2.8–2.9% + Rp2,000 in Indonesia [5] and card ownership is low (~5.9% of adults) [9].

**Cross-border (the wedge):**
- **Stripe is invite-only in Indonesia**; sellers cannot plan around it [10].
- **PayPal international commercial payments cost 4.40% + fixed fee, plus 3.0% currency-conversion markup** — a US$20 overseas sale can lose >7% before reaching a rupiah bank account [10]. Independent comparisons put PayPal's total cost on US$1,000 at ~US$35–50, Payoneer ~US$20–35 (2% FX markup + withdrawal fee), SWIFT ~US$40–60 with US$15–35 intermediary clips and 3–7 business days [11][12].
- **QRIS Cross-Border covers only six corridors** (Malaysia, Thailand, Singapore, Japan, South Korea, China; Rp10M per-transaction cap). Australia, the US, the UK and the EU are **not** in the link [13][14]. Bali's #1 visitor market is Australia (1,544,141 arrivals in 2024, 24.38% share), followed by India, China, UK, South Korea and the USA (261,863) [15] — i.e. the largest tourist segments cannot pay a Bali merchant with their home QR app.
- Remittances into Indonesia were **US$16.04B in 2024** (1.15% of GDP, World Bank WDI), up from US$14.5B in 2023 [16][17]. Sending costs to Indonesia run **4–9%**, above the <3% global target, with informal channels hiding fees [18].

### 1.3 Inclusion gap

- World Bank Global Findex 2025: **56.3% of Indonesian adults had an account in 2024** — ~92.2M adults without one [19][20]. OJK/BPS financial inclusion index was 75.02% in 2024 (literacy 65.43%) [6][20]. A phone-first, no-bank-account-required receiving rail (wallet + link) fits this gap; cash-out partners remain the bridge to rupiah.

### 1.4 Stablecoin reality in Indonesia/SEA

- Chainalysis 2025 Global Crypto Adoption Index ranks **Indonesia #7 worldwide** (~15M crypto users, ~5.5% of population) [21][22].
- Indonesian stablecoin transaction volume grew ~340% YoY to ~**US$12.3B in 2025**, driven by rupiah-hedging and cross-border activity; the Singapore–Indonesia corridor processes ~US$45B/year in cross-border flows, 89% B2B (Tiger Research / Fystack synthesis — treat as industry estimate) [22].
- Regulation is maturing: OJK took over crypto oversight in Jan 2025 (Regulation 27/2024), treating digital assets as financial instruments; stablecoins are **not yet a legal domestic payment method** and crypto sales carry 0.21% tax [21][23]. Bank Indonesia is developing a national (digital-rupiah-backed) stablecoin [23]. Product implication: position Nyebrang as cross-border/digital-export settlement in USD-stable value with licensed off-ramp partners, not as a domestic QRIS replacement. This is also the honest regulatory story for VC judges.

### 1.5 Why payment channels (Fiber) beat the alternatives for micro-merchants

- **vs on-chain-per-payment:** one channel open amortizes thousands of payments; each payment is an off-chain signed state update — instant, near-zero marginal fee, no per-payment L1 fee or confirmation wait. Fiber locks assets on CKB at channel open and returns to L1 only on close/dispute [24].
- **vs cards:** no 2.9% + fixed fee, no chargeback window, no T+3–T+5 settlement, works for US$0.10–5 tickets (tips, pay-per-article, game items) where card fixed fees exceed margin.
- **vs QRIS domestic:** we don't beat 0% MDR on a Rp50k warung sale — and we say so. We beat QRIS on: buyers outside the 6 corridors, USD-stable settlement (hedge vs IDR depreciation — a documented Indonesian stablecoin driver [21]), weekend/instant finality, programmable delivery (unlock on payment proof), and reusable links for remote/WhatsApp commerce.
- **Fiber-specific:** multi-asset channels natively move CKB and RGB++ UDTs including **RUSD** (Stable++ over-collateralized USD stablecoin on CKB/RGB++) [25][26][27]; CKB Script composability lets channel logic compose with programmable contracts [24]; Fiber's roadmap includes BTC Lightning interoperability via RGB++ Leap-style cross-chain payments [25].

---

## 2. Competitive scan

### 2.1 Fiber ecosystem — what is already taken (avoid clones)

| Existing | What it is | Implication for us |
|---|---|---|
| Fiber Checkout | Stripe-style React/Next.js component; invoice + QR + status polling; CKB/RUSD/SEAL; testnet-verified [28][29] | A generic checkout component is **taken**. We are an end-user seller product (links, storefront, delivery unlock, dashboard), not a dev component. We may reuse patterns, not clone positioning. |
| Fiber Link | Tipping/micropayment layer for communities (Discourse-first), hosted hub + internal ledger [30][31] | Pure creator-tipping is **taken**. Tipping is a feature in Nyebrang, not the headline. |
| FiberGate / Fiber LSP Kit / FiberNuts / Fiber Paid HTTP (Gone in 60ms Category 3 winners/shortlist) | Self-hosted merchant gateway; JIT inbound-liquidity toolkit; Cashu ecash mint settling over Fiber (RUSD, no node needed); paid-HTTP 402 gateway [32] | Merchant *infrastructure* is crowded and this hackathon explicitly deems infra-only ineligible. We build the consumer product on top; LSP/liquidity is a partner layer, and FiberNuts-style no-node receiving is a roadmap integration, credited. |
| Clasp (overall winner), CKB KeyWay, FiberGuard Session | Scoped wallet/agent payment permissions; email-auth CKB accounts + in-browser Fiber node; spend-limited sessions [32] | Winning shape last edition: hide node/channel complexity behind a closed-loop, demonstrable product. We adopt that lesson: email/passkey onboarding, no node talk in the UI. |
| Fiber Audio Player, EV Charging, Micro-payment Game, Fiber402/FiberAgentPay | Per-second audio payments; usage-based charging sim; in-game micropayments; machine payments [24][29] | Pay-per-use demos exist as showcases; none is an Indonesian cross-border seller product with a business package. |

Gone in 60ms (July 2026) drew 66 projects from ~100 participants across wallet UX, node/routing, and merchant/LSP infra [32]. Judges rewarded completeness, closed loops, and honest live-vs-mocked separation — directly applicable here.

### 2.2 Indonesian incumbents

- **Midtrans / Xendit / DOKU:** full local stacks (QRIS, VA, e-wallets, cards), payment links included; QRIS 0.7% above Rp100k plus processing fees; T+1 (DOKU/Xendit QRIS) to T+5 (cards) settlement [5]. Strength: licensing, trust, domestic coverage. Gap: cross-border digital sellers still face card economics, payout delays, and no USD-stable instant settlement.
- **Kilat (kilat.bio) / Mayar:** creator storefronts (digital products, courses, bookings, stream tips) paid via Mayar (QRIS/e-wallets/VA) in Indonesia or own Stripe abroad; 4% free-tier fee, US$15/mo PRO [33][34]. This validates the seller-storefront shape — and its split-rail awkwardness (Mayar local + bring-your-own-Stripe foreign) is precisely the seam Nyebrang closes with one global link.
- **PayPal / Payoneer / Wise:** see §1.2 — 7%+, ~2–3.5%, and ~0.5–0.9% total costs respectively, with 1–5 business-day IDR payout [10][11][12]. Wise is the honest benchmark to beat on pure FX cost for banked users; we beat it on instant finality, no-bank-account receiving, micropayments, and programmable delivery.

### 2.3 Global analogues (Lightning merchant tools) — lessons

- **BTCPay Server:** free, self-hosted, non-custodial Bitcoin/Lightning processor (invoice mgmt, POS, e-commerce plugins); no processing fee beyond network fees; adopted by merchants fleeing centralized processors [35][36]. Lesson: non-custodial + invoice/QR/POS completeness wins trust; self-hosting friction limits mainstream UMKM reach — so Nyebrang is hosted-with-export, BTCPay-grade receipts.
- **Lightning Address / LNURL-pay pattern:** a static human-readable identifier (name@domain) that mints a fresh invoice per payment — ideal for tips/donations/printed QR [37]. Lesson: give every seller a permanent `nyebrang.link/<name>` + static QR; dynamic amount links for invoices.
- **Strike / Cash App-style hosted Lightning (general knowledge, labeled as such):** hosted simplicity drives adoption but custodial/geo limits bite. Lesson: hosted UX, self-custody exit path (withdraw to own CKB wallet / close channel) in the roadmap.

---

## 3. Concept decision

### 3.1 The product: Nyebrang

**Audience (primary):** Indonesian micro-sellers who already earn or want to earn from abroad —
(a) digital-goods sellers & creators (e-books, presets, templates, courses, coaching, game items) selling via Instagram/WhatsApp/TikTok to diaspora + foreign buyers;
(b) freelancers billing overseas clients directly (design, dev, VA, translation);
(c) Bali/Yogyakarta tourism micro-merchants (villas, tours, drivers, surf/dive shops, cafes) whose guests come from Australia/US/EU/India — outside QRIS corridors.
**Secondary:** domestic UMKM using the same link/QR in-store and on WhatsApp (instant settlement even on Sundays; programmable receipts), and remittance-adjacent family sellers.

**Problem (evidence):** §1.2 — Stripe invite-only [10]; PayPal >7% all-in [10]; QRIS cross-border limited to 6 corridors while Australia is Bali's #1 market [13][15]; T+1–T+5 settlement [4][5]; 92M adults unbanked [19]; US$16B remittance inflow at 4–9% cost [16][18].

**Solution:** Create link/QR → share anywhere → buyer pays from a Fiber-capable wallet (browser WASM node / JoyID-style passkey flow in demo; any Fiber wallet in production) → seller dashboard shows **settled** (not "pending") in seconds, denominated in RUSD with IDR reference price → digital delivery unlocks automatically on payment proof → seller keeps USD-stable balance, spends onward, or off-ramps via licensed partners (roadmap).

**Why Fiber specifically:**
1. Multi-asset channels: price in IDR/USD, settle in RUSD (RGB++ stablecoin) or CKB in the same channel model [24][25][28].
2. Instant finality + near-zero marginal fee enables US$0.10–20 tickets and per-second/per-item pricing cards can't serve.
3. Programmability: payment-hash preimage = delivery proof → pay-to-unlock files/courses/API credits without a trusted intermediary holding funds.
4. CKB Script composability + RGB++ Leap path → future BTC-Lightning interop and multi-UTXO asset reach [24][25].
5. Channel economics: seller's receiving capacity is provisioned once (our LSP node), then thousands of payments cost ~nothing — the only model where a 1% take rate on micro-tickets survives.

**Why now:** QRIS educated 42M+ merchants and ~60M users to scan-to-pay [1][6] — the behavior exists; the cross-border gap is documented and widening as tourism/digital exports grow (digital economy US$90B, +13% [7]); Fiber mainnet + fiber-js WASM + Checkout-era tooling make a browser-only demo feasible [28][29]; OJK's 2025 framework gives a credible compliance path [23].

**Demo-ability (solo, ~2 weeks):** Hosted web app + our own Fiber node/LSP (testnet for judging; architecture identical on mainnet). Flows are CRUD + invoice lifecycle + webhook/polling — no novel cryptography. The hard part (channels/liquidity) is handled by running one well-funded node and pre-opened channels, exactly as the brief anticipates ("run our own Fiber node/LSP").

**Monetization sketch:**
- 1.0% per successful payment (vs PayPal >7%, cards ~2.9%+fixed) — seller keeps ~99%.
- Pro tier US$5/mo: custom domain/link branding, split payments (e.g. 90/10 creator-collab), auto-delivery library, accounting export.
- Later: licensed IDR off-ramp FX spread (partner-shared), LSP routing fees, API plan for platforms.
- Unit sketch (estimate): 1,000 active sellers × US$300/mo volume × 1% = US$3,000/mo gross; viable as a lean product, scales with corridor volume.

**Risks (owned, §6):** Indonesian payment licensing (crypto ≠ legal domestic payment method today [21][23]); RUSD liquidity/peg trust vs USDT/USDC familiarity; payer-side wallet friction (buyer needs Fiber balance — mitigated by in-page WASM wallet + guided top-up in demo, and Lightning-interop roadmap); QRIS corridor expansion narrowing the wedge (mitigated by USD-stable + programmable + micropayment moats).

### 3.2 Alternatives considered and rejected

- **Domestic UMKM QR checkout (original direction):** rejected as headline — QRIS 0% band + 42M merchants [1][3]. Kept as secondary surface.
- **Pure creator tipping:** Fiber Link exists [30][31]. Kept as a feature (tip jar link type).
- **Pay-per-API gateway:** Fiber Paid HTTP / Fiber402 exist [24][32]; also skews infra-only (ineligible). Kept as a roadmap "sell API credits" link type.
- **Gaming micro-tipping:** showcase exists [24]; weaker VC/PMF story for MDI/BRI advisors than cross-border commerce.

---

## 4. Product spec outline

### 4.1 Merchant (seller) flow
1. Sign up with email/passkey (no seed phrase shown; CKB account abstracted — KeyWay lesson [32]).
2. Create storefront: name, photo, payout wallet (auto-provisioned channel via our LSP), price currency (IDR display / RUSD settle).
3. Create payment link: amount (or open amount), title, optional digital delivery (file/link/code), expiry, stock limit → gets `nyebrang.link/<seller>/<slug>` + QR (dynamic + printable static store QR).
4. Share via WhatsApp/IG (one-tap share text in ID/EN).
5. Dashboard: live payment feed ("Settled · 3s · 12.50 RUSD ≈ Rp198,000"), balance, withdraw (to own CKB wallet now; IDR off-ramp labeled roadmap/partner), exports.

### 4.2 Payer flow
1. Open link (no account needed to view) → sees item, seller, price in USD + local-currency estimate, "Pay with Fiber" QR/invoice.
2. Pay: scan with Fiber wallet **or** in-page browser wallet (WASM node) funded in demo from a testnet faucet flow; production: guided top-up (card/stablecoin swap — partner, roadmap).
3. Confirmation in seconds → receipt with payment hash; if digital delivery attached, download/unlock appears immediately (preimage-gated).
4. Failure states handled honestly: expired invoice → regenerate; insufficient inbound capacity → retry via LSP path; under/overpay → partial-credit messaging.

### 4.3 Screens (MVP)
Landing (ID/EN, live demo store) · Seller onboarding (3 steps) · Dashboard (balance, feed, links) · Create-link (with delivery attach) · Public payment page (QR, countdown, status) · Receipt/unlock page · Storefront page (`/ <seller>`) · Settings (wallet, withdraw, API key) · Admin/LSP status page (node health, channel capacity — judges love verifiability).

### 4.4 Live demo must show (real Fiber, end-to-end)
- Real Fiber invoice creation on our node; real channel payment (multi-hop via our LSP topology if feasible, else direct channel — stated plainly); payment hash + preimage receipt; dashboard flipping to **Settled** without refresh; pay-to-unlock file release gated on that payment; a second payment of a micro amount (e.g. 0.05 RUSD-equivalent in CKB testnet terms) proving micropayment viability; channel close/settlement-to-L1 shown once in the video (proves it's real channels, not a database).

### 4.5 Honestly labeled as mocked / roadmap
- IDR bank off-ramp & FX conversion (partner integration post-hackathon; demo shows reference-rate display only).
- Buyer fiat top-up (card → stablecoin) — demo uses testnet faucet/WASM wallet funding.
- KYC/licensing flows — demo is testnet, no real funds; production compliance plan documented.
- IDR price feed: live public rate API if available at build time, else clearly-labeled sample rate with timestamp.

---

## 5. Business package outline

### 5.1 Market sizing (sources + labeled estimates)

- **TAM:** Indonesia digital payments GTV ~US$404B (2024) [8] + US$16.04B remittance inflows (2024) [16]. Addressable payment volume is enormous; our slice is cross-border micro-commerce.
- **SAM (estimate):** Indonesian digital exports & cross-border micro-sales. Anchors: e-commerce GMV US$65B (2024) [7]; stablecoin volume ~US$12.3B (2025, industry estimate) [22]; Bali foreign arrivals 6.33M (2024) [15]. *Estimate:* if 2% of e-commerce GMV is cross-border/digital-export micro-sales (~US$1.3B) plus tourism-merchant foreign-card volume, SAM ≈ **US$1–2B/year** in payment volume. At 1% take → US$10–20M revenue pool. (Estimate — assumptions stated; judges can stress-test.)
- **SOM (estimate, Year 1):** 2,000 active sellers × US$250/mo × 12 × 1% ≈ **US$60k** revenue; Year 2 target 15,000 sellers ≈ US$450k. Deliberately modest — credibility over fantasy for VC advisors.

### 5.2 PMF argument
Sellers already stitch two rails (local gateway + PayPal) and lose >7% + days of float [10]; Kilat's Mayar+own-Stripe split proves demand and the seam [33]. Nyebrang's wedge metric: **seller keeps ≥99% and sees settled funds in <10 seconds, on a Sunday, from a buyer in Sydney or Ohio** — impossible on QRIS (no corridor), PayPal (cost/delay), or cards (no Stripe access, fixed fees). Retention hook: USD-stable balance as rupiah hedge (documented behavior [21]) + auto-delivery removes manual WhatsApp fulfillment.

### 5.3 Acquisition strategy
- Wedge communities first: Bali villa/tour/dive operators (non-QRIS-corridor guests [13][15]), Indonesian digital-product sellers (Etsy/Gumroad refugees), freelancer communities (direct-client billers).
- Content/SEO in Bahasa: "terima pembayaran dari luar negeri tanpa PayPal", "Stripe Indonesia invite-only alternatif" — problem-aware search demand.
- WhatsApp-native virality: every payment page footer = "Buat link pembayaranmu — gratis"; printable QR for physical merchants.
- Partnerships (roadmap): licensed PJP/off-ramp partner, CKB/Fiber ecosystem co-marketing, creator-platform integrations (link-in-bio tools).

### 5.4 GTM + roadmap
- **Hackathon (Dec 2026):** testnet MVP, real Fiber demo, business pack, video.
- **Q1 2027:** mainnet pilot with 20–50 Bali/digital sellers (concierge onboarding), RUSD + CKB, self-custody withdraw.
- **Q2 2027:** licensed IDR off-ramp partner; split payments; API for platforms; Lightning-interop exploration via RGB++ path [25].
- **Q3–Q4 2027:** SEA expansion (PH/VN corridors share the same pain: Chainalysis top-10 adoption [21]), agent-commerce link type (pay-per-API-call for AI agents — FiberAgentPay direction [24]), seek post-hackathon team/support per CKBoost path.

### 5.5 Judging map (9 criteria)
Functional completeness → full loop create→pay→settle→unlock→withdraw. UX/user-friendliness → QRIS-familiar scan flow, ID/EN, no node jargon. Fiber/CKB relevance → real channels, RUSD/CKB multi-asset, preimage-gated delivery. Technical soundness → own LSP node, invoice lifecycle, failure states. Market viability → §1/§5.1 with cited sources. Documentation → this pack + technical breakdown + honest mock labels. Practical usefulness → solves a >7%-fee, multi-day problem today. Further development → §5.4 roadmap with partner/licensing path.

---

## 6. Risks & mitigations

| Risk | Severity | Mitigation |
|---|---|---|
| Regulation: crypto not a legal domestic payment method; PJP licensing needed for IDR fiat leg [21][23] | High | Position as cross-border digital-export settlement; non-custodial design; licensed off-ramp partner before mainnet IDR payouts; testnet-only hackathon demo with clear labeling. |
| Payer friction: buyers lack Fiber wallets/balance | High | In-page WASM wallet (fiber-js pattern [28]); demo faucet funding; production top-up partners; Lightning-interop roadmap [25]; target crypto-comfortable early segments (freelancers, digital sellers, Bali expat-serving merchants). |
| RUSD liquidity/peg confidence vs USDT/USDC | Medium | Demo on testnet RUSD/CKB; production: multi-asset channels (CKB + RUSD + future bridged stables), transparent reserve/peg explainer, instant swap-out option. |
| QRIS corridors expand (AU/US bilateral links) | Medium | Moats beyond corridor access: USD-stable settlement, instant weekend finality, programmable delivery, micropayments, no-bank-account receiving [19]. |
| LSP liquidity/ops (inbound capacity for new sellers) | Medium | Own funded node; JIT capacity pattern proven by Fiber LSP Kit [32]; capacity dashboard + alerts; channel-close runbook. |
| Solo-team execution in 2 weeks | Medium | Scope discipline: §4.3 screens only; reuse fiber-js/Checkout patterns [28]; video + docs budgeted from day 1. |

---

## 7. Naming

- **Nyebrang (recommended)** — colloquial Indonesian for "crossing over"; instantly tells the cross-border story to Indonesian sellers, short, memorable, verb-like ("nyebrangin pembayaranmu"). Preliminary web check (1 Dec 2026) found no payment/crypto product of this name (nearest: "Nyebar", an unrelated event-ticketing tool). Trademark/domain clearance still required before commercial launch.
- **ArusLink** — "arus" (flow/current) + link; descriptive but generic; near-names exist (ARpay/Arunipay PPOB apps).
- **SeberangPay** — clear but long; "seberang" (across) is descriptive and likely crowded in remittance branding.
- Rejected: KilatPay/Kilat (existing Indonesian creator platform Kilat + BayarKilat [33][34]); SelaPay (SELA token platform + PaySela exist).

---

## 8. Sources

[1] SeaPRwire, "Indonesia's QRIS Boom…" (Bank Indonesia Dec 2025 Board of Governors figures: ~13.66B txns, ~59M users, ~42M merchants) — https://newsroom.seaprwire.com/press-releases/finance/indonesias-qris-boom-one-bank-figure-says-13-66-billion-payments-a-trade-brief-says-2-5-billion/
[2] JIDMIS (2026), QRIS growth table 2023–2025 citing Bank Indonesia (2024: 6.24B txns, Rp659.93T; H1 2025 Rp579T, >57M users, 39.3M merchants) — https://www.jidmis.org/index.php/jidmis/article/download/5221/2255/12507
[3] SEA Weekly (2 Nov 2026), QRIS MDR schedule from 1 Oct 2026 (0% ≤Rp100k regular / ≤Rp500k micro; 0.7%/0.3% above; avg ticket Rp67–97k) — https://seaweekly.com/posts/2026-11-02-how-indonesia-qris-merchant-fees-change-the-cash-small-shops-keep/
[4] SeaPRwire, "Indonesia's QRIS Zero-Fee Band…" (MDR + T+1/weekend settlement, Rp10M Friday→Monday worked example) — https://newsroom.seaprwire.com/press-releases/finance/indonesias-qris-zero-fee-band-now-covers-every-merchant-category/
[5] Unlimit, "QRIS for Business" (Xendit T+1 settlement; MDR) + Startupik gateway comparison (Midtrans/Xendit/DOKU fees, card T+5) — https://www.unlimit.com/blog/payments/qris-for-business/ · https://startupik.com/payment-gateway-for-startups-in-indonesia/
[6] Research Frontiers (2026), Digital Payments & Financial Inclusion in Indonesia 2020–2025 (BI merchant series to 42.75M in 2025; inclusion 75.02%) — https://researchfrontiers.id/profixa/article/download/295/296
[7] Business Indonesia, "Indonesia's Digital Economy Still on Growth Track" (e-Conomy SEA 2024: US$90B GMV, e-commerce US$65B) — https://business-indonesia.org/news/indonesia-s-digital-economy-still-on-growth-track
[8] Indonesiana (2025 e-Conomy synthesis: digital payments GTV ~US$404B in 2024) — https://www.indonesiana.id/read/193544/a-digital-tsunami-is-indonesia-going-to-surf-or-drown
[9] Campaign Indonesia / Digital 2027 report summary (World Bank: 52.4% account ownership 15+, 5.9% credit cards) — https://www.campaignindonesia.id/en/article/belanja-online-sudah-jadi-kebiasaan-tetapi-porsinya-baru-88-persen/1974389
[10] OneSol, "Stripe Indonesia, PayPal, QRIS: How to Sell Online in Indonesia" (Stripe invite-only; PayPal 4.40% + 3.0% conversion; US$20 sale >7% loss) — https://onesol.io/blog/sell-online-in-indonesia
[11] RemoGrid (28 Oct 2026), freelance payment rails compared (PayPal ~US$35–50/US$1,000; Payoneer ~US$20–35; SWIFT US$40–60, 3–7 days) — https://www.remogrid.com/blog/online-income/best-payment-methods-for-indonesian-freelancers-2026
[12] Nicecoder (Oct 2026), USD→IDR published costs (Wise ~0.4%; PayPal 3.0%; Payoneer 1.2–4%) — https://www.nicecoder.com/blog/usd-income-local-currency-fees/
[13] SimplyIndonesia (checked 4 Nov 2026), QRIS Cross-Border corridors (MY/TH/SG/CN live; AU/US/UK/EU not in link; Rp10M cap) — https://simplyindonesia.com/indonesia/practical/can-tourists-use-qris-in-indonesia/
[14] Bank Mandiri, QRIS Cross-Border guide (TH/MY/SG/JP/KR/CN; Rp10M limits) — https://www.bankmandiri.co.id/en/web/guest/livin/edukasi/cara-menggunakan-qr-bayar-antar-negara?p_p_id=Mandiri_Search_Portlet_INSTANCE_4SvAROe7pol6&
[15] Geonet / Bali Government Tourism Office 2024 arrivals (6.33M foreign visitors; Australia 1,544,141 = 24.38%; USA 261,863) — https://geonet.properties/news/bali-breaks-records-highest-tourist-numbers-in-history
[16] World Bank WDI via FinObservatory (Indonesia personal remittances received US$16.04B, 2024) — https://finobservatory.org/remittances
[17] FinStatGlobe (World Bank WDI BX.TRF.PWKR.CD.DT: US$16B in 2024, +10.9% YoY) — https://data.finstatglobe.com/indonesia/remittance-inflow-statistics
[18] STIH Awang Long journal (2025), Indonesian migrant remittance costs 4–9% (World Bank 2023) vs <3% target — http://ejournal.stih-awanglong.ac.id/index.php/awl/article/download/1895/1060
[19] Finantrix (World Bank Global Findex 2025: Indonesia 56.3% account ownership 2024; ~92.2M without account) — https://www.finantrix.com/articles/account-ownership-global
[20] FinObservatory, Indonesia Financial Inclusion (Findex 2025 series) — https://www.finobservatory.org/inclusion/IDN
[21] CoinShares, "Southeast Asia's stablecoin race" (Chainalysis 2025: Indonesia #7; IDR-hedge driver; 0.21% tax; not legal payment method) — https://coinshares.com/insights/the-node/inside-the-race-to-win-southeast-asia-s-stablecoin-transformation/
[22] Fystack (2026), Stablecoin Adoption in Southeast Asia (Indonesia ~US$12.3B 2025, +340% YoY; SG–ID corridor ~US$45B — industry estimates) — https://fystack.io/blog/stablecoin-adoption-in-southeast-asia-2026-vietnam-thailand-indonesia-philippines
[23] Spark Money, stablecoin corridors (OJK oversight from Jan 2025, Regulation 27/2024) + CoinLaw (BI national stablecoin/digital rupiah) — https://www.spark.money/research/stablecoin-southeast-asia-corridor-growth · https://coinlaw.io/indonesia-stablecoin-digital-rupiah-bonds/
[24] Fiber Network docs, "What is Fiber Network?" (published 16 Nov 2026; channel model, CKB Script composability, showcase: Checkout, Link, L402, Audio Player, Fiber402) — https://www.fiber.world/docs
[25] Cointeeth, "Implementation of CKB Stablecoin Payment" (Fiber multi-asset: CKB, BTC, RGB++ stables incl. RUSD; Lightning interop) — https://www.cointeeth.com/news/implementation-of-ckb-stablecoin-payment
[26] Cointeeth, Stable++ interpretation (RUSD over-collateralized by BTC/CKB) — https://www.cointeeth.com/news/interpretation-of-stable-rgb-layer-s-first-stablecoin-protocol-officially-launched
[27] Blockworks Intel, Understanding RGB++ (isomorphic binding, Leap, RUSD) — https://app.blockworks.com/ai/share/understanding-rgb-6c81275f-260f-4bc1-a04d-d828c6134a7d
[28] Nervos Talk, fiber-checkout Spark completion report (React component, CKB/RUSD/SEAL, testnet-verified end-to-end payment) — https://talk.nervos.org/t/spark-program-fiber-checkout-a-stripe-style-react-payment-library-for-fiber-network/10045/15
[29] Fiber Pulse 03 (Checkout published; Fiber Link testing; Audio Player WASM/passkey) — https://www.fiber.world/blog/pulse/issue-03
[30] Nervos Talk, Fiber Link delivery report (community tipping, hosted hub + internal ledger) — https://talk.nervos.org/t/dis-fiber-link-a-ckb-fiber-based-pay-layer-tipping-micropayments-for-communities/9845?page=2
[31] Fiber docs showcase summary (Fiber Link = tipping/micropayments in community platforms) — https://www.fiber.world/docs
[32] Nervos Talk, "Gone in 60ms" results (66 projects; Clasp overall; FiberNuts/Fiber LSP Kit/Fiber Paid HTTP Cat. 3; FiberGate shortlisted) — https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671
[33] Kilat on Product Hunt (creator storefront; Mayar QRIS local + own Stripe abroad; 4% free / US$15 PRO) — https://www.producthunt.com/p/kilat/kilat
[34] Kilat for UMKM (store link, QRIS via Mayar, printed QR) — https://kilat.bio/for-umkm
[35] BTCPay Server (Wikipedia summary: open-source, self-hosted, non-custodial, Lightning + on-chain, no processing fee beyond network) — https://en.wikipedia.org/wiki/BTCPay_Server
[36] BTCPay Server Blog, merchant-events case study (per-merchant stores, hosted deployment ~US$15/mo) — https://blog.btcpayserver.org/case-study-technical-prism-sideshift/?ref=nobsbitcoin.com
[37] The Bitcoin Transition, "Lightning for Business" (self-hosted server, Lightning Address/LNURL-pay static identifier, invoice API levels) — https://thebitcointransition.org/blog/lightning-for-business

*Research note: one initial search (UMKM headline count) failed at the tool level and was not retried per system instruction; UMKM scale is instead evidenced by Bank Indonesia's QRIS merchant series (42.75M merchants, ~90–97% MSME [1][6]), which is the operationally relevant denominator for payment products. All estimates are labeled as estimates with assumptions stated.*
