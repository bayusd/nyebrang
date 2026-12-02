// Nyebrang SPA — payment links settled on Fiber Network (testnet demo).
let API = window.NYEBRANG_API || '';
const app = document.getElementById('app');

const STR = {
  en: {
    navStore: 'Demo store', navDashboard: 'Seller dashboard', navLsp: 'LSP status',
    banner: 'Testnet demo — payments settle in testnet CKB on Fiber Network. Production settles RUSD stablecoin; rupiah bank off-ramp is a partner roadmap item.',
    footerNote: 'Demo only — no real funds. Production requires licensed payment partners in Indonesia.',
    heroTitle: 'Get paid from abroad.<br><span class="hl">Settled in seconds.</span>',
    heroLead: 'Nyebrang gives Indonesian sellers a payment link and QR that buyers anywhere can pay over Fiber Network — final settlement in seconds, 1% fee, no PayPal wait.',
    ctaStore: 'Try the demo store', ctaDash: 'Open seller dashboard',
    howTitle: 'How it works', howSub: 'From link to settled balance in under a minute.',
    s1t: 'Create a link', s1: 'Seller sets a price in dollars and gets a link + QR — share it on WhatsApp or Instagram.',
    s2t: 'Buyer pays on Fiber', s2: 'Buyer pays from a Fiber wallet or the in-page browser wallet. No card, no account, no borders.',
    s3t: 'Settled, not pending', s3: 'The seller dashboard flips to Settled in seconds. Digital delivery unlocks automatically on payment proof.',
    whyTitle: 'Why not QRIS or PayPal?', whySub: 'QRIS taught Indonesia to scan — but it stops at six corridors.',
    cmpHead: ['Rail', 'Reach', 'Fee on $20', 'Settlement'],
    storeTitle: 'Demo store', storeSub: 'Sari sells surf presets and lessons from Canggu. Pay any item to see Fiber settlement live.',
    payNow: 'Pay', settled: 'Settled', waiting: 'Waiting for payment…', held: 'Payment held — seller confirming',
    testnetAmt: 'Testnet amount', expiresIn: 'Invoice expires in', regenerate: 'New invoice',
    payBrowser: 'Pay in browser (demo wallet)', payDemo: 'Pay with demo payer node', copyInvoice: 'Copy invoice',
    demoPayerNote: 'Demo payer: our testnet payer node pays this invoice so you can see settlement without funding a wallet.',
    browserNote: 'Runs a real Fiber node in your browser (WASM). Fund it from the testnet faucet, open a channel, pay.',
    receiptTitle: 'Payment settled', paymentHash: 'Payment hash', amount: 'Amount', feeSaved: 'Fee: Nyebrang 1% vs PayPal ≈7%+',
    unlockTitle: 'Your delivery is unlocked', heldTitle: 'Payment received & held',
    heldBody: 'Your payment is locked in the channel and will be released when the seller confirms. If they never confirm, it refunds automatically at expiry.',
    tipAmount: 'Your amount (USD)', getInvoice: 'Get payment QR',
    dashTitle: 'Seller dashboard', balanceAvail: 'Available balance', balanceEarned: 'Total earned (net)', balanceOut: 'Withdrawn',
    feedTitle: 'Settled payments', linksTitle: 'Your payment links', createLink: 'Create payment link',
    withdrawTitle: 'Withdraw to CKB wallet', withdrawBtn: 'Withdraw', withdrawAddr: 'CKB testnet address (ckt1…)',
    confirmBtn: 'Confirm & release payment', heldPayments: 'Held payments awaiting your confirmation',
    demoLogin: 'Open demo dashboard', loginNote: 'Demo login opens the seeded Sari Surf Bali store. Production uses passkey sign-in.',
    createTitle: 'Create a payment link', fTitle: 'Title', fDesc: 'Description', fPrice: 'Price (USD)', fKind: 'Payment type',
    kindInstant: 'Instant — delivery unlocks on payment', kindConfirm: 'Confirm first — payment held until you confirm (deposits, bookings)', kindTip: 'Tip jar — buyer chooses amount',
    fDelivery: 'Digital delivery (optional)', fDeliveryHint: 'Text, download link, or code shown to the buyer only after payment settles.',
    fStock: 'Stock limit (optional)', createBtn: 'Create link & QR', shareWhats: 'Share on WhatsApp', copyLink: 'Copy link',
    lspTitle: 'LSP node status', lspSub: 'Our own Fiber node (fnn) on CKB Pudge testnet — verify the demo is real.',
    channels: 'Channels', peers: 'Peers', nodeVersion: 'Node version', payoutWallet: 'Payout wallet',
    back: 'Back', loading: 'Loading…', soldOut: 'Sold out', sold: 'sold', openAmount: 'Open amount',
    viewStore: 'View store', settleIn: 'settled in', seconds: 's',
  },
  id: {
    navStore: 'Toko demo', navDashboard: 'Dashboard penjual', navLsp: 'Status LSP',
    banner: 'Demo testnet — pembayaran settle dalam CKB testnet di Fiber Network. Produksi settle RUSD stablecoin; off-ramp bank rupiah adalah item roadmap mitra.',
    footerNote: 'Hanya demo — bukan dana asli. Produksi membutuhkan mitra pembayaran berlisensi di Indonesia.',
    heroTitle: 'Dibayar dari luar negeri.<br><span class="hl">Settle dalam hitungan detik.</span>',
    heroLead: 'Nyebrang memberi penjual Indonesia link pembayaran dan QR yang bisa dibayar pembeli di mana pun lewat Fiber Network — settlement final dalam hitungan detik, fee 1%, tanpa menunggu PayPal.',
    ctaStore: 'Coba toko demo', ctaDash: 'Buka dashboard penjual',
    howTitle: 'Cara kerja', howSub: 'Dari link sampai saldo settle dalam waktu kurang dari semenit.',
    s1t: 'Buat link', s1: 'Penjual menetapkan harga dalam dolar dan mendapat link + QR — bagikan lewat WhatsApp atau Instagram.',
    s2t: 'Pembeli bayar via Fiber', s2: 'Pembeli membayar dari wallet Fiber atau wallet browser di halaman ini. Tanpa kartu, tanpa akun, tanpa batas negara.',
    s3t: 'Settled, bukan pending', s3: 'Dashboard penjual berubah jadi Settled dalam hitungan detik. Pengiriman digital terbuka otomatis saat bukti pembayaran valid.',
    whyTitle: 'Kenapa bukan QRIS atau PayPal?', whySub: 'QRIS mengajari Indonesia untuk scan — tapi berhenti di enam koridor.',
    cmpHead: ['Jalur', 'Jangkauan', 'Fee untuk $20', 'Settlement'],
    storeTitle: 'Toko demo', storeSub: 'Sari menjual preset dan les surfing dari Canggu. Bayar item apa pun untuk melihat settlement Fiber secara live.',
    payNow: 'Bayar', settled: 'Settled', waiting: 'Menunggu pembayaran…', held: 'Pembayaran ditahan — penjual mengonfirmasi',
    testnetAmt: 'Nominal testnet', expiresIn: 'Invoice kedaluwarsa dalam', regenerate: 'Invoice baru',
    payBrowser: 'Bayar di browser (wallet demo)', payDemo: 'Bayar dengan node payer demo', copyInvoice: 'Salin invoice',
    demoPayerNote: 'Payer demo: node payer testnet kami membayar invoice ini agar Anda bisa melihat settlement tanpa mendanai wallet.',
    browserNote: 'Menjalankan node Fiber asli di browser Anda (WASM). Danai dari faucet testnet, buka channel, lalu bayar.',
    receiptTitle: 'Pembayaran settle', paymentHash: 'Hash pembayaran', amount: 'Nominal', feeSaved: 'Fee: Nyebrang 1% vs PayPal ≈7%+',
    unlockTitle: 'Pengiriman Anda terbuka', heldTitle: 'Pembayaran diterima & ditahan',
    heldBody: 'Pembayaran Anda terkunci di channel dan akan dilepas saat penjual mengonfirmasi. Jika tidak pernah dikonfirmasi, dana kembali otomatis saat kedaluwarsa.',
    tipAmount: 'Nominal Anda (USD)', getInvoice: 'Buat QR pembayaran',
    dashTitle: 'Dashboard penjual', balanceAvail: 'Saldo tersedia', balanceEarned: 'Total diterima (net)', balanceOut: 'Sudah ditarik',
    feedTitle: 'Pembayaran settle', linksTitle: 'Link pembayaran Anda', createLink: 'Buat link pembayaran',
    withdrawTitle: 'Tarik ke wallet CKB', withdrawBtn: 'Tarik', withdrawAddr: 'Alamat CKB testnet (ckt1…)',
    confirmBtn: 'Konfirmasi & lepas pembayaran', heldPayments: 'Pembayaran ditahan menunggu konfirmasi Anda',
    demoLogin: 'Buka dashboard demo', loginNote: 'Login demo membuka toko Sari Surf Bali. Produksi memakai passkey.',
    createTitle: 'Buat link pembayaran', fTitle: 'Judul', fDesc: 'Deskripsi', fPrice: 'Harga (USD)', fKind: 'Tipe pembayaran',
    kindInstant: 'Instan — pengiriman terbuka saat pembayaran settle', kindConfirm: 'Konfirmasi dulu — pembayaran ditahan sampai Anda konfirmasi (deposit, booking)', kindTip: 'Tip jar — pembeli memilih nominal',
    fDelivery: 'Pengiriman digital (opsional)', fDeliveryHint: 'Teks, link unduhan, atau kode yang hanya ditampilkan ke pembeli setelah pembayaran settle.',
    fStock: 'Batas stok (opsional)', createBtn: 'Buat link & QR', shareWhats: 'Bagikan ke WhatsApp', copyLink: 'Salin link',
    lspTitle: 'Status node LSP', lspSub: 'Node Fiber kami sendiri (fnn) di CKB Pudge testnet — verifikasi demo ini asli.',
    channels: 'Channel', peers: 'Peer', nodeVersion: 'Versi node', payoutWallet: 'Wallet payout',
    back: 'Kembali', loading: 'Memuat…', soldOut: 'Habis', sold: 'terjual', openAmount: 'Nominal bebas',
    viewStore: 'Lihat toko', settleIn: 'settle dalam', seconds: 'dtk',
  },
};
let lang = localStorage.getItem('nyebrang-lang') || 'en';
const t = (k) => STR[lang][k] || STR.en[k] || k;
function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.getElementById('langToggle').textContent = lang === 'en' ? 'ID' : 'EN';
  document.documentElement.lang = lang;
}
document.getElementById('langToggle').addEventListener('click', () => {
  lang = lang === 'en' ? 'id' : 'en';
  localStorage.setItem('nyebrang-lang', lang);
  applyLang(); route();
});

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtUsd = (n) => '$' + Number(n).toFixed(2);
const fmtIdr = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const fmtCkb = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' CKB';
const fmtTime = (ts) => new Date(ts).toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB', { hour12: false });
const short = (h) => h ? h.slice(0, 14) + '…' + h.slice(-6) : '';
function toast(msg) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
  document.body.appendChild(d); setTimeout(() => d.remove(), 3200);
}
const NET_ERR = () => new Error(lang === 'id'
  ? 'Koneksi bermasalah — server demo sedang tidak terjangkau. Coba lagi sebentar lagi.'
  : 'Connection problem — the demo server is unreachable right now. Please retry in a moment.');
