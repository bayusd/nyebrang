# Nyebrang — business package

**Fiber Network Product Hackathon (Nervos CKB / CKBoost) · Submission deadline 18 Dec 2026, 23:59 UTC**
**Team:** Jabrik78 (solo) · **Status:** CKB testnet demo with our own Fiber LSP node; mainnet pilot and licensed rupiah off-ramp are roadmap items and are labelled as such throughout.

Nyebrang is Indonesian for "crossing over." In product terms: *nyebrangin pembayaranmu* — "cross your payment over." This document is the submission business package: project summary, market research, audience and sizing, competitive landscape, product and Fiber rationale, business model, product–market fit argument, acquisition and go-to-market, technical breakdown, roadmap, risks, and a map to the nine judging criteria. Every statistic is cited; every estimate is labelled **Estimate** with its assumptions shown so judges can stress-test the math. Full sources are listed at the end. Indonesian terms are explained on first use: *UMKM* = micro, small and medium enterprises (MSMEs); *QRIS* = Indonesia's national QR payment standard, run by Bank Indonesia (the central bank); *rupiah / IDR / Rp* = Indonesian currency; *warung* = small neighbourhood shop/eatery.

---

## Project summary (submission form — 217 words)

> Nyebrang is a payment-link and QR product that lets Indonesian micro-sellers get paid from abroad in seconds, settled on Fiber Network payment channels on Nervos CKB. A digital-goods seller, freelancer, or Bali tourism merchant creates a link in under a minute, shares it on WhatsApp or Instagram, and a buyer anywhere in the world pays from a Fiber wallet or an in-page browser wallet. The seller sees final settlement immediately — not a pending balance — in dollar-stable value in production (RUSD, an RGB++ stablecoin on CKB; the hackathon demo settles testnet CKB) with rupiah reference pricing, and digital delivery unlocks automatically on payment proof.
>
> Indonesia already scans to pay: QRIS reaches about 42.75 million merchants. But QRIS Cross-Border covers only six corridors, excluding Australia, the United States and Europe; Stripe is invite-only in Indonesia; and PayPal can cost over 7% on a small cross-border sale with multi-day payout. Nyebrang targets that gap. Fiber channels make US$0.10–20 tickets viable with near-zero marginal fees, instant finality including weekends, multi-asset settlement, and hold-invoice pay-to-unlock delivery that card rails cannot offer.
>
> The hackathon demo runs our own Fiber LSP node on CKB testnet with a hosted seller and payer experience. Rupiah bank off-ramp and buyer fiat top-up are clearly labelled partner roadmap items, not demo claims.

---

## Executive summary

Indonesia has already learned to scan-to-pay. Bank Indonesia reported roughly 42.75 million QRIS merchants and about 59 million users in 2025, with transaction volume in the billions [1][6]. That behaviour is our distribution tailwind — and also the reason we do **not** position Nyebrang as a domestic QR replacement. Since 1 October 2026, QRIS merchant fees are 0% up to Rp100,000 for regular merchants and 0% up to Rp500,000 for micro merchants [3][4]. No venture-backed rail wins a price war against a state-run 0% band on a Rp50,000 warung sale, and we say so plainly.

Nyebrang wins where QRIS stops. QRIS Cross-Border links only six corridors — Malaysia, Thailand, Singapore, Japan, South Korea and China, capped at Rp10 million per transaction [13][14]. Australia, the United States, the United Kingdom, the EU and India are outside the link, yet Australia alone supplied 1,544,141 Bali arrivals in 2024 (24.38% share) and the USA supplied 261,863 [15]. Stripe is invite-only in Indonesia [10]. PayPal's international commercial pricing (4.40% plus fixed fee, plus 3.0% currency-conversion markup) can take more than 7% from a US$20 overseas sale before it reaches a rupiah account [10], and independent comparisons put PayPal at roughly US$35–50 per US$1,000 received, versus Payoneer at US$20–35 and SWIFT at US$40–60 over 3–7 business days [11][12]. Domestic gateways settle QRIS at T+1 business day at best and cards as late as T+5 [4][5] — nothing settles finally on a Sunday.

Nyebrang closes that specific gap with one link. A seller creates a payment link/QR, shares it on WhatsApp or Instagram, and a buyer abroad pays over a Fiber payment channel. Settlement is final in seconds, denominated in RUSD (a dollar stablecoin on CKB via RGB++) with an IDR reference price, and digital goods unlock automatically when payment proof arrives. Our business model is a 1.0% take rate plus a US$5/month Pro tier — deliberately modest unit economics (Section 6) that only work because payment channels make the marginal cost of a US$1 payment close to zero. Our beachhead is narrow and provable: Bali tourism micro-merchants serving non-QRIS-corridor guests, Indonesian digital-goods sellers, and freelancers billing overseas clients directly. The hackathon demo proves the full loop — create, pay, settle, unlock, withdraw — on CKB testnet with our own LSP node. Licensed IDR off-ramp, buyer fiat top-up, multi-hop self-custodial receiving and Lightning interoperability are sequenced roadmap steps with named partners and licensing gates, not present-day claims.

---

## 1. The problem, with evidence

### 1.1 Domestic payments work; cross-border micro-payments do not

Indonesia's digital economy reached US$90 billion GMV in 2024 (+13% year on year), the largest in Southeast Asia, with e-commerce at US$65 billion [7] and digital-payments gross transaction value around US$404 billion in 2024 [8]. QRIS volume grew from about 2.14 billion transactions (Rp226 trillion) in 2023 to 6.24 billion (Rp659.93 trillion) in 2024 [2], and Bank Indonesia's 2025 figures point to roughly 13.66 billion transactions, ~59 million users and ~42 million merchants, about 90% of them MSMEs [1]. The average QRIS ticket is roughly Rp67,000–97,000 (about US$4–6) [3] — micro-ticket commerce is the norm, which is precisely where card fixed fees (e.g. US$0.30 plus a percentage) are punitive.

Three frictions remain for a micro-seller paid from abroad:

1. **Access.** Stripe is invite-only in Indonesia, so a seller cannot plan a business around it [10]. Card ownership is low (about 5.9% of adults hold a credit card) [9], and merchant card acceptance costs roughly 2.8–2.9% plus Rp2,000 [5].
2. **Cost.** PayPal international commercial payments cost 4.40% plus a fixed fee, plus 3.0% for currency conversion — over 7% all-in on a small sale [10]. On US$1,000, comparisons put PayPal at ~US$35–50, Payoneer at ~US$20–35 (2% FX markup plus withdrawal fee), and SWIFT at ~US$40–60 including US$15–35 in intermediary deductions [11][12]. Remittances into Indonesia totalled US$16.04 billion in 2024 (1.15% of GDP) [16][17], with sending costs of 4–9%, above the <3% global target [18]. Wise, at roughly 0.5–0.9% total cost [12], is the honest low-cost benchmark for banked users — Nyebrang must beat it on speed, access and programmability, not pretend it does not exist.
3. **Time and finality.** QRIS gives real-time *notification* but settlement typically lands T+1 business day, with weekend and holiday gaps; one worked example shows Rp10 million accumulated on Friday arriving Monday as Rp9,927,000 after MDR and a Rp3,000 payout charge [4][5]. Gateways add per-transaction processing fees on top, and cards settle as late as T+5 [5]. A seller who sells on Saturday waits until Monday or Tuesday to use the money — if the buyer could pay at all.

### 1.2 The corridor gap is measurable in Bali

QRIS Cross-Border covers Malaysia, Thailand, Singapore, Japan, South Korea and China [13][14]. Bali received 6.33 million foreign visitors in 2024 [15]. Australia was the largest source market (1,544,141 arrivals, 24.38%), followed by India, China, the UK, South Korea and the USA (261,863) [15]. In other words, the single largest group of Bali guests — Australians — cannot pay a Bali villa, driver, dive shop or café with their home QR app, and neither can Americans, Britons, Europeans or Indians. They fall back to cash, cards (where accepted), or platform intermediation (OTAs and marketplaces that take a commission for solving payments as a side effect). A direct payment link that settles instantly in dollar-stable value attacks both the fee and the dependency.

### 1.3 The inclusion gap favours a phone-first receiving rail