async function api(path, opts = {}) {
  const token = localStorage.getItem('nyebrang-token');
  const method = opts.method || 'GET';
  const attempt = async (base) => {
    // Split hosting with no resolved tunnel yet: don't fire at the Pages
    // origin (it would 404); treat as a network miss and re-resolve.
    if (!base && location.hostname.endsWith('github.io')) { const err = NET_ERR(); err.network = true; throw err; }
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), opts.timeout || 8000);
    let r;
    try {
      r = await fetch(base + path, {
        method,
        signal: ctl.signal,
        // No Content-Type on bodyless requests: keeps GETs "simple" (no CORS
        // preflight), which matters when the API tunnel rotates frequently.
        // text/plain body keeps POSTs "simple" too (server parses JSON regardless
        // of Content-Type) — no CORS preflight anywhere on the unauthenticated path.
        headers: { ...(opts.body ? { 'Content-Type': 'text/plain' } : {}), ...(opts.auth && token ? { Authorization: `Bearer ${token}` } : {}) },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
    } catch (e) {
      // No HTTP response received (network down / tunnel rotated / timeout).
      const err = NET_ERR(); err.network = true; throw err;
    } finally { clearTimeout(t); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(j.error || (r.status >= 500 ? NET_ERR().message : `HTTP ${r.status}`));
      err.status = r.status;
      err.retryable = r.status >= 500 || r.status === 429;
      throw err;
    }
    return j;
  };
  // Retry policy: 4xx answers are final (retrying a 404 for 3 minutes helps
  // nobody). Network errors and 5xx retry with tunnel re-resolution. POSTs
  // retry only when no HTTP response arrived, and callers can opt out
  // entirely (withdraw / create-link) to avoid duplicate side effects.
  const maxAttempts = opts.noRetry ? 1 : (opts.retries ?? (method === 'GET' ? 8 : 3));
  let lastErr;
  for (let i = 0; i < maxAttempts; i++) {
    try { return await attempt(API); }
    catch (e) {
      lastErr = e;
      const retryable = e.network || e.retryable;
      if (!retryable || i === maxAttempts - 1) throw e;
      if (method !== 'GET' && !e.network) throw e;
      // Split hosting: the API tunnel may have rotated — re-resolve and retry.
      if (window.NYEBRANG_RERESOLVE) {
        try {
          API = await Promise.race([
            window.NYEBRANG_RERESOLVE(),
            new Promise((r) => setTimeout(() => r(API), 6000)),
          ]);
        } catch {}
      } else if (window.NYEBRANG_API) {
        // Fallback pointer mirrors (raw, then the Pages site itself).
        for (const u of ['https://raw.githubusercontent.com/bayusd/nyebrang/gh-pages/api-base.json', 'https://bayusd.github.io/nyebrang/api-base.json']) {
          try {
            const ctl = new AbortController(); const tt = setTimeout(() => ctl.abort(), 4000);
            const p = await (await fetch(u + '?t=' + Date.now(), { signal: ctl.signal })).json();
            clearTimeout(tt);
            const cands = [...(Array.isArray(p?.apis) ? p.apis : []), ...(p?.api ? [p.api] : [])];
            const next = cands.map((c) => String(c).replace(/\/$/, '')).find((c) => c && c !== API) || (cands[0] ? String(cands[0]).replace(/\/$/, '') : '');
            if (next) { API = next; window.NYEBRANG_API = API; break; }
          } catch {}
        }
      }
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
  throw lastErr;
}
function errorBox(msg) {
  return `<div class="error-box"><p style="margin:0 0 10px">${esc(msg)}</p><button class="btn small secondary" onclick="location.reload()">${lang === 'id' ? 'Coba lagi' : 'Retry'}</button></div>`;
}
function qrSvg(text, size = 260) {
  try {
    const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 12, scalable: true });
  } catch { return '<p class="muted">QR unavailable</p>'; }
}
const payUrl = (sellerSlug, linkSlug) => `${location.origin}${location.pathname}#/pay/${sellerSlug}/${linkSlug}`;
let pollTimer = null;
function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }

// ---------- Views ----------
function viewLanding() {
  app.innerHTML = `
  <section class="hero">
    <h1>${t('heroTitle')}</h1>
    <p class="lead">${t('heroLead')}</p>
    <div class="cta-row">
      <a class="btn" href="#/s/sari-surf-bali">${t('ctaStore')}</a>
      <a class="btn secondary" href="#/dashboard">${t('ctaDash')}</a>
    </div>
  </section>
  <section class="section">
    <h2>${t('howTitle')}</h2><p class="sub">${t('howSub')}</p>
    <div class="grid cols3">
      <div class="card"><div class="step-num">1</div><h3>${t('s1t')}</h3><p>${t('s1')}</p></div>
      <div class="card"><div class="step-num">2</div><h3>${t('s2t')}</h3><p>${t('s2')}</p></div>
      <div class="card"><div class="step-num">3</div><h3>${t('s3t')}</h3><p>${t('s3')}</p></div>
    </div>
  </section>
  <section class="section">
    <h2>${t('whyTitle')}</h2><p class="sub">${t('whySub')}</p>
    <div class="card"><table>
      <tr>${t('cmpHead').map((h) => `<th>${h}</th>`).join('')}</tr>
      <tr><td><strong>Nyebrang (Fiber)</strong></td><td>Anywhere a Fiber wallet runs</td><td><strong>$0.20 (1%)</strong></td><td><strong>Seconds, final</strong></td></tr>
      <tr><td>QRIS Cross-Border</td><td>MY · TH · SG · CN (+JP/KR)</td><td>Low (domestic MDR bands)</td><td>Instant notification; funds T+1, corridor-limited</td></tr>
      <tr><td>PayPal</td><td>Global</td><td>≈$1.48+ (4.4% + 3% FX)</td><td>Days to bank</td></tr>
      <tr><td>Stripe</td><td>Invite-only in Indonesia</td><td>—</td><td>—</td></tr>
    </table>
    <p class="hint">Australia is Bali's #1 visitor market — and outside QRIS Cross-Border. Nyebrang is built for exactly that gap: digital sellers, freelancers, and tourism merchants paid from abroad.</p></div>
  </section>
  <section class="section" id="demoStoreSection">
    <h2>${t('storeTitle')}</h2><p class="sub">${t('storeSub')}</p>
    <div id="demoStore"><p class="muted">${t('loading')}</p></div>
  </section>`;
  loadStoreInto('demoStore', 'sari-surf-bali');
}