World Bank Global Findex 2025 data put Indonesian adult account ownership at 56.3% in 2024 — about 92.2 million adults without an account [19][20]. OJK/BPS (OJK is Indonesia's Financial Services Authority; BPS is Statistics Indonesia) put the financial-inclusion index at 75.02% in 2024 [6][20]. A receiving product that needs only a phone, an email/passkey login and a shareable link — with licensed cash-out partners as the bridge to rupiah — fits sellers whom bank-account-first rails serve poorly. Indonesia also ranks #7 worldwide on Chainalysis's 2025 Global Crypto Adoption Index (about 15 million crypto users, ~5.5% of population) [21][22], and Indonesian stablecoin transaction volume grew about 340% year on year to roughly US$12.3 billion in 2025, driven by rupiah-hedging and cross-border activity (industry estimate) [22]. Sellers already understand dollar-stable value as a hedge; Nyebrang gives that behaviour a commerce surface.

### 1.4 What "good" looks like for the seller

Our product–market-fit test, stated as a falsifiable claim: **a seller keeps at least 99% of a cross-border sale and sees finally settled funds in under 10 seconds, on a Sunday, from a buyer in Sydney or Ohio.** Today that sentence is false on every rail: QRIS has no corridor, PayPal fails on cost and delay, cards fail on access and fixed fees, and SWIFT fails on all three. Section 7 develops this into wedge, beachhead and expansion logic.

---

## 2. Target audience: three segments, sized

Nyebrang serves Indonesian micro-sellers who already earn, or are actively trying to earn, from abroad. We deliberately exclude two tempting audiences: domestic-only warung retail (served well by QRIS at 0% MDR [3]) and large exporters (served by banks and Wise). The three launch segments below share one trait: the buyer is outside QRIS corridors or pays in dollars, and the ticket is small enough that fixed fees and multi-day float destroy margin.

### 2.1 Digital-goods sellers and creators

**Who:** sellers of e-books, presets, templates, courses, coaching, game items and digital services via Instagram, TikTok, WhatsApp and link-in-bio pages, selling to diaspora and foreign buyers. Their current stack is typically a local gateway for domestic buyers plus PayPal (or a marketplace that withholds 10–30%) for foreign buyers — two checkouts, two fee schedules, manual WhatsApp fulfilment.

**Size (sourced anchors):** Indonesia's creative-economy workforce reached about 27.40 million people in 2025 (18.70% of the national workforce), up from 26.48 million in 2024 [38]. Meltwater's 2025 Digital Report, via Marketing-Interactive, counts about 143 million Indonesians active on social media and an estimated 12 million local creators producing up to one million pieces of content per month [39]. The monetised floor is smaller and more useful for planning: more than 180,000 Indonesian creators had at least one YouTube Partner Program payout in 12 months (Oxford Economics / YouTube Indonesia Impact Report, 2024) [40].

**Estimate — early addressable subset:** if 5–10% of those 180,000+ proven monetised creators sell digital goods or services directly (rather than only via ad revenue), the early creator-seller pool is roughly **9,000–18,000 sellers**. This is an assumption to validate in the pilot, not a census. The broader 12-million creator figure [39] is the expansion pool as direct-selling behaviour spreads, not a Year-1 target.

**Why they switch:** one global link replaces the local-gateway-plus-PayPal stitch; auto-delivery (file/course/code unlock on payment) removes manual fulfilment; USD-stable settlement hedges rupiah depreciation, a documented Indonesian stablecoin driver [21]; sub-$1 tickets (tips, single presets, pay-per-article) become viable.

### 2.2 Freelancers billing overseas clients directly

**Who:** designers, developers, virtual assistants, translators, editors and consultants with direct foreign clients (not only platform-mediated work). Their pain is invoice payment: PayPal fees, Payoneer FX markup, or SWIFT delays and intermediary clips [11][12].

**Size (sourced anchors):** definitions of "freelancer" in Indonesian statistics vary widely, so we use the conservative platform-worker series: INDEF's analysis of BPS Sakernas data puts platform gig workers at about 4.3 million in 2024, up from about 2.2 million in 2019, within a much larger solo self-employed population of about 31.5 million (20.7% of the labour force) [43]. We do **not** claim the 31.5 million as our market; most solo self-employment is domestic and offline.

**Estimate — early addressable subset:** if 1–2% of the 4.3 million platform/gig workers bill at least one overseas client directly each month, the pool is roughly **43,000–86,000 freelancers**. Again, an assumption for pilot validation. Even the low end dwarfs our Year-1 SOM of 2,000 active sellers (Section 3), which is the point: we need a tiny conversion rate in a real pool, not heroic market creation.

**Why they switch:** a professional invoice link with amount, description and expiry bound to a payment hash (reconcilable, unlike a bare wallet address); settlement in seconds instead of 1–5 business days [11]; ~1% cost versus >7% PayPal all-in on small invoices [10]; no bank account required to *receive* (relevant given 56.3% account ownership [19]).

### 2.3 Bali (and Yogyakarta) tourism micro-merchants

**Who:** villas and homestays taking direct bookings, tour and dive operators, private drivers, surf schools, cafés and experience hosts whose guests come from Australia, the US, Europe and India — outside QRIS corridors [13][15]. Their current options are cash, card terminals (where they can get them), bank transfer with proof-of-payment screenshots over WhatsApp, or OTA/platform commissions.

**Size (sourced anchors):** Bali recorded 12,227 registered tourism-accommodation businesses in 2024, rising to 17,543 in 2025 when villas are included (1,694 star-rated hotels, 2,221 non-star hotels, 5,594 homestays, 7,610 villas, 424 serviced apartments) [41]. A tourism-statistics synthesis reports the same 2025 official accommodation total of 9,509 excluding villas, with 7,610 licensed villa businesses counted separately [42]. Bali received 6.33 million foreign visitors in 2024 [15] and 6,948,754 in 2025 [42].

**Estimate — early addressable subset:** accommodation alone gives roughly **12,000–17,500 businesses**. Adding non-accommodation tourism micro-merchants (drivers, tours, rentals, cafés) at a conservative 0.5×–1.0× the accommodation count gives a Bali addressable pool of roughly **18,000–35,000 merchants**. The multiplier is an assumption; the accommodation base is sourced. Yogyakarta and other destinations are expansion, not counted here.

**Why they switch:** a printable static QR plus a shareable deposit link ("pay 30% to confirm your villa") that an Australian guest can actually pay; instant finality removes the "screenshot or it didn't happen" dispute; dollar-stable settlement matches how tourism prices are already quoted; weekend settlement matches weekend arrivals.

### 2.4 Secondary audience (not the wedge)

Domestic UMKM can use the same link/QR in-store and on WhatsApp and will value instant Sunday settlement and programmable receipts. We welcome them, but we do not lead with them: QRIS at 0% MDR under Rp100,000/Rp500,000 [3] is the right tool for a domestic Rp50,000 sale, and pretending otherwise would destroy credibility with Indonesian VC advisors who know QRIS economics firsthand. Remittance-adjacent family sellers (e.g. a home baker paid by a relative abroad) are a natural spillover of the freelancer wedge, given US$16.04 billion in remittance inflows [16], but we do not position Nyebrang as a remittance product.

---

## 3. Market sizing: TAM / SAM / SOM with the math shown

We size in **payment volume** first, then apply our 1.0% take rate to get a revenue pool. All forward figures are estimates; anchors are cited.

### 3.1 TAM — the ocean we swim in (context, not target)

- Indonesia digital-payments GTV: ~US$404 billion in 2024 [8].
- Personal remittances received: US$16.04 billion in 2024 [16][17].
- Digital economy GMV: US$90 billion in 2024; e-commerce US$65 billion [7].

**TAM (volume) ≈ US$404 billion/year** in digital payments, plus a US$16 billion remittance inflow pool adjacent to our freelancer segment. At a purely illustrative 1% take rate, the total revenue pool would be ~US$4 billion — we cite this only to show the rail is large; Nyebrang targets a thin cross-border slice of it. Any pitch that claims the full TAM as addressable should be discounted, including ours if we ever make that claim. We do not.

### 3.2 SAM — cross-border micro-commerce we can actually serve

Top-down build, two components (assumptions labelled):

| Component | Anchor (sourced) | Assumption (**Estimate**) | Volume |
|---|---|---|---|
| Cross-border / digital-export micro-sales | E-commerce GMV US$65B, 2024 [7] | 2% is cross-border or digital-export micro-sales addressable by link/QR (sensitivity: 1% → US$0.65B; 3% → US$1.95B) | **US$1.30B** |
| Bali tourism micro-merchant foreign spending | 6.33M foreign arrivals, 2024 [15] | US$120 per visitor spent with micro-merchants via link/QR-addressable channels (direct villa deposits, tours, drivers, experiences; excludes OTA-prepaid and large-hotel spend) | **US$0.76B** |
| **SAM volume** | | | **≈ US$2.06B/year** |

Sanity checks: (a) SAM (US$2.06B) sits well below Indonesian stablecoin transaction volume of ~US$12.3 billion in 2025 [22], so the flow magnitude already exists on-chain; (b) SAM is about 0.5% of digital-payments GTV [8], consistent with a niche cross-border slice rather than a mass-market claim; (c) using 2025 arrivals (6,948,754 [42]) instead of 2024 would raise the tourism component to ~US$0.83B — we keep the 2024 anchor for conservatism.

**SAM revenue pool at 1.0% take rate ≈ US$20.6 million/year** (range US$14–27 million across the 1–3% e-commerce sensitivity). Pro subscriptions and future off-ramp FX share are upside on top of this pool, not required for the core case.

### 3.3 SOM — what we aim to capture (deliberately modest)

Bottom-up, seller-count driven (**Estimate** throughout; average volume per seller is the key assumption to validate in the pilot):

| | Active sellers | Avg. volume / seller / month | Annual volume | Take-rate revenue (1%) | Pro revenue* | **Total revenue** |
|---|---|---|---|---|---|---|
| **Year 1** | 2,000 | US$250 | US$6.0M | US$60,000 | US$12,000 | **≈ US$72,000** |
| **Year 2** | 15,000 | US$250 | US$45.0M | US$450,000 | US$135,000 | **≈ US$585,000** |

\* Pro assumptions (**Estimate**): Year 1, 10% of sellers on Pro at US$5/month (200 × US$5 × 12 = US$12,000); Year 2, 15% on Pro (2,250 × US$5 × 12 = US$135,000). Off-ramp FX share excluded (partner-dependent).

Context: Year-1 SOM volume (US$6M) is about 0.3% of SAM volume — 2,000 sellers out of addressable pools totalling tens of thousands (Section 2). Year-2 SOM is about 2.2% of SAM. These are credibility-first numbers for VC advisors: the business becomes interesting at tens of thousands of sellers, and Section 6 shows the cost structure that keeps it alive on the way there. If average seller volume proves to be US$500/month rather than US$250 (plausible for Bali villas taking deposits), revenue doubles at the same seller count — we treat that as upside, not base case.

---

## 4. Competitive landscape

| Player | What the seller gets | Cost to seller | Settlement | Cross-border reach | Gap Nyebrang exploits |
|---|---|---|---|---|---|
| **QRIS Cross-Border** | National QR standard; guest pays with home-country QR app | 0% ≤Rp100k regular / ≤Rp500k micro; 0.7%/0.3% above (domestic MDR schedule) [3][4] | Notification real-time; funds typically T+1 business day [4][5] | 6 corridors only (MY, TH, SG, JP, KR, CN); Rp10M cap [13][14] | Australia/US/EU/India guests cannot pay [15]; no USD-stable settlement; no programmable delivery; weekend float |
| **PayPal** | Global checkout + invoicing | 4.40% + fixed fee + 3.0% conversion; >7% all-in on US$20 sale [10]; ~US$35–50 per US$1,000 [11] | 1–5 business days to IDR account [11] | Global | Cost on micro-tickets; payout delay; account holds are a known seller complaint pattern (qualitative) |
| **Stripe** | Best-in-class developer payments | ~2.9% + fixed where available (general card economics [5]) | T+2–T+5 typical for cards [5] | Global where available | **Invite-only in Indonesia** [10] — sellers cannot plan on it; card fixed fees kill sub-$5 tickets |
| **Midtrans / Xendit / DOKU** | Full Indonesian stack: QRIS, virtual accounts, e-wallets, cards, payment links | QRIS 0.7% above Rp100k plus processing fees (e.g. ~IDR 4,000 VA pricing); cards ~2.8–2.9% + Rp2,000 [5] | QRIS T+1; cards to T+5 [5] | Primarily domestic; cross-border via cards | Licensed and trusted domestically — we do not attack that. Gap: no USD-stable instant settlement, card economics for foreign buyers, payout delays |
| **Wise / Payoneer** (benchmark) | Low-cost FX + multi-currency receiving | Wise ~0.5–0.9% total [12]; Payoneer ~US$20–35 per US$1,000 [11] | 1–5 business days [11] | Global, banked users | Honest FX benchmark. Gap: requires banked onboarding; no instant finality, no micropayments, no pay-to-unlock delivery, no shareable commerce link/QR |
| **Lightning tools (BTCPay Server etc.)** | Free, self-hosted, non-custodial Bitcoin/Lightning processor; invoices, POS, plugins [35][36]; Lightning Address/LNURL-pay gives static `name@domain` identifiers [37] | No processing fee beyond network fees [35] | Instant (channel) | Global, BTC-denominated | Proves non-custodial channel commerce works. Gap for our sellers: self-hosting friction, BTC volatility (sellers price in USD/IDR), no Indonesian onboarding/off-ramp story. Nyebrang is hosted-with-export, USD-stable, Bahasa-first |
| **Fiber Checkout** | Stripe-style React/Next.js component: invoice + QR + status polling; CKB/RUSD/SEAL; testnet-verified [28][29] | Component, not a seller product | Instant (channel) | Fiber network | Generic dev component is **taken** — we do not clone it. Nyebrang is the end-user seller product (storefront, links, delivery unlock, dashboard) built on the same primitives |
| **Fiber Link** | Tipping/micropayment layer for communities (Discourse-first), hosted hub + internal ledger [30][31] | Community tipping | Instant (channel) | Fiber network | Pure creator-tipping is **taken**. Tipping is a link type in Nyebrang, not the headline |
| **Nyebrang** | Payment links/QR + storefront + auto-delivery + dashboard; IDR display, RUSD settlement | **1.0%** (Pro US$5/mo optional) | **Seconds, final, including weekends** | **Any Fiber payer worldwide; browser-wallet payer in demo** | — (risks in Section 11: payer onboarding, RUSD liquidity, licensing path) |

Two adjacent validations deserve emphasis. First, Indonesian creator-storefront platforms such as Kilat (paid via Mayar for QRIS/e-wallets/virtual accounts locally, or the seller's own Stripe abroad; 4% free-tier fee, US$15/month PRO) [33][34] prove sellers want link-based storefronts — and their split-rail awkwardness (Mayar local + bring-your-own-Stripe foreign) is exactly the seam Nyebrang closes with one global link. Second, the previous Fiber hackathon ("Gone in 60ms," 66 projects) rewarded closed-loop, demonstrable products that hide node complexity (overall winner Clasp; FiberNuts, Fiber LSP Kit and Fiber Paid HTTP in the merchant/LSP category) [32]. Nyebrang follows that lesson: email/passkey onboarding, no node jargon in the seller UI, and LSP/liquidity treated as our operational layer rather than the product itself. Infrastructure-only entries are ineligible in this hackathon; Nyebrang is a consumer product with a business package, which is the eligible shape.

---

## 5. Product and why Fiber

### 5.1 The product in one loop

1. **Create.** Seller signs up with email/passkey (no seed phrase shown; CKB account abstracted), creates a storefront, and creates a payment link: amount or open amount, title, optional digital delivery (file/link/code), expiry, stock limit. They receive `nyebrang.link/<seller>/<slug>` plus a QR (dynamic per-link QR and a printable static store QR, following the Lightning Address lesson that a permanent identifier mints fresh invoices per payment [37]).
2. **Share.** One-tap share text in Indonesian and English for WhatsApp/Instagram; printable QR for physical merchants.
3. **Pay.** Buyer opens the link (no account needed to view), sees price in USD with local-currency estimate, and pays by scanning with a Fiber wallet or using the in-page browser wallet (fiber-js WASM node; Section 10).
4. **Settle and unlock.** Seller dashboard flips to **Settled** (not "pending") in seconds, showing RUSD amount with IDR reference price. If digital delivery is attached, the download/unlock appears immediately, gated on payment proof. Failure states are handled honestly: expired invoice → regenerate (live in demo); insufficient inbound capacity → retry via LSP path and under/overpay → partial-credit messaging are roadmap UX (Section 10.3).
5. **Use the money.** Seller keeps a USD-stable balance, spends onward over Fiber, withdraws to their own CKB wallet (live in demo), or off-ramps to IDR via licensed partners (roadmap, labelled).

Link types at launch: fixed-amount invoice, open-amount (tip jar / pay-what-you-want), deposit link (e.g. 30% villa deposit with hold-invoice semantics, Section 5.2), and digital-delivery link (pay-to-unlock). Pro adds custom branding/domain, split payments (e.g. 90/10 creator collaborations), auto-delivery library and accounting export.

### 5.2 Why Fiber specifically — four mechanisms, not slogans

**Channel mechanics.** Fiber locks assets on CKB when a channel opens and returns to L1 only on close or dispute; each payment inside the channel is an off-chain signed state update — instant, with near-zero marginal fee and no per-payment L1 fee or confirmation wait [24]. One channel open amortises thousands of payments. This is the only cost structure under which a 1% take rate on a US$1 payment survives: cards charge ~2.9% plus a fixed fee [5], and on-chain-per-payment would charge an L1 fee per coffee. Our spike proved the mechanics end-to-end on CKB Pudge testnet: direct invoice payments, hold invoices, keysend and multi-hop routing (B→A→C with a 0.1% forwarding fee) all settled (Section 10).

**Multi-asset channels and RGB++.** Fiber channels natively move CKB and RGB++ user-defined tokens, including RUSD, the Stable++ over-collateralised USD stablecoin on CKB/RGB++ [25][26][27]. Nyebrang prices in IDR/USD for comprehension and settles in RUSD for stability, in the same channel model [24][28]. CKB Script composability lets channel logic compose with programmable contracts [24], and RGB++ "Leap" provides a path to BTC Lightning interoperability [25][27] — relevant because Lightning is where global crypto-payer liquidity already lives (Section 9 roadmap).

**Hold invoices = pay-to-unlock without a trusted intermediary.** A hold invoice binds payment to a payment hash; funds arrive as *Received* with the TLC (time-locked contract) held, and settle only when the preimage is revealed. Nyebrang uses this as an escrow-lite primitive: digital delivery is released against payment proof, and for physical/tourism bookings the merchant can hold settlement until stock/availability is confirmed, with expiry refunding the payer. Our spike verified the full cycle (Open → Received → settle with preimage → Paid). Card rails cannot offer this without a platform holding funds; marketplaces charge 10–30% for the privilege.

**Micropayments.** With near-zero marginal channel fees, US$0.10–5 tickets — tips, single presets, pay-per-article, game items, per-minute coaching — clear profitably. The average QRIS ticket of Rp67,000–97,000 (~US$4–6) [3] shows Indonesian commerce already lives at this scale; card fixed fees are what exclude foreign buyers from it. The demo includes a micro-amount payment to prove the point live.

**Why now.** QRIS educated 42M+ merchants and ~60M users to scan-to-pay [1][6] — the behaviour exists and needs no teaching. The cross-border gap widens as tourism recovers (6.33M Bali arrivals in 2024 [15]; 6.95M in 2025 [42]) and the digital economy grows 13% [7]. Fiber mainnet, fiber-js WASM and Checkout-era tooling make a browser-only payer feasible [28][29]. OJK's January 2025 takeover of crypto oversight (Regulation 27/2024) gives a credible compliance path to describe to VC judges [23] (Section 11).

---

## 6. Business model and unit economics

### 6.1 Revenue lines

| Line | Price | Notes |
|---|---|---|
| **Take rate** | **1.0%** per successful payment | Seller keeps ~99%. Versus PayPal >7% all-in [10], cards ~2.9% + fixed [5], Kilat free tier 4% [33]. No fixed per-transaction fee — deliberate, to keep micropayments viable |
| **Pro tier** | **US$5/month** | Custom domain/branding, split payments, auto-delivery library, accounting export, priority support. Priced below Kilat PRO (US$15/month [33]) to match micro-seller willingness to pay |
| **IDR off-ramp FX share** (roadmap) | Partner-shared spread | Only via licensed partner (Section 11); excluded from SOM base case |
| **API / platform plan** (roadmap) | Usage-based | For creator platforms and link-in-bio tools embedding Nyebrang checkout |
| **LSP routing fees** (roadmap) | Network-standard (~0.1% forwarding observed in spike) | Incidental; not a core revenue claim |

### 6.2 Unit economics sketch (assumptions labelled)

Per active seller per month, base case (**Estimate**):

| Item | Value | Basis |
|---|---|---|
| Volume processed | US$250 | SOM assumption (Section 3.3); Bali deposit sellers likely higher, tip-jar sellers lower |
| Take-rate revenue | US$2.50 | 1.0% × US$250 |
| Pro revenue (amortised) | US$0.50 | 10% Pro penetration × US$5 (Year-1 assumption) |
| **Gross revenue / seller / month** | **US$3.00** | |
| Variable costs: routing/channel fees, price-feed, payment processing overhead | ~US$0.30 | **Estimate:** 0.1% forwarding fee observed in spike multi-hop test (0.007 CKB on 7 CKB) plus infra allocation; channel open/close L1 fees amortised over thousands of payments |
| Support & operations allocation | ~US$0.50 | **Estimate:** lean solo/small-team support, Bahasa-first help content deflecting tickets |
| **Contribution / seller / month** | **~US$2.20** | Before fixed costs and acquisition |

Fixed-cost sketch (**Estimate**): VPS hosting for LSP node + backend (small public-IP VPS, ~US$5–20/month at pilot scale; Section 10), domain/email/tooling (~US$30/month), and founder time. Cash fixed costs under ~US$100/month at pilot scale imply break-even at roughly **45 active sellers** on contribution alone — the business survives the pilot on cash costs, and the real constraint is founder time and liquidity management, not server bills. At Year-1 SOM (2,000 sellers), contribution ≈ US$4,400/month before salaries — a lean, fundable micro-business, not a fantasy unicorn. At Year-2 SOM (15,000 sellers, 15% Pro), revenue ≈ US$585,000/year (Section 3.3) supports a small team plus licensed-partner compliance costs. The model scales with corridor volume and seller volume per head, both of which are pilot-measurable within one quarter.

**Sensitivity (Estimate):** if average volume is US$100/month, contribution falls to ~US$0.80/seller and break-even rises to ~125 sellers — still pilot-viable. If volume is US$500/month, contribution rises to ~US$4.70/seller. The take rate could rise to 1.5% and remain far below PayPal [10], but we hold 1.0% as the trust-building launch price; pricing power is a post-PMF lever, not a launch assumption.

**Liquidity cost honesty:** running an LSP means locking CKB/RUSD in channels to provision seller inbound capacity. Testnet channel reserve is 100 CKB per side (99 commitment + 1 shutdown fee), and our LSP auto-accepted channels with 100 CKB of its own per inbound channel (Section 10). Mainnet float is working capital, not burn — recoverable on channel close — but it must be sized and disclosed. Pilot float for 20–50 sellers is modest; scale float is a treasury decision for the post-hackathon phase, potentially with Fiber-ecosystem LSP partnerships (Fiber LSP Kit patterns [32]).

---

## 7. Product–market fit argument

**Wedge.** "Get paid from abroad, settled in seconds, keep 99%, unlock delivery automatically." The wedge is a single sentence a seller can repeat on WhatsApp. It attacks a quantified pain (>7% PayPal cost [10]; six-corridor QRIS limit [13]; T+1–T+5 float [5]) with a quantified improvement (1% cost; <10-second finality; global reach). Wedges that require sellers to change buyer behaviour fail; ours requires only sharing a link in channels sellers already use (WhatsApp/Instagram), to buyers who already hold cards/stablecoins abroad.

**Beachhead.** Bali tourism micro-merchants serving Australian/US/European guests, plus digital-goods sellers with existing foreign demand. Rationale: (a) pain is acute and recurring (every direct booking, every preset sale); (b) sellers are geographically and socially clustered (Canggu/Ubud/Seminyak operator communities; Indonesian creator-seller groups), so concierge onboarding and word-of-mouth compound; (c) ticket sizes (US$20–500 deposits and digital products) make 1% economics work immediately, unlike US$1 tip jars which we treat as retention features; (d) success is observable: repeat links, repeat buyers, Sunday settlements.

**Evidence of demand shape (not yet PMF proof — we distinguish the two).** Kilat/Mayar's existence and pricing [33][34] prove sellers pay for link storefronts; its Mayar-plus-own-Stripe split proves the cross-border seam is unsolved. Indonesian stablecoin volume of ~US$12.3 billion [22] proves dollar-stable behaviour at scale. QRIS's 42.75M merchants [6] prove scan-to-pay behaviour. What remains unproven — and what the Q1 2027 pilot must measure — is conversion: will foreign buyers complete a Fiber payment at acceptable rates? Our PMF gates for the pilot (targets, labelled as such): ≥60% of shared links resulting in a completed payment within 7 days; ≥40% of pilot sellers creating a second link within 30 days; median settlement-to-dashboard time <10 seconds; buyer completion rate ≥50% from payment-page view. Missing these gates means payer friction (Section 11) needs the top-up/Lightning-interop roadmap accelerated before scale spend.

**Expansion.** From the beachhead, expansion follows the same rail: (1) freelancers (invoice links, recurring client billing); (2) domestic UMKM spillover (same QR, Sunday settlement); (3) API/embed for creator platforms; (4) agent-commerce link type (pay-per-API-call for AI agents, the FiberAgentPay direction [24]); (5) SEA corridors — Philippines and Vietnam share high crypto adoption (Chainalysis top-10 [21]) and the same Stripe/PayPal pain. Each step reuses the LSP, dashboard and delivery primitives; none requires a new product.

**Retention hooks.** USD-stable balance as rupiah hedge [21]; auto-delivery removing manual fulfilment; permanent storefront link/QR (printed QR in a villa lobby keeps working); split payments for collaborations; accounting export at tax time. Switching cost is the seller's printed QR, shared links and buyer familiarity — modest but real, and appropriate for micro-merchants.

---

## 8. User-acquisition strategy

Acquisition is community-led and concierge-first, because our sellers cluster and trust peer proof over ads. Paid acquisition is a later lever; at US$3.00 gross revenue per seller per month (Section 6), paid CAC must stay very low to work, and we show that math rather than hiding it.

### 8.1 Channels

1. **Bali tourism networks (beachhead channel).** Villa-management groups, dive/surf operator associations, driver communities and café clusters in Canggu, Seminyak, Ubud and Uluwatu. Tactic: concierge onboarding — we create the seller's first deposit link with them, print the QR, and sit (virtually) on the first live payment. One visible "Australian guest paid, settled in 4 seconds" moment in a WhatsApp group is worth more than any ad. Anchor pool: 12,000–17,500 Bali accommodation businesses [41][42] plus non-accommodation operators (Section 2.3).
2. **Digital-seller and creator communities.** Indonesian preset/template/course seller groups, Etsy/Gumroad-refugee discussions, and creator-economy communities around the 180,000+ monetised-creator floor [40]. Tactic: migration guides ("move your Gumroad link in 10 minutes"), side-by-side fee calculators (PayPal >7% [10] vs Nyebrang 1%), and auto-delivery demos.
3. **Freelancer communities.** Direct-client freelancer groups and platform-adjacent communities (design/dev/VA). Tactic: invoice-link templates, "get paid from Ohio on a Sunday" case content, and fee-comparison content anchored to published PayPal/Payoneer/SWIFT costs [11][12].
4. **Problem-aware search and content (Bahasa-first SEO).** Queries sellers already type: *"terima pembayaran dari luar negeri tanpa PayPal"* ("receive payments from abroad without PayPal"), *"alternatif Stripe Indonesia"* ("Stripe alternative Indonesia" — demand created by invite-only status [10]), *"cara terima pembayaran dari Australia"* ("how to receive payment from Australia"). Content answers the question fully, then offers the link tool. English mirrors target diaspora buyers and expat-serving merchants.
5. **Product-led virality.** Every payment page carries a footer: *"Buat link pembayaranmu — gratis"* ("Create your payment link — free"). Every receipt is shareable proof. Printable static QR turns physical premises into acquisition surfaces. Buyer-side: a foreign buyer who pays once learns the flow for the next Indonesian seller.
6. **Partnerships (roadmap-sequenced).** Licensed IDR off-ramp/PJP partner (also the compliance unlock, Section 11); CKB/Fiber ecosystem co-marketing; creator-platform and link-in-bio integrations; villa-management software (direct-booking deposits). Partnerships follow pilot proof; we do not claim them today.

### 8.2 CAC and LTV sketch (estimates, to be replaced by pilot data)

| Item | **Estimate** | Basis |
|---|---|---|
| Community/concierge CAC (cash) | US$0–5 per activated seller | Founder time + printing/QR materials; no ad spend. Time cost is real but not cash CAC |
| Content/SEO CAC (cash, amortised) | US$2–8 per activated seller | Content production amortised over 12 months of signups; assumption |
| Blended cash CAC target | **≤ US$10** | Gate: if blended CAC exceeds US$15, pause scale spend and fix conversion first |
| LTV (12-month, base case) | ~US$26 | Contribution US$2.20/month × 12 (Section 6), before churn; Pro sellers higher |
| LTV : CAC | ~2.6× at US$10 CAC; ~5× at US$5 CAC | Thin by SaaS standards — honest for micro-ticket payments; improves with seller volume growth and Pro penetration |

The implication is discipline: Nyebrang cannot buy growth with ads at micro-ticket economics. It must earn distribution through communities, product virality and partnerships — which is why the beachhead is clustered (Bali) rather than national. Pilot success metric: cost per *activated* seller (first settled payment), not cost per signup.

---

## 9. Go-to-market phases and roadmap

| Phase | Timing | Milestones | Exit gate |
|---|---|---|---|
| **0 — Hackathon** | Dec 2026 | CKB testnet MVP: our fnn LSP node, seller + payer web app, real channel payments (direct + hold-invoice + micro-payment), pay-to-unlock delivery, LSP status page, demo video, this business package | Judges can verify end-to-end Fiber payments; honest mock labels visible in product |
| **1 — Mainnet pilot** | Q1 2027 | Mainnet LSP on small VPS (fnn + Caddy WSS, Section 10); 20–50 Bali/digital sellers, concierge onboarding; RUSD + CKB; self-custody withdraw to seller CKB wallets; PMF gates measured (Section 7) | ≥40% 30-day repeat-link rate; buyer completion ≥50%; support load sustainable solo |
| **2 — Licensed off-ramp + platform** | Q2 2027 | Licensed IDR off-ramp partner live (PJP-licensed fiat leg; Section 11); split payments; API/embed for creator platforms; buyer top-up partner (card/stablecoin → Fiber balance) | IDR payout in production under partner licence; first platform integration |
| **3 — Self-custodial scale** | Q3 2027 | Multi-hop receiving (merchant-hosted channels via our LSP; routing proven in spike); no-node receiving options (FiberNuts-style ecash patterns [32], credited); capacity automation (JIT inbound liquidity) | Majority of volume settles to seller-controlled channels; LSP float efficiency measured |
| **4 — Interop + SEA** | Q4 2027 | BTC Lightning interoperability via RGB++ Leap path [25][27] (Lightning payers pay Nyebrang invoices); Philippines/Vietnam corridor pilots; agent-commerce link type (pay-per-API-call [24]); CKBoost post-hackathon team/support path | Lightning-originated payments settling to Indonesian sellers; second-country pilot sellers |

Sequencing logic: prove seller demand before buyer-scale spend (Phase 1), unlock rupiah utility before mass marketing (Phase 2 — sellers ultimately spend rupiah), reduce custody before scaling volume (Phase 3), and borrow Lightning's payer liquidity once our seller base justifies it (Phase 4). Each phase funds the next phase's credibility with MDI/BRI-style advisors: pilot retention → licensed partner → unit economics at volume.

---

## 10. Technical breakdown

### 10.1 Architecture (as built for the demo; production shape noted separately)

Demo as built (2 Dec 2026): the static web app is hosted on **GitHub Pages**; the backend API, fnn LSP node and demo payer node run on one VM, exposed to browsers through a free HTTPS tunnel whose URL rotates — the frontend discovers the current API base at load via a published pointer file and re-resolves on failure. The production target (below the line) replaces the tunnel with a small public-IP VPS and Caddy TLS termination; the component shape is identical.

```
Seller (phone browser) ──HTTPS──► Hosted web app (static, GitHub Pages)
                                      │  seller dashboard · create-link · storefront
Buyer (any browser) ──HTTPS/WSS──► Payer page (fiber-js WASM node, cross-origin isolated)
                                      │  WSS to LSP (via tunnel today; /dns4/<domain>/tcp/443/wss in production)
                                      ▼
                              TLS terminator ──► fnn LSP node (TCP+WS 8228)
                                      │                         │ JSON-RPC (local)
                                      ▼                         ▼
                              Backend API (same host) ──► fnn RPC: new_invoice / hold invoice
                                      │                    get_invoice polling · settle_invoice
                                      ▼
                              Seller ledger (SQLite) ──► dashboard updates (polling)
                                      │
                                      ▼
                              CKB (Pudge testnet for judging; mainnet for pilot)
                              channel funding txs · RGB++ RUSD (config-whitelisted)
```

- **LSP node (ours):** `fnn` Fiber v0.10.1. Auto-accepts inbound channels (default behaviour verified in spike: zero manual steps), provisions seller receiving capacity, routes multi-hop payments. Production target: small public-IP VPS with Caddy terminating TLS on 443 and reverse-proxying WebSocket upgrades to fnn's multiplexed TCP/WS port (8228), announced as `/dns4/<domain>/tcp/443/wss` — the same pattern public Fiber nodes use. fnn does not terminate TLS itself and native fnn cannot dial `/wss`; WSS is a browser-side dial capability, so the terminator is required and planned.
- **Backend API:** thin service wrapping fnn JSON-RPC (params array-wrapped, per fnn convention): create payment link → `new_invoice` (or hold-invoice variant with CKB blake2b payment hash); poll `get_invoice` for settlement; on `Paid`, release delivery and push dashboard update; merchant ledger in SQLite; withdraw settles on-chain as an L1 transfer from the Nyebrang payout wallet to the seller's CKB address (demo custody; cooperative channel-close payout is the self-custodial roadmap form). Invoice lifecycle states (`Open → Received → Paid`, expiry, cancel) are surfaced honestly in the UI.
- **Seller web app:** hosted static app — landing (ID/EN, live demo store), 3-step onboarding, dashboard (balance, live settlement feed, links), create-link with delivery attach, storefront page, settings (wallet/withdraw/API key), and a public LSP status page (node health, channel capacity) for judge verifiability.
- **Payer experience:** public payment page (item, seller, USD price + local estimate, QR encoding the `fibt:` invoice, countdown, status) plus receipt/unlock page showing the payment hash. Payment via any Fiber wallet by QR scan, or the in-page `@nervosnetwork/fiber-js` WASM node (bootnode = our LSP WSS address; page served cross-origin isolated with COOP/COEP for SharedArrayBuffer). Demo funding: guided testnet faucet flow, with a pre-funded demo payer path for judges who will not faucet-fund.
- **Assets:** demo denominated in testnet CKB with USD/IDR reference pricing in the UI. RUSD is whitelisted in the stock testnet config (`udt_cfg_infos` verified on our nodes), so RUSD channels work config-free if both sides hold RUSD; acquiring test RUSD requires the Stable++ faucet web dApp (wallet-connect claim), so live RUSD channel payment is a stretch goal, stated plainly. The product story (multi-asset Fiber [25]) does not depend on which testnet asset carries the demo payment.

### 10.2 What the spike proved (1 Dec 2026, CKB Pudge testnet)

All amounts testnet CKB; full RPC evidence retained with the spike artefacts:

| Proof | Result |
|---|---|
| fnn v0.10.1 runs (3 nodes, RPC + P2P + WS) | ✅ |
| Channel open + funding tx confirmed | ✅ Channel `0x003a110e…`, funding tx `0xfd7d93c2…` committed |
| Invoice payment settles (2× 10 CKB) | ✅ Payment `Success`; receiver invoice `Paid`; fee 0 (direct) |
| Hold invoice (pay-to-unlock) | ✅ 5 CKB: `Open → Received` (TLC held) → `settle_invoice(preimage)` → `Paid` |
| Keysend (invoice-free) | ✅ 3 CKB `Success` (tips/streaming primitive; invoices remain the commerce default) |
| Multi-hop B→A→C | ✅ 7 CKB via LSP A; forwarding fee 0.007 CKB (0.1%); balances reconcile exactly |
| WebSocket transport (fnn↔fnn `/ws`; raw WS handshake) | ✅ |
| LSP auto-accept | ✅ Both inbound channels auto-accepted, zero manual steps |

Channel economics measured: V2 CKB channel reserve 100 CKB per side; acceptor contributes 100 CKB per auto-accepted inbound channel; fresh-payer flow faucet → channel-ready in ~1–3 minutes (funding-tx bound); forwarding fee default 0.1%. Operational gotchas documented for reproducibility (CKB RPC relay requirement in sandboxed networks, gossip-sync delay before multi-hop route-finding, blake2b-256 `ckb-default-hash` for hold-invoice hashes, indexer requirement for funding). Real channels (not a database simulation) are evidenced by the on-chain funding transactions and the LSP status page, which links each channel's funding tx on the Pudge explorer; seller withdrawals likewise settle as real L1 transactions from the payout wallet.

**Custody disclosure (demo):** single-hop topology — the payer's browser node channels directly to our LSP node, which receives as the merchant's agent; balances appear on the merchant dashboard and withdraw on-chain as L1 transfers from the Nyebrang payout wallet (custodial in the demo; disclosed in-product on the LSP page). This matches Indonesian SME reality (phone-only sellers, no node operation) and is disclosed in-product. Multi-hop self-custodial receiving (merchant channels + LSP routing, proven in the spike) is the Phase-3 roadmap (Section 9).

### 10.3 Honest labels: live vs roadmap

| Capability | Hackathon demo | Roadmap |
|---|---|---|
| Fiber invoice creation, channel payment, settlement | **Live** (testnet, our node) | Mainnet pilot (Q1 2027) |
| Hold-invoice pay-to-unlock delivery | **Live** (testnet) | Production delivery library (Pro) |
| Micropayment (sub-$1 equivalent) | **Live** (testnet) | Mainnet micro-tickets |
| Seller withdraw to own CKB wallet | **Live** (testnet L1 transfer from payout wallet) | Mainnet self-custody (cooperative channel-close payout) |
| Seller auth / onboarding | **Demo**: shared demo login for the seeded seller (labelled in UI); real accounts via seller signup API | Email/passkey onboarding, no seed phrase |
| Printable static store QR | Per-link dynamic QR **live**; static printable QR not yet | Printable static QR minting fresh invoices per payment |
| Partial-pay / capacity-retry messaging | Expiry + regenerate **live**; partial-credit messaging not yet | Partial-credit + capacity-retry UX |
| Per-buyer delivery unlock | **Live**: each buyer gets a fresh invoice + claim token; delivery released only to that invoice's holder after settlement | Same, plus signed receipt links |
| RUSD-denominated channel payment | Config-supported; **stretch goal** (faucet-gated) | Mainnet RUSD + CKB multi-asset |
| IDR bank off-ramp / FX conversion | **Reference-rate display only** | Licensed partner (Q2 2027) |
| Buyer fiat top-up (card → balance) | **Testnet faucet flow** | Partner top-up (Q2 2027) |
| KYC / licensing flows | **Not applicable** (testnet, no real funds) | Partner-led compliance (Section 11) |
| IDR price feed | Live public rate API (CoinGecko, cached); when unreachable the UI labels the sample fallback rate in-product | Redundant feeds + staleness guards |
| Lightning payer interop | Not in demo | RGB++ Leap path (Q4 2027) [25] |

We claim no mainnet readiness and hold no payment licences today. The demo uses testnet assets with no monetary value.

---

## 11. Risks and mitigations

| Risk | Severity | Mitigation and honest position |
|---|---|---|
| **Licensing / regulation.** Crypto is not yet a legal domestic payment method in Indonesia; crypto sales carry 0.21% tax [21][23]. IDR fiat legs require Bank Indonesia payment-system licensing (PJP — *Penyelenggara Jasa Pembayaran*, payment service provider). OJK took over crypto oversight in Jan 2025 under Regulation 27/2024, treating digital assets as financial instruments [23]; Bank Indonesia is developing a national digital-rupiah/stablecoin [23]. | High | Position Nyebrang as cross-border digital-export settlement software, not a domestic QRIS replacement. Non-custodial direction (seller withdraw to own wallet live in demo; multi-hop self-custody Phase 3). **No IDR payouts until a licensed PJP/off-ramp partner is live** (Phase 2 gate). Testnet-only hackathon demo with clear labelling. Compliance counsel engaged before mainnet pilot; tax treatment (0.21% [21]) surfaced in seller reporting/export. If regulation requires a different structure (e.g. partner-as-merchant-of-record), the link/storefront layer survives — the rail is replaceable, the seller relationship is the asset. |
| **Payer friction.** Buyers lack Fiber wallets/balances; every extra step loses sales. | High | In-page WASM wallet removes install friction [28][29]; demo faucet funding + pre-funded judge path; Phase-2 top-up partners (card/stablecoin → Fiber balance); Phase-4 Lightning interop borrows existing payer liquidity [25]. Beachhead segments chosen for crypto-comfortable buyers (freelancer clients, digital-goods buyers, expat-serving Bali merchants). PMF gates (Section 7) force honesty: if buyer completion <50%, we fix payer UX before scaling seller acquisition. |
| **RUSD liquidity and peg trust.** Sellers know USDT/USDC; RUSD (Stable++ over-collateralised [26][27]) is newer, with thinner liquidity. | Medium | Multi-asset channels (CKB + RUSD + future bridged stables) so settlement asset is a choice, not a lock-in [25][28]; transparent peg/reserve explainer in-product; instant swap-out/withdraw options; demo honesty (CKB-denominated, RUSD stretch goal). Peg failure contingency: pause RUSD receiving, settle in CKB with USD reference pricing, communicate within hours — channel architecture makes asset-switching a config/liquidity event, not a rebuild. |
| **QRIS corridor expansion.** Bank Indonesia may add Australia/US/EU links, narrowing the wedge. | Medium | Moats beyond corridor access: USD-stable settlement (hedge [21]), instant weekend finality (vs T+1 [4][5]), programmable pay-to-unlock delivery, micropayments, no-bank-account receiving [19], and reusable commerce links for WhatsApp/remote sales. QRIS expansion would validate scan-to-pay further while leaving the digital-export/programmable gap open. We monitor BI corridor announcements as a standing strategy input. |
| **LSP liquidity and operations.** Inbound capacity for new sellers requires locked float; node downtime blocks settlement. | Medium | Own funded node with capacity dashboard and alerts; JIT inbound-liquidity patterns proven by Fiber LSP Kit [32]; auto-accept thresholds tuned (≥500 CKB production minimum to avoid dust channels); channel state persisted and backed up; hosted UI stays up during node restarts; channel-close runbook. Float sized per phase (Section 6.2) and disclosed to advisors. |
| **Solo-team execution.** One builder, hackathon window, then pilot support load. | Medium | Scope discipline (Section 5.1 screens only); reuse fiber-js/Checkout patterns [28]; video/docs budgeted from day 1; concierge pilot capped at 20–50 sellers; CKBoost post-hackathon team/support path in Phase 4. Kill criteria stated in advance (PMF gates, Section 7) so persistence does not become denial. |
| **Name / trademark.** "Nyebrang" preliminary web check (1 Dec 2026) found no payment/crypto product of this name. | Low | Full trademark/domain clearance before commercial launch; product value does not depend on the name. |

---

## 12. Judging-criteria map

| # | Criterion | How Nyebrang addresses it | Evidence judges can inspect |
|---|---|---|---|
| 1 | **Functional completeness** | Full loop: onboarding → storefront → create link/QR → share → pay (wallet or browser WASM) → settle → auto-unlock delivery → dashboard → withdraw. Failure states (expiry, capacity, partial pay) handled. | Live demo + video; spike evidence (invoice, hold-invoice, keysend, multi-hop all settled, Section 10.2) |
| 2 | **UX** | QRIS-familiar scan-to-pay flow; WhatsApp-native sharing; ID/EN throughout; settlement shown as "Settled · seconds" with IDR reference price; printable static QR. | Hosted web app; demo store; seller/payer flows (Section 5.1) |
| 3 | **Fiber / CKB relevance** | Real Fiber channels on CKB: multi-asset (CKB/RUSD via RGB++ [25]), hold-invoice pay-to-unlock, micropayments, LSP routing. No generic-chain substitution — the product is impossible at 1% micro-ticket economics without channels [24]. | Our fnn LSP node; channel IDs and funding txs in spike evidence; LSP status page with explorer-linked funding txs; L1 withdraw txs |
| 4 | **Technical soundness** | Own LSP node with auto-accept; invoice lifecycle with polling + dashboard push; blake2b hold-invoice semantics; WSS browser-payer topology (TLS-terminated; Caddy on the production VPS target); documented gotchas and runbooks; custody disclosed in-product, multi-hop proven in spike. | Section 10; reproducible spike drivers; architecture docs in repo |
| 5 | **User friendliness** | Email/passkey onboarding, no seed phrase, no node jargon in seller UI; buyer needs no account to view and pays in-page; Bahasa-first help and share text. | Onboarding flow (3 steps); payer page; in-product honest labels (Section 10.3) |
| 6 | **Market viability** | Cited problem (>7% PayPal [10]; 6-corridor QRIS [13]; T+1–T+5 float [5]); sized segments (180k+ monetised creators [40]; 4.3M gig workers [43]; 12–17.5k Bali tourism businesses [41]); TAM/SAM/SOM with shown math and sensitivities (Section 3); 1% + Pro model with unit economics (Section 6). | This document, Sections 1–4, 6; sources below |
| 7 | **Documentation** | This business package; concept/market research with 40+ cited sources; architecture doc; spike report with evidence; README with honest status. Estimates labelled, mocks labelled, licences not claimed. | Repo `docs/`; Section 10.3 live-vs-roadmap table |
| 8 | **Practical usefulness** | Solves a present, quantified seller problem (cost, delay, corridor exclusion) with a link sellers can share today in WhatsApp/Instagram; auto-delivery removes manual fulfilment; Sunday settlement matches real commerce rhythms. | Fee/finality comparison (Sections 1, 4); demo store selling a real digital good via pay-to-unlock |
| 9 | **Further-development potential** | Sequenced roadmap: mainnet pilot → licensed IDR off-ramp → multi-hop self-custody → Lightning interop + SEA expansion (Section 9), each with exit gates; API/agent-commerce extensions [24]; CKBoost continuation path. | Section 9 phase table; risk mitigations with named gates (Section 11) |

---

## Sources

[1] SeaPRwire, "Indonesia's QRIS Boom…" (Bank Indonesia Dec 2025 figures: ~13.66B txns, ~59M users, ~42M merchants) — https://newsroom.seaprwire.com/press-releases/finance/indonesias-qris-boom-one-bank-figure-says-13-66-billion-payments-a-trade-brief-says-2-5-billion/
[2] JIDMIS (2026), QRIS growth table 2023–2025 citing Bank Indonesia (2024: 6.24B txns, Rp659.93T) — https://www.jidmis.org/index.php/jidmis/article/download/5221/2255/12507
[3] SEA Weekly (2 Nov 2026), QRIS MDR schedule from 1 Oct 2026 (0% ≤Rp100k regular / ≤Rp500k micro; 0.7%/0.3% above; avg ticket Rp67–97k) — https://seaweekly.com/posts/2026-11-02-how-indonesia-qris-merchant-fees-change-the-cash-small-shops-keep/
[4] SeaPRwire, "Indonesia's QRIS Zero-Fee Band…" (MDR + T+1/weekend settlement; Rp10M Friday→Monday example) — https://newsroom.seaprwire.com/press-releases/finance/indonesias-qris-zero-fee-band-now-covers-every-merchant-category/
[5] Unlimit, "QRIS for Business" (Xendit T+1 settlement; MDR) + Startupik gateway comparison (Midtrans/Xendit/DOKU fees, card T+5, cards ~2.8–2.9% + Rp2,000) — https://www.unlimit.com/blog/payments/qris-for-business/ · https://startupik.com/payment-gateway-for-startups-in-indonesia/
[6] Research Frontiers (2026), Digital Payments & Financial Inclusion in Indonesia 2020–2025 (BI merchant series to 42.75M in 2025; inclusion 75.02%) — https://researchfrontiers.id/profixa/article/download/295/296
[7] Business Indonesia, "Indonesia's Digital Economy Still on Growth Track" (e-Conomy SEA 2024: US$90B GMV, e-commerce US$65B) — https://business-indonesia.org/news/indonesia-s-digital-economy-still-on-growth-track
[8] Indonesiana (2025 e-Conomy synthesis: digital payments GTV ~US$404B in 2024) — https://www.indonesiana.id/read/193544/a-digital-tsunami-is-indonesia-going-to-surf-or-drown
[9] Campaign Indonesia / Digital 2027 report summary (World Bank: 5.9% credit cards) — https://www.campaignindonesia.id/en/article/belanja-online-sudah-jadi-kebiasaan-tetapi-porsinya-baru-88-persen/1974389
[10] OneSol, "Stripe Indonesia, PayPal, QRIS: How to Sell Online in Indonesia" (Stripe invite-only; PayPal 4.40% + 3.0% conversion; US$20 sale >7% loss) — https://onesol.io/blog/sell-online-in-indonesia
[11] RemoGrid (28 Oct 2026), freelance payment rails compared (PayPal ~US$35–50/US$1,000; Payoneer ~US$20–35; SWIFT US$40–60, 3–7 days) — https://www.remogrid.com/blog/online-income/best-payment-methods-for-indonesian-freelancers-2026
[12] Nicecoder (Oct 2026), USD→IDR published costs (Wise ~0.4%; PayPal 3.0%; Payoneer 1.2–4%) — https://www.nicecoder.com/blog/usd-income-local-currency-fees/
[13] SimplyIndonesia (checked 4 Nov 2026), QRIS Cross-Border corridors (MY/TH/SG/CN live; AU/US/UK/EU not in link; Rp10M cap) — https://simplyindonesia.com/indonesia/practical/can-tourists-use-qris-in-indonesia/
[14] Bank Mandiri, QRIS Cross-Border guide (TH/MY/SG/JP/KR/CN; Rp10M limits) — https://www.bankmandiri.co.id/en/web/guest/livin/edukasi/cara-menggunakan-qr-bayar-antar-negara?p_p_id=Mandiri_Search_Portlet_INSTANCE_4SvAROe7pol6&
[15] Geonet / Bali Government Tourism Office 2024 arrivals (6.33M foreign visitors; Australia 1,544,141 = 24.38%; USA 261,863) — https://geonet.properties/news/bali-breaks-records-highest-tourist-numbers-in-history
[16] World Bank WDI via FinObservatory (Indonesia personal remittances received US$16.04B, 2024) — https://finobservatory.org/remittances
[17] FinStatGlobe (World Bank WDI BX.TRF.PWKR.CD.DT: US$16B in 2024) — https://data.finstatglobe.com/indonesia/remittance-inflow-statistics
[18] STIH Awang Long journal (2025), Indonesian migrant remittance costs 4–9% (World Bank 2023) vs <3% target — http://ejournal.stih-awanglong.ac.id/index.php/awl/article/download/1895/1060
[19] Finantrix (World Bank Global Findex 2025: Indonesia 56.3% account ownership 2024; ~92.2M without account) — https://www.finantrix.com/articles/account-ownership-global
[20] FinObservatory, Indonesia Financial Inclusion (Findex 2025 series) — https://www.finobservatory.org/inclusion/IDN
[21] CoinShares, "Southeast Asia's stablecoin race" (Chainalysis 2025: Indonesia #7; IDR-hedge driver; 0.21% tax; not legal payment method) — https://coinshares.com/insights/the-node/inside-the-race-to-win-southeast-asia-s-stablecoin-transformation/
[22] Fystack (2026), Stablecoin Adoption in Southeast Asia (Indonesia ~US$12.3B 2025, +340% YoY — industry estimates) — https://fystack.io/blog/stablecoin-adoption-in-southeast-asia-2026-vietnam-thailand-indonesia-philippines
[23] Spark Money, stablecoin corridors (OJK oversight from Jan 2025, Regulation 27/2024) + CoinLaw (BI national stablecoin/digital rupiah) — https://www.spark.money/research/stablecoin-southeast-asia-corridor-growth · https://coinlaw.io/indonesia-stablecoin-digital-rupiah-bonds/
[24] Fiber Network docs, "What is Fiber Network?" (channel model, CKB Script composability, showcase incl. Fiber402/AgentPay) — https://www.fiber.world/docs
[25] Cointeeth, "Implementation of CKB Stablecoin Payment" (Fiber multi-asset: CKB, BTC, RGB++ stables incl. RUSD; Lightning interop) — https://www.cointeeth.com/news/implementation-of-ckb-stablecoin-payment
[26] Cointeeth, Stable++ interpretation (RUSD over-collateralised by BTC/CKB) — https://www.cointeeth.com/news/interpretation-of-stable-rgb-layer-s-first-stablecoin-protocol-officially-launched
[27] Blockworks Intel, Understanding RGB++ (isomorphic binding, Leap, RUSD) — https://app.blockworks.com/ai/share/understanding-rgb-6c81275f-260f-4bc1-a04d-d828c6134a7d
[28] Nervos Talk, fiber-checkout Spark completion report (React component, CKB/RUSD/SEAL, testnet-verified payment) — https://talk.nervos.org/t/spark-program-fiber-checkout-a-stripe-style-react-payment-library-for-fiber-network/10045/15
[29] Fiber Pulse 03 (Checkout published; Fiber Link testing; Audio Player WASM/passkey) — https://www.fiber.world/blog/pulse/issue-03
[30] Nervos Talk, Fiber Link delivery report (community tipping, hosted hub + internal ledger) — https://talk.nervos.org/t/dis-fiber-link-a-ckb-fiber-based-pay-layer-tipping-micropayments-for-communities/9845?page=2
[31] Fiber docs showcase summary (Fiber Link = tipping/micropayments in community platforms) — https://www.fiber.world/docs
[32] Nervos Talk, "Gone in 60ms" results (66 projects; Clasp overall; FiberNuts/Fiber LSP Kit/Fiber Paid HTTP Cat. 3) — https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671
[33] Kilat on Product Hunt (creator storefront; Mayar QRIS local + own Stripe abroad; 4% free / US$15 PRO) — https://www.producthunt.com/p/kilat/kilat
[34] Kilat for UMKM (store link, QRIS via Mayar, printed QR) — https://kilat.bio/for-umkm
[35] BTCPay Server (Wikipedia summary: open-source, self-hosted, non-custodial, Lightning + on-chain, no processing fee beyond network) — https://en.wikipedia.org/wiki/BTCPay_Server
[36] BTCPay Server Blog, merchant-events case study (per-merchant stores, hosted deployment) — https://blog.btcpayserver.org/case-study-technical-prism-sideshift/?ref=nobsbitcoin.com
[37] The Bitcoin Transition, "Lightning for Business" (Lightning Address/LNURL-pay static identifier, invoice API levels) — https://thebitcointransition.org/blog/lightning-for-business
[38] UGM Kanal Pengetahuan (2026), creative-economy workforce ~27.40M in 2025 (18.70% of workforce), 26.48M in 2024 — https://kanalpengetahuan.fisipol.ugm.ac.id/2026/07/10/the-ethics-of-soft-selling-promotions-by-digital-creators-and-the-lack-of-consumer-protection-regulations-in-indonesia/
[39] Marketing-Interactive, "How AI brings clarity to Indonesia's influencer marketing boom" (Meltwater 2025: ~143M social-media users; ~12M creators) — https://www.marketing-interactive.com/how-ai-brings-clarity-to-indonesia-s-influencer-marketing-boom
[40] RevenueLab, Creator Economy in Indonesia (180,000+ active monetised creators, YouTube ID Impact Report / Oxford Economics 2024) — https://www.revenuelab.fyi/creator-economy/indonesia
[41] Jurnal Kajian Bali (2026), Table 1: Registered Tourism Businesses in Bali 2019–2025 (12,227 in 2024; 17,543 in 2025 incl. 7,610 villas) — https://ejournal1.unud.ac.id/index.php/kajianbali/article/download/6120/3841/35011
[42] Global Tourism Statistics, Bali Tourism Statistics 2026 (6,948,754 foreign arrivals 2025; 9,509 official accommodation businesses; 7,610 licensed villas) — https://www.globaltourismstatistics.com/bali
[43] INDEF (2025), Gig Workers presentation (BPS Sakernas: platform gig workers ~4.3M in 2024, up from ~2.2M in 2019; solo self-employed ~31.5M / 20.7% of labour force) — https://www.slideshare.net/slideshow/5-imaduddin-abdullah_indef_gig-workers-pdf/285076450

*Method note: statistics are cited to the sources above; where a source is a synthesis of official data (e.g. Bank Indonesia via press release, BPS via INDEF), the underlying authority is named in the text. All forward-looking figures (SAM components, SOM, unit economics, CAC/LTV, PMF gates) are labelled Estimate/target with assumptions stated. No mainnet readiness or payment licence is claimed.*