function linkCard(l) {
  const out = l.stock != null && l.sold >= l.stock;
  const price = l.priceUsd ? `<div class="price">${fmtUsd(l.priceUsd)} <span class="idr">≈ ${fmtIdr(l.priceIdr)}</span></div>` : `<div class="price">${t('openAmount')}</div>`;
  const tag = l.kind === 'confirm' ? `<span class="tag confirm">${lang === 'id' ? 'konfirmasi dulu' : 'confirm-first'}</span>` : l.kind === 'tip' ? `<span class="tag tip">tip</span>` : `<span class="tag">instant</span>`;
  return `<div class="card">
    ${l.image ? `<img class="prod-img" src="${esc(l.image)}" alt="${esc(l.title)}" loading="lazy">` : ''}
    ${tag}
    <h3 style="margin-top:8px">${esc(l.title)}</h3>
    <p class="muted">${esc(l.description)}</p>
    ${price}
    <p class="hint">${l.amountCkb ? `${t('testnetAmt')}: ${fmtCkb(l.amountCkb)} · ` : ''}${l.sold} ${t('sold')}${l.stock != null ? ` / ${l.stock}` : ''}</p>
    ${out ? `<button class="btn secondary" disabled>${t('soldOut')}</button>` : `<a class="btn" href="#/pay/${l.seller.slug}/${l.slug}">${t('payNow')}</a>`}
  </div>`;
}

let ratesCache = null;
async function ratesNote() {
  try {
    if (!ratesCache) ratesCache = await api('/api/rates', { retries: 2 });
    if (ratesCache?.source && String(ratesCache.source).includes('sample')) {
      return `<p class="hint">⚠️ ${lang === 'id' ? 'Rate referensi saat ini memakai nilai sampel (feed live tidak terjangkau); nominal testnet dihitung dari rate ini.' : 'Reference rates are sample values right now (live feed unreachable); testnet amounts use these rates.'}</p>`;
    }
  } catch {}
  return '';
}

// Store loads ride out tunnel rotations silently: a flip gap is ~30-60s, so
// keep retrying (api() already re-resolves pointers per attempt) for up to
// ~150s with a calm connecting state before ever showing an error box.
async function loadStorePatient(slug, isAlive, showConnecting) {
  const deadline = Date.now() + 150_000;
  let lastErr;
  for (;;) {
    try { return await api(`/api/store/${slug}`); }
    catch (e) {
      lastErr = e;
      if (!isAlive() || Date.now() >= deadline) throw lastErr;
      showConnecting();
      await new Promise((r) => setTimeout(r, 4000));
      if (!isAlive()) throw lastErr;
    }
  }
}
const connectingHtml = () => `<p class="muted">${lang === 'id' ? 'Menghubungkan ke server demo…' : 'Connecting to the demo server…'}</p>`;

async function loadStoreInto(elId, slug) {
  const el = document.getElementById(elId);
  try {
    const { seller, links } = await loadStorePatient(slug, () => !!document.getElementById(elId), () => { if (document.getElementById(elId)) el.innerHTML = connectingHtml(); });
    if (!document.getElementById(elId)) return;
    el.innerHTML = `<div class="grid cols3">${links.map(linkCard).join('')}</div>` + (await ratesNote());
  } catch (e) { if (document.getElementById(elId)) el.innerHTML = errorBox(e.message); }
}

async function viewStore(slug) {
  const seq = routeSeq;
  app.innerHTML = `<p class="muted">${t('loading')}</p>`;
  try {
    const { seller, links } = await loadStorePatient(slug, () => seq === routeSeq, () => { if (seq === routeSeq) app.innerHTML = connectingHtml(); });
    if (seq !== routeSeq) return;
    app.innerHTML = `
      <div class="seller-head"><div class="avatar">${esc(seller.name[0] || 'S')}</div>
      <div><h2 style="margin:0">${esc(seller.name)}</h2><p class="muted" style="margin:2px 0">${esc(seller.bio)}</p></div></div>
      <div class="grid cols3">${links.map(linkCard).join('')}</div>` + (await ratesNote());
  } catch (e) { if (seq === routeSeq) app.innerHTML = errorBox(e.message); }
}

// ---------- Pay page ----------
async function viewPay(sellerSlug, linkSlug) {
  stopPoll();
  const seq = routeSeq;
  app.innerHTML = `<p class="muted">${t('loading')}</p>`;
  let link;
  try {
    const storeData = await api(`/api/store/${sellerSlug}`);
    if (seq !== routeSeq) return;
    link = storeData.links.find((l) => l.slug === linkSlug);
    if (!link) throw new Error('link not found');
  } catch (e) { if (seq === routeSeq) app.innerHTML = errorBox(e.message); return; }

  const priceHtml = link.priceUsd
    ? `<div class="price">${fmtUsd(link.priceUsd)} <span class="idr">≈ ${fmtIdr(link.priceIdr)}</span></div>`
    : `<div class="field"><label>${t('tipAmount')}</label><input id="tipAmt" type="number" min="0.05" step="0.05" value="1.00"></div>`;

  app.innerHTML = `
  <p><a href="#/s/${sellerSlug}">← ${t('viewStore')}</a></p>
  <div class="pay-layout">
    <div>
      <div class="card">
        <div class="seller-head" style="margin-bottom:10px"><div class="avatar">${esc(link.seller.name[0])}</div>
        <div><strong>${esc(link.seller.name)}</strong><div class="muted" style="font-size:13px">${esc(link.seller.bio)}</div></div></div>
        ${link.image ? `<img class="prod-img pay-img" src="${esc(link.image)}" alt="${esc(link.title)}">` : ''}
        <h2 style="margin:6px 0">${esc(link.title)}</h2>
        <p class="muted">${esc(link.description)}</p>
        ${priceHtml}
        <p class="hint" id="ckbAmt">${link.amountCkb ? `${t('testnetAmt')}: ${fmtCkb(link.amountCkb)}` : ''}</p>
        ${link.kind === 'confirm' ? `<div class="held-box">🛡️ ${t('heldBody')}</div>` : ''}
        ${link.hasDelivery ? `<p class="hint">🔓 ${lang === 'id' ? 'Pengiriman digital terbuka otomatis setelah pembayaran settle.' : 'Digital delivery unlocks automatically when payment settles.'}</p>` : ''}
      </div>
      <div class="card" style="margin-top:16px">
        <h3>${lang === 'id' ? 'Cara membayar' : 'Ways to pay'}</h3>
        <button class="btn" id="btnBrowser" style="width:100%;margin-bottom:10px">${t('payBrowser')}</button>
        <div id="browserWallet"></div>
        <button class="btn accent" id="btnDemo" style="width:100%;margin-bottom:6px">${t('payDemo')}</button>
        <div id="demoErr"></div>
        <p class="hint">${t('demoPayerNote')}</p>
        <button class="btn secondary" id="btnCopy" style="width:100%">${t('copyInvoice')}</button>
      </div>
    </div>
    <div>
      <div class="qr-box">
        <div id="qrHolder"><p class="muted">${t('loading')}</p></div>
        <div style="margin-top:12px"><span class="status-pill waiting" id="statusPill"><span class="dot"></span><span id="statusText">${t('waiting')}</span></span></div>
        <p class="countdown" id="countdown"></p>
        <button class="btn small secondary" id="btnRegen">${t('regenerate')}</button>
      </div>
      <div id="payResult"></div>
    </div>
  </div>`;

  let invoice = null;
  let payClickedAt = null;
  let firstChangeAt = null;
  // Per-buyer invoice: this session creates its own invoice + claim token, so
  // settlement and delivery bind to the buyer who actually paid.
  async function loadInvoice(amountUsd = null) {
    const holder = document.getElementById('qrHolder');
    if (!holder) return;
    try {
      const data = await api(`/api/links/${link.id}/invoice`, {
        method: 'POST',
        body: link.kind === 'tip' ? { amountUsd: amountUsd ?? 1 } : {},
      });
      invoice = data.invoice;
      if (!invoice) { holder.innerHTML = `<p class="muted">${t('getInvoice')}</p>`; return; }
      holder.innerHTML = qrSvg(invoice.invoiceAddress);
      const amtEl = document.getElementById('ckbAmt');
      if (amtEl) amtEl.textContent = `${t('testnetAmt')}: ${fmtCkb(invoice.amountCkb)}`;
      const pill = document.getElementById('statusPill'); const txt = document.getElementById('statusText');
      if (pill && txt) { pill.className = 'status-pill waiting'; txt.textContent = t('waiting'); }
      const res = document.getElementById('payResult'); if (res) res.innerHTML = '';
      payClickedAt = null; firstChangeAt = null;
    } catch (e) { holder.innerHTML = errorBox(e.message); }
  }
  if (link.kind === 'tip') {
    document.getElementById('qrHolder').innerHTML = `<button class="btn" id="btnTipInvoice">${t('getInvoice')}</button>`;
    document.getElementById('btnTipInvoice').onclick = () => loadInvoice(Number(document.getElementById('tipAmt').value || 1));
  } else await loadInvoice();

  document.getElementById('btnRegen').onclick = () => loadInvoice(link.kind === 'tip' ? Number(document.getElementById('tipAmt')?.value || 1) : null);
  document.getElementById('btnCopy').onclick = async () => {
    if (!invoice) return;
    await navigator.clipboard.writeText(invoice.invoiceAddress).catch(() => {});
    toast('Invoice copied');
  };
  document.getElementById('btnDemo').onclick = async (e) => {
    e.target.disabled = true;
    payClickedAt = Date.now();
    try {
      if (!invoice) await loadInvoice(link.kind === 'tip' ? Number(document.getElementById('tipAmt').value || 1) : null);
      if (!invoice) throw new Error(lang === 'id' ? 'Invoice belum siap — coba lagi.' : 'Invoice not ready — please retry.');
      await api('/api/demo/pay', { method: 'POST', body: { linkId: link.id, invoiceId: invoice.id } });
      toast(lang === 'id' ? 'Payer demo membayar…' : 'Demo payer paying…');
    } catch (err) {
      // Persistent inline error (a 3s toast is easy to miss while the page
      // keeps polling "Waiting for payment…").
      const box = document.getElementById('demoErr');
      if (box) box.innerHTML = errorBox(err.message); else toast(err.message);
      e.target.disabled = false;
    }
  };
  document.getElementById('btnBrowser').onclick = async () => {
    const box = document.getElementById('browserWallet');
    box.innerHTML = `<div class="wallet-box"><h4>🌐 ${t('payBrowser')}</h4><p class="hint">${t('browserNote')}</p><div id="walletMount"><p class="muted">${t('loading')}</p></div></div>`;
    try {
      const mod = await import('./payer.js?v=20261202o');
      await mod.mountPayer(document.getElementById('walletMount'), {
        getInvoice: () => invoice,
        ensureInvoice: async () => { if (!invoice) await loadInvoice(link.kind === 'tip' ? Number(document.getElementById('tipAmt').value || 1) : null); return invoice; },
        onPayStart: () => { payClickedAt = Date.now(); },
        api, lang,
      });
    } catch (err) {
      document.getElementById('walletMount').innerHTML = errorBox(err.message);
    }
  };

  let pollBusy = false; let pollStartedAt = 0;
  pollTimer = setInterval(async () => {
    if (!invoice) return;
    // A poll whose network call wedges must not freeze status updates:
    // force-release after 15s so the next tick polls again.
    if (pollBusy && Date.now() - pollStartedAt < 15000) return;
    pollStartedAt = Date.now();
    const cd = document.getElementById('countdown');
    if (cd) {
      const left = Math.max(0, invoice.expiresAt - Date.now());
      cd.textContent = left > 0 ? `${t('expiresIn')} ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}` : '';
    }
    pollBusy = true;
    try {
      const q = `?invoice=${encodeURIComponent(invoice.id)}&claim=${encodeURIComponent(invoice.claimToken || '')}`;
      const s = await api(`/api/links/${link.id}/status${q}`, { retries: 2, timeout: 6000 });
      const pill = document.getElementById('statusPill'); const txt = document.getElementById('statusText');
      if (!pill) return stopPoll();
      if (s.status === 'Paid') {
        stopPoll();
        pill.className = 'status-pill paid'; txt.textContent = t('settled');
        const from = payClickedAt || firstChangeAt;
        const secs = from ? Math.max(1, Math.round((Date.now() - from) / 1000)) : null;
        const resultEl = document.getElementById('payResult');
        if (!resultEl) return;
        resultEl.innerHTML = `
          <div class="receipt">
            <div class="check-anim">✓</div>
            <h3 style="text-align:center;margin:4px 0">${t('receiptTitle')}</h3>
            <table>
              <tr><td>${t('amount')}</td><td><strong>${fmtCkb(s.invoice.amountCkb)}</strong>${link.priceUsd ? ` · ${fmtUsd(link.priceUsd)}` : ''}</td></tr>
              <tr><td>${t('paymentHash')}</td><td class="mono">${esc(s.invoice.paymentHash)}</td></tr>
              <tr><td>${t('settleIn')}</td><td>${secs != null ? secs + t('seconds') : '—'}</td></tr>
              <tr><td>${t('feeSaved')}</td><td>1% = ${link.priceUsd ? fmtUsd(link.priceUsd * 0.01) : '—'}</td></tr>
            </table>
          </div>
          ${s.delivery ? `<div class="unlock-box"><h3>🔓 ${t('unlockTitle')}</h3><p class="mono">${esc(s.delivery)}</p></div>` : ''}`;
      } else if (s.status === 'Received') {
        if (!firstChangeAt) firstChangeAt = Date.now();
        pill.className = 'status-pill held'; txt.textContent = t('held');
        const resultEl = document.getElementById('payResult');
        if (resultEl) resultEl.innerHTML = `<div class="held-box"><h3>🛡️ ${t('heldTitle')}</h3><p>${t('heldBody')}</p></div>`;
      } else if (s.status === 'Expired') {
        txt.textContent = lang === 'id' ? 'Kedaluwarsa — buat invoice baru' : 'Expired — create a new invoice';
      }
    } catch {}
    finally { pollBusy = false; }
  }, 2000);
}

// ---------- Dashboard ----------
async function viewDashboard() {
  stopPoll();
  const token = localStorage.getItem('nyebrang-token');
  if (!token) {
    app.innerHTML = `<div class="card" style="max-width:520px;margin:30px auto;text-align:center">
      <h2>${t('dashTitle')}</h2><p class="muted">${t('loginNote')}</p>
      <button class="btn" id="btnDemoLogin">${t('demoLogin')}</button></div>`;
    document.getElementById('btnDemoLogin').onclick = async () => {
      const s = await api('/api/demo/login', { method: 'POST', body: {} });
      localStorage.setItem('nyebrang-token', s.token); route();
    };
    return;
  }
  const seq = routeSeq;
  app.innerHTML = `<p class="muted">${t('loading')}</p>`;
  let d;
  try { d = await api('/api/dashboard', { auth: true }); }
  catch (e) { localStorage.removeItem('nyebrang-token'); return viewDashboard(); }
  if (seq !== routeSeq) return;
  const rates = await api('/api/rates').catch(() => ({ ckbUsd: 0, usdIdr: 0 }));
  const usd = (ckb) => rates.ckbUsd ? fmtUsd(ckb * rates.ckbUsd) : '';
  const held = d.links.flatMap((l) => (l.heldInvoices || []).map((h) => ({ link: l, invoice: h })));
  app.innerHTML = `
    <div class="seller-head"><div class="avatar">${esc(d.seller.name[0])}</div>
      <div><h2 style="margin:0">${esc(d.seller.name)}</h2><p class="muted" style="margin:2px 0">${esc(location.origin + location.pathname)}#/s/${esc(d.seller.slug)} · <a href="#/s/${d.seller.slug}">${t('viewStore')}</a></p></div></div>
    <div class="balance-cards">
      <div class="card"><div class="lbl">${t('balanceAvail')}</div><div class="num">${fmtCkb(d.balance.availableCkb)}</div><div class="muted">≈ ${usd(d.balance.availableCkb)}</div></div>
      <div class="card"><div class="lbl">${t('balanceEarned')}</div><div class="num">${fmtCkb(d.balance.earnedCkb)}</div><div class="muted">≈ ${usd(d.balance.earnedCkb)}</div></div>
      <div class="card"><div class="lbl">${t('balanceOut')}</div><div class="num">${fmtCkb(d.balance.withdrawnCkb)}</div><div class="muted">≈ ${usd(d.balance.withdrawnCkb)}</div></div>
    </div>
    ${held.length ? `<div class="card" style="margin-bottom:18px;border-color:#f3dfae"><h3>🛡️ ${t('heldPayments')}</h3>
      ${held.map(({ link: l, invoice: h }) => `<div class="feed-item"><span><strong>${esc(l.title)}</strong> · ${fmtCkb(h.amountCkb)}</span><button class="btn small accent" data-confirm="${l.id}" data-invoice="${h.id}">${t('confirmBtn')}</button></div>`).join('')}</div>` : ''}
    <div class="grid cols2">
      <div class="card"><h3>${t('feedTitle')}</h3>
        ${d.payments.length ? d.payments.map((p) => `<div class="feed-item"><span><strong>${esc(p.linkTitle)}</strong><br><span class="muted">${fmtTime(p.settledAt)} · <span class="mono">${esc(short(p.paymentHash))}</span></span></span><span style="text-align:right"><strong>+${fmtCkb(p.netCkb)}</strong><br><span class="muted">fee ${fmtCkb(p.feeCkb)}</span></span></div>`).join('') : `<p class="muted">—</p>`}
      </div>
      <div>
        <div class="card" style="margin-bottom:16px"><h3>${t('linksTitle')}</h3>
          ${d.links.map((l) => `<div class="feed-item"><span><strong>${esc(l.title)}</strong><br><span class="muted">${l.priceUsd ? fmtUsd(l.priceUsd) : t('openAmount')} · ${l.sold} ${t('sold')}</span></span>
            <span class="share-row"><button class="btn small secondary" data-copy="${esc(payUrl(d.seller.slug, l.slug))}">${t('copyLink')}</button>
            <a class="btn small" href="#/pay/${d.seller.slug}/${l.slug}">${t('payNow')}</a></span></div>`).join('')}
          <p style="margin-top:14px"><a class="btn" href="#/create">+ ${t('createLink')}</a></p>
        </div>
        <div class="card"><h3>${t('withdrawTitle')}</h3>
          <form id="withdrawForm">
            <div class="field"><label>${t('withdrawAddr')}</label><input name="address" required placeholder="ckt1qzda…" value="${esc(d.seller.payoutAddress || '')}"></div>
            <div class="field"><label>CKB</label><input name="amountCkb" type="number" min="61" step="1" value="61" required><p class="hint">Min 61 CKB (cell minimum). Settles on-chain from the Nyebrang payout wallet.</p></div>
            <button class="btn" type="submit">${t('withdrawBtn')}</button>
          </form>
          ${d.withdrawals.map((w) => `<div class="feed-item"><span>${fmtCkb(w.amountCkb)} → <span class="mono">${esc(short(w.address))}</span></span><span>${w.txHash ? `<a href="https://pudge.explorer.nervos.org/transaction/${w.txHash}" target="_blank" rel="noopener">${w.status}</a>` : w.status}</span></div>`).join('')}
        </div>
      </div>
    </div>`;
  app.querySelectorAll('[data-copy]').forEach((b) => b.onclick = async () => { await navigator.clipboard.writeText(b.dataset.copy).catch(() => {}); toast('Link copied'); });
  app.querySelectorAll('[data-confirm]').forEach((b) => b.onclick = async () => {
    b.disabled = true;
    try { await api(`/api/links/${b.dataset.confirm}/confirm`, { method: 'POST', auth: true, body: { invoiceId: b.dataset.invoice } }); toast('Released ✓'); route(); }
    catch (e) { toast(e.message); b.disabled = false; }
  });
  document.getElementById('withdrawForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      const w = await api('/api/withdraw', { method: 'POST', auth: true, noRetry: true, body: { address: f.get('address'), amountCkb: Number(f.get('amountCkb')) } });
      toast(`Withdraw sent: ${short(w.txHash)}`); route();
    } catch (err) { toast(err.message); }
  };
  // Soft refresh must never wipe a half-typed withdrawal form.
  const wf = document.getElementById('withdrawForm');
  if (wf) wf.addEventListener('input', () => { wf.dataset.dirty = '1'; });
  pollTimer = setInterval(() => { if (location.hash.startsWith('#/dashboard')) viewDashboardSoft(); }, 8000);
}
let dashBusy = false;
async function viewDashboardSoft() {
  if (dashBusy) return;
  const wf = document.getElementById('withdrawForm');
  if (wf && (wf.dataset.dirty || wf.contains(document.activeElement))) return;
  dashBusy = true; try { await viewDashboard(); } finally { dashBusy = false; }
}

// ---------- Create link ----------
function viewCreate() {
  stopPoll();
  const token = localStorage.getItem('nyebrang-token');
  if (!token) { location.hash = '#/dashboard'; return; }
  app.innerHTML = `<div class="card" style="max-width:640px;margin:0 auto">
    <h2>${t('createTitle')}</h2>
    <form id="createForm">
      <div class="field"><label>${t('fTitle')}</label><input name="title" required maxlength="80" placeholder="Bali Surf Preset Pack"></div>
      <div class="field"><label>${t('fDesc')}</label><textarea name="description" maxlength="300"></textarea></div>
      <div class="field"><label>${t('fKind')}</label><select name="kind" id="kindSel">
        <option value="instant">${t('kindInstant')}</option><option value="confirm">${t('kindConfirm')}</option><option value="tip">${t('kindTip')}</option></select></div>
      <div class="field" id="priceField"><label>${t('fPrice')}</label><input name="priceUsd" type="number" min="0.05" step="0.01" value="4.99"></div>
      <div class="field"><label>${t('fDelivery')}</label><textarea name="delivery" placeholder="https://…/download or a code"></textarea><p class="hint">${t('fDeliveryHint')}</p></div>
      <div class="field"><label>${t('fStock')}</label><input name="stock" type="number" min="1" placeholder="∞"></div>
      <button class="btn" type="submit" style="width:100%">${t('createBtn')}</button>
    </form>
    <div id="createResult"></div>
  </div>`;
  document.getElementById('kindSel').onchange = (e) => { document.getElementById('priceField').style.display = e.target.value === 'tip' ? 'none' : ''; };
  document.getElementById('createForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const body = {
      title: f.get('title'), description: f.get('description'), kind: f.get('kind'),
      priceUsd: Number(f.get('priceUsd') || 0), stock: f.get('stock') ? Number(f.get('stock')) : null,
      delivery: f.get('delivery') ? { payload: f.get('delivery') } : undefined,
    };
    try {
      const { link, invoice } = await api('/api/links', { method: 'POST', auth: true, noRetry: true, body });
      const url = payUrl(link.seller.slug, link.slug);
      const waText = encodeURIComponent(`${link.title} — ${link.priceUsd ? fmtUsd(link.priceUsd) : ''} · ${url}`);
      document.getElementById('createResult').innerHTML = `
        <div class="unlock-box"><h3>✓ ${esc(link.title)}</h3>
        <div class="copyable"><input readonly value="${esc(url)}"><button class="btn small" id="cpLink">${t('copyLink')}</button></div>
        <div class="share-row"><a class="btn small accent" target="_blank" rel="noopener" href="https://wa.me/?text=${waText}">${t('shareWhats')}</a>
        <a class="btn small secondary" href="#/pay/${link.seller.slug}/${link.slug}">${t('payNow')}</a></div>
        ${invoice ? `<div class="qr-box" style="margin-top:14px">${qrSvg(invoice.invoiceAddress)}</div>` : ''}
        </div>`;
      document.getElementById('cpLink').onclick = async () => { await navigator.clipboard.writeText(url).catch(() => {}); toast('Link copied'); };
    } catch (err) { toast(err.message); }
  };
}

// ---------- LSP status ----------
async function viewLsp() {
  stopPoll();
  const seq = routeSeq;
  app.innerHTML = `<h2>${t('lspTitle')}</h2><p class="sub muted">${t('lspSub')}</p><div id="lspBody"><p class="muted">${t('loading')}</p></div>`;
  try {
    const s = await api('/api/lsp/status');
    if (seq !== routeSeq) return;
    document.getElementById('lspBody').innerHTML = `
      <div class="balance-cards">
        <div class="card"><div class="lbl">${t('nodeVersion')}</div><div class="num">fnn ${esc(s.version || '—')}</div><div class="muted mono">${esc(short(s.pubkey))}</div></div>
        <div class="card"><div class="lbl">${t('peers')}</div><div class="num">${s.peers}</div></div>
        <div class="card"><div class="lbl">${t('channels')}</div><div class="num">${s.channels.length}</div></div>
        <div class="card"><div class="lbl">${t('payoutWallet')}</div><div class="num">${s.payoutBalanceCkb != null ? fmtCkb(s.payoutBalanceCkb) : '—'}</div><div class="muted mono">${esc(short(s.payoutWallet))}</div></div>
      </div>
      <div class="card"><h3>${t('channels')}</h3><table>
        <tr><th>Channel</th><th>State</th><th>LSP side</th><th>Peer side</th><th>Funding tx</th></tr>
        ${s.channels.map((c) => `<tr><td class="mono">${esc(short(c.id))}</td><td><span class="tag">${esc(c.state)}</span></td><td>${fmtCkb(c.localCkb)}</td><td>${fmtCkb(c.remoteCkb)}</td><td>${c.outpoint ? `<a href="https://pudge.explorer.nervos.org/transaction/${c.outpoint.slice(0, 66)}" target="_blank" rel="noopener">${esc(short(c.outpoint.slice(0, 66)))}</a>` : '—'}</td></tr>`).join('')}
      </table>
      <p class="hint">Channel funding transactions are on CKB Pudge testnet — click through to verify. Payments move off-chain inside these channels and settle to L1 on close.</p>
      <p class="hint">${lang === 'id' ? 'Topologi demo: pembeli → LSP Nyebrang (channel langsung). Saldo penjual di demo dipegang wallet payout Nyebrang (custodial, testnet); produksi menargetkan payout self-custodial ke wallet penjual.' : 'Demo topology: buyer → Nyebrang LSP (direct channel). Demo seller balances are held by the Nyebrang payout wallet (custodial, testnet); production targets self-custodial payout to the seller wallet.'}</p></div>`;
  } catch (e) { document.getElementById('lspBody').innerHTML = errorBox(e.message); }
}

// ---------- Router ----------
let routeSeq = 0;
function route() {
  stopPoll();
  routeSeq++;
  const h = location.hash || '#/';
  const pay = h.match(/^#\/pay\/([\w-]+)\/([\w-]+)/);
  const store = h.match(/^#\/s\/([\w-]+)/);
  if (pay) return viewPay(pay[1], pay[2]);
  if (store) return viewStore(store[1]);
  if (h.startsWith('#/dashboard')) return viewDashboard();
  if (h.startsWith('#/create')) return viewCreate();
  if (h.startsWith('#/lsp')) return viewLsp();
  return viewLanding();
}
window.addEventListener('hashchange', route);
applyLang();
route();
