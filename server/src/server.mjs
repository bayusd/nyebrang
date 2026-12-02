// Nyebrang backend — payment links settled on Fiber Network (testnet demo).
// Wraps our fnn LSP node: invoice lifecycle, settlement polling, merchant
// ledger, pay-to-unlock delivery, L1 withdrawals. Demo-grade seller auth
// (bearer token); production would use passkey/OTP — labeled honestly.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FiberRpc, shannonsToCkb } from './fiber.mjs';
import { openStore } from './store.mjs';
import { getRates, usdToShannons, fmtIdr } from './rates.mjs';
import { ckbHash, toHex } from './blake2b.mjs';
import { initPayout, payoutBalanceCkb, sendCkb, waitCommitted, getPayoutAddress } from './payout.mjs';

// On the dev VM all egress goes through a proxy; external fetches (rates,
// CKB RPC via CCC) need it, loopback Fiber RPC bypasses it per-request.
const proxy = process.env.https_proxy || process.env.HTTPS_PROXY;
if (proxy) {
  const { ProxyAgent, setGlobalDispatcher } = await import('undici');
  setGlobalDispatcher(new ProxyAgent(proxy, { connections: 16 }));
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = Number(process.env.PORT || 8787);
const LSP_RPC = process.env.FIBER_RPC_URL || 'http://127.0.0.1:8227';
const DEMO_PAYER_RPC = process.env.DEMO_PAYER_RPC_URL || 'http://127.0.0.1:8237';
const LSP_WS_URL = process.env.LSP_WS_URL || 'ws://127.0.0.1:8228';
const INVOICE_EXPIRY = 3600;
const FEE_BPS = 100; // 1.0%

const lsp = new FiberRpc(LSP_RPC);
const demoPayer = new FiberRpc(DEMO_PAYER_RPC);
const store = openStore(process.env.DB_PATH || join(ROOT, 'server', 'nyebrang.db'));
await initPayout(process.env.PAYOUT_KEY_PATH || join(ROOT, 'server', 'payout-key.json'));
const lspInfo = await lsp.nodeInfo().catch(() => null);
console.log(`[nyebrang] LSP ${lspInfo ? lspInfo.pubkey : 'UNREACHABLE'} payout wallet ${getPayoutAddress()}`);

const ALLOWED_ORIGINS = new Set([
  'https://bayusd.github.io',
  'http://127.0.0.1:8787', 'http://127.0.0.1:8890',
  'http://localhost:8787', 'http://localhost:8890',
]);
function corsOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return '*'; // non-browser clients (curl, health checks)
  return ALLOWED_ORIGINS.has(origin) ? origin : null;
}
const json = (res, code, obj) => {
  const body = JSON.stringify(obj);
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', Vary: 'Origin' };
  if (res._corsOrigin) headers['Access-Control-Allow-Origin'] = res._corsOrigin;
  res.writeHead(code, headers);
  res.end(body);
};
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const MAX_BODY = 128 * 1024;
const readBody = (req) => new Promise((resolve, reject) => {
  let d = ''; let size = 0;
  req.on('data', (c) => {
    size += c.length;
    if (size > MAX_BODY) { reject(new HttpError(413, 'request body too large')); req.destroy(); return; }
    d += c;
  });
  req.on('end', () => {
    if (!d.trim()) return resolve({});
    try { resolve(JSON.parse(d)); } catch { reject(new HttpError(400, 'invalid JSON body')); }
  });
  req.on('error', () => reject(new HttpError(400, 'could not read request body')));
  req.on('aborted', () => reject(new HttpError(400, 'request aborted')));
});
const reqStr = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const reqNum = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
// Small in-memory rate limiter (demo-grade abuse brake). Behind the tunnel
// proxy the socket peer is loopback, so key on X-Forwarded-For when present.
const rlBuckets = new Map();
function rateLimit(req, bucket, limit, windowMs = 60_000) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const key = bucket + '|' + (xff || req.socket.remoteAddress || 'unknown');
  const now = Date.now();
  const hits = (rlBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (hits.length >= limit) throw new HttpError(429, 'too many requests — please wait a moment');
  hits.push(now);
  rlBuckets.set(key, hits);
  if (rlBuckets.size > 5000) rlBuckets.clear();
}
// Serialize async work per key (invoice creation, settlement, demo pay, withdraw).
const keyedLocks = new Map();
function withLock(key, fn) {
  const prev = keyedLocks.get(key) || Promise.resolve();
  const run = prev.then(fn, fn);
  keyedLocks.set(key, run.catch(() => {}));
  return run;
}
const authSeller = (req) => {
  const t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return t ? store.sellerByToken(t) : null;
};

// Track a sent withdrawal to finality. 'pending' after the wait window keeps
// the reservation (status stays 'sent') and re-checks — never frees balance
// for a tx that may still commit.
function trackWithdrawal(wid, hash) {
  waitCommitted(hash).then((st) => {
    if (st === 'committed') store.setWithdrawal(wid, 'committed', hash);
    else if (st === 'rejected') store.setWithdrawal(wid, 'failed', hash);
    else setTimeout(() => trackWithdrawal(wid, hash), 60_000).unref?.();
  }).catch((e) => {
    console.error('[withdraw-track]', e.message);
    setTimeout(() => trackWithdrawal(wid, hash), 60_000).unref?.();
  });
}
// Reconcile withdrawals orphaned by an API restart mid-flight.
for (const w of store.openWithdrawals()) trackWithdrawal(w.id, w.tx_hash);

async function createInvoiceForLink(link, amountShannons) {
  const desc = `Nyebrang · ${link.title}`.slice(0, 120);
  if (link.kind === 'confirm') {
    const preimage = randomBytes(32);
    const paymentHash = toHex(ckbHash(preimage));
    const inv = await lsp.newInvoice({ amountShannons, description: desc, expirySecs: INVOICE_EXPIRY, paymentHash });
    return store.createInvoice(link.id, {
      paymentHash, invoiceAddress: inv.invoice_address, amountShannons,
      preimage: toHex(preimage), expiresAt: Date.now() + INVOICE_EXPIRY * 1000,
    });
  }
  const inv = await lsp.newInvoice({ amountShannons, description: desc, expirySecs: INVOICE_EXPIRY });
  // payment_hash comes back inside invoice result on some versions; parse via get_invoice needs hash —
  // new_invoice returns invoice_address only in 0.10.1, so decode hash from a follow-up: use parse_invoice if present.
  let paymentHash = inv.payment_hash || null;
  if (!paymentHash) {
    try { const parsed = await lsp.call('parse_invoice', { invoice: inv.invoice_address }); paymentHash = parsed.invoice?.data?.payment_hash || parsed.payment_hash || parsed.data?.payment_hash; } catch {}
  }
  if (!paymentHash) throw new Error('could not obtain payment_hash for invoice');
  return store.createInvoice(link.id, {
    paymentHash, invoiceAddress: inv.invoice_address, amountShannons,
    expiresAt: Date.now() + INVOICE_EXPIRY * 1000,
  });
}

async function ensureInvoice(link, amountShannons = null) {
  // Serialized per link: concurrent page loads must not mint duplicate
  // invoices (a payer could pay the orphaned one and never unlock).
  return withLock('ensure:' + link.id, async () => {
    const cur = store.currentInvoice(link.id);
    if (cur && cur.expires_at > Date.now() + 30_000) {
      if (!amountShannons || cur.amount_shannons === amountShannons) return cur;
    }
    const amt = amountShannons || link.amount_shannons;
    if (!amt) throw new HttpError(400, 'amount required for open-amount link');
    return createInvoiceForLink(link, amt);
  });
}

// Per-buyer invoice: each pay-page session gets its own invoice + claim token,
// so delivery unlocks only for the session that actually paid.
async function createBuyerInvoice(link, amountShannons) {
  const fresh = store.linkById(link.id);
  if (fresh.stock != null && fresh.sold >= fresh.stock) throw new HttpError(409, 'sold out');
  return createInvoiceForLink(fresh, amountShannons);
}

function publicLink(link, rates) {
  const seller = store.db.prepare('SELECT slug,name,bio FROM sellers WHERE id=?').get(link.seller_id);
  return {
    id: link.id, slug: link.slug, title: link.title, description: link.description,
    kind: link.kind, priceUsd: link.price_usd,
    priceIdr: link.price_usd ? fmtIdr(link.price_usd, rates) : null,
    amountCkb: link.amount_shannons ? shannonsToCkb(link.amount_shannons) : null,
    hasDelivery: link.delivery_type !== 'none', stock: link.stock, sold: link.sold,
    image: link.image || '',
    seller: seller ? { slug: seller.slug, name: seller.name, bio: seller.bio } : null,
    url: `/pay/${seller?.slug}/${link.slug}`,
  };
}

async function settleIfPaid(invoice) {
  // Serialized per invoice: poller, status endpoint and seller-confirm can
  // race; recordPayment is idempotent as a second line of defense.
  return withLock('settle:' + invoice.id, async () => {
    const fresh = store.invoiceById(invoice.id) || invoice;
    const link = store.linkById(fresh.link_id);
    if (!link) return fresh.status;
    const st = await lsp.getInvoice(fresh.payment_hash).catch(() => null);
    if (!st) return fresh.status;
    const status = st.status;
    if (status !== fresh.status) store.setInvoiceStatus(fresh.id, status, status === 'Paid' ? Date.now() : null);
    if (status === 'Paid' && fresh.status !== 'Paid') {
      const fee = Math.floor(fresh.amount_shannons * FEE_BPS / 10_000);
      store.recordPayment(link, { ...fresh, status }, fee);
      console.log(`[nyebrang] settled ${fresh.payment_hash} link=${link.slug} fee=${fee}`);
    }
    return status;
  });
}

// Background settlement poller (re-entrancy guarded)
let pollerBusy = false;
setInterval(async () => {
  if (pollerBusy) return;
  pollerBusy = true;
  try {
    for (const inv of store.openInvoices()) {
      // Ask the LSP before expiring locally: a payment that landed just
      // before expiry must still be credited.
      await settleIfPaid(inv).catch(() => {});
      const fresh = store.invoiceById(inv.id);
      if (fresh && fresh.status === 'Open' && fresh.expires_at < Date.now()) store.setInvoiceStatus(inv.id, 'Expired');
    }
  } catch (e) { console.error('[poller]', e.message); }
  finally { pollerBusy = false; }
}, 2500);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.yml': 'text/yaml', '.yaml': 'text/yaml' };
const { gzipSync } = await import('node:zlib');
const gzCache = new Map();
async function serveStatic(req, res, pathname) {
  let p = pathname === '/' ? '/index.html' : pathname;
  try { p = decodeURIComponent(p); } catch { /* keep raw path */ }
  const webRoot = join(ROOT, 'web');
  const file = join(webRoot, p);
  if (file !== webRoot && !file.startsWith(webRoot + '/')) {
    res.writeHead(404); return res.end('not found');
  }
  try {
    const s = await stat(file);
    if (!s.isFile()) throw 0;
    const ext = extname(file);
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Resource-Policy': 'same-origin',
    };
    if (ext === '.js' || ext === '.css' || ext === '.wasm') headers['Cache-Control'] = 'public, max-age=3600';
    if (/\bgzip\b/.test(req.headers['accept-encoding'] || '') && ['.js', '.mjs', '.css', '.html', '.json', '.wasm', '.svg'].includes(ext)) {
      let gz = gzCache.get(file);
      if (!gz || gz.mtime !== s.mtimeMs) { gz = { mtime: s.mtimeMs, body: gzipSync(await readFile(file), { level: 9 }) }; gzCache.set(file, gz); }
      headers['Content-Encoding'] = 'gzip';
      res.writeHead(200, headers);
      return res.end(gz.body);
    }
    const data = await readFile(file);
    res.writeHead(200, headers);
    res.end(data);
  } catch {
    // SPA fallback
    try {
      const data = await readFile(join(ROOT, 'web', 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' });
      res.end(data);
    } catch { res.writeHead(404); res.end('not found'); }
  }
}

const server = createServer(async (req, res) => {
  // A client aborting mid-response must never crash the API process.
  res.on('error', () => {});
  req.on('error', () => {});
  res._corsOrigin = corsOrigin(req);
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return json(res, 400, { error: 'bad request' }); }
  const path = url.pathname;
  if (req.method === 'OPTIONS') return json(res, 204, {});
  try {
    if (path === '/ckb-rpc' && req.method === 'POST') {
      rateLimit(req, 'ckb-rpc', 240);
      const body = await readBody(req);
      if (!body || typeof body !== 'object' || typeof body.method !== 'string') {
        return json(res, 400, { error: 'JSON-RPC body with a method is required' });
      }
      const upstream = process.env.CKB_RPC_URL || 'https://testnet.ckb.dev/rpc';
      const t0 = Date.now();
      let r;
      try {
        r = await fetch(upstream, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body), signal: AbortSignal.timeout(15_000),
        });
      } catch {
        return json(res, 502, { error: 'upstream CKB RPC unavailable' });
      }
      const text = await r.text();
      console.log(`[ckb-rpc] ${body.method} ${r.status} ${Date.now() - t0}ms`);
      const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', Vary: 'Origin' };
      if (res._corsOrigin) headers['Access-Control-Allow-Origin'] = res._corsOrigin;
      res.writeHead(r.status, headers);
      return res.end(text);
    }
    if (!path.startsWith('/api/')) {
      return serveStatic(req, res, path).catch(() => {
        try { if (!res.headersSent) { res.writeHead(500); res.end('error'); } } catch {}
      });
    }
    const rates = await getRates();

    if (path === '/api/config' && req.method === 'GET') {
      const info = await lsp.nodeInfo().catch(() => lspInfo);
      const payerUp = await demoPayer.nodeInfo().then(() => true).catch(() => false);
      const peerId = process.env.LSP_PEER_ID || 'QmQgti7Xwy8ckUAirpzLHWw7kRd4HyVysEVcDiLTGy3cXi';
      return json(res, 200, {
        network: 'testnet', lspPubkey: info?.pubkey, lspWsUrl: LSP_WS_URL,
        ckbRpcUrl: process.env.CKB_RPC_PUBLIC_URL || 'https://testnet.ckb.dev/rpc',
        lspPeerId: peerId,
        lspMultiaddr: process.env.LSP_MULTIADDR || `/ip4/127.0.0.1/tcp/8228/ws/p2p/${peerId}`,
        demoPayer: payerUp, feeBps: FEE_BPS, rates,
      });
    }
    if (path === '/api/rates' && req.method === 'GET') return json(res, 200, rates);

    if (path === '/api/sellers' && req.method === 'POST') {
      rateLimit(req, 'sellers', 5);
      const b = await readBody(req);
      const name = reqStr(b.name, 60);
      if (!name) return json(res, 400, { error: 'name required (1-60 chars)' });
      return json(res, 201, store.createSeller(name, reqStr(b.bio, 300)));
    }
    const storefront = path.match(/^\/api\/store\/([\w-]+)$/);
    if (storefront && req.method === 'GET') {
      const seller = store.sellerBySlug(storefront[1]);
      if (!seller) return json(res, 404, { error: 'seller not found' });
      const links = store.linksBySeller(seller.id).map((l) => publicLink(l, rates));
      const { payout_address, ...publicSeller } = seller;
      return json(res, 200, { seller: publicSeller, links });
    }

    if (path === '/api/links' && req.method === 'POST') {
      const seller = authSeller(req); if (!seller) return json(res, 401, { error: 'auth required' });
      rateLimit(req, 'links', 20);
      const b = await readBody(req);
      const title = reqStr(b.title, 80);
      if (!title) return json(res, 400, { error: 'title required (1-80 chars)' });
      if (b.kind != null && !['instant', 'confirm', 'tip'].includes(b.kind)) return json(res, 400, { error: 'kind must be instant, confirm, or tip' });
      const kind = b.kind || 'instant';
      const priceUsd = kind === 'tip' ? null : reqNum(b.priceUsd, 0.05, 10_000);
      if (kind !== 'tip' && priceUsd == null) return json(res, 400, { error: 'priceUsd must be a number between 0.05 and 10000' });
      let stock = null;
      if (b.stock != null) {
        stock = reqNum(b.stock, 1, 100_000);
        if (stock == null || !Number.isInteger(stock)) return json(res, 400, { error: 'stock must be a positive integer' });
      }
      const deliveryPayload = typeof b.delivery?.payload === 'string' ? b.delivery.payload.slice(0, 2000) : '';
      // Product photo: a same-origin assets/ path or an https URL only.
      const image = typeof b.image === 'string' && b.image.length <= 300 && (/^assets\/[\w.-]+$/.test(b.image) || /^https:\/\/[^\s"'<>]+$/.test(b.image)) ? b.image : '';
      const amountShannons = priceUsd ? usdToShannons(priceUsd, rates) : null;
      const link = store.createLink(seller.id, {
        title, description: reqStr(b.description, 300), kind, priceUsd, amountShannons,
        rate: rates, deliveryType: deliveryPayload ? 'text' : 'none',
        deliveryPayload, stock, image,
      });
      const invoice = kind === 'tip' ? null : await ensureInvoice(link);
      return json(res, 201, { link: publicLink(link, rates), invoice: invoice && pubInvoice(invoice) });
    }

    const linkMatch = path.match(/^\/api\/links\/([\w-]+)(?:\/(\w+))?$/);
    if (linkMatch) {
      const link = store.linkById(linkMatch[1]);
      if (!link) return json(res, 404, { error: 'link not found' });
      const action = linkMatch[2];
      if (!action && req.method === 'GET') {
        const invoice = link.kind === 'tip' ? store.currentInvoice(link.id) : await ensureInvoice(link).catch(() => null);
        return json(res, 200, { link: publicLink(link, rates), invoice: invoice && pubInvoice(invoice) });
      }
      if (action === 'invoice' && req.method === 'POST') {
        rateLimit(req, 'invoice', 30);
        const b = await readBody(req);
        let amt;
        if (link.kind === 'tip') {
          const usd = b.amountUsd != null ? reqNum(b.amountUsd, 0.05, 10_000) : null;
          const ckb = b.amountCkb != null ? reqNum(b.amountCkb, 0.1, 1_000_000) : null;
          if (usd == null && ckb == null) return json(res, 400, { error: 'amountUsd (0.05-10000) or amountCkb (0.1-1000000) required' });
          amt = usd != null ? usdToShannons(usd, rates) : Math.round(ckb * 1e8);
        } else {
          // Fixed-price links: a buyer-chosen amount must never mint a cheap
          // invoice that unlocks full-price delivery.
          amt = link.amount_shannons;
          if (b.amountUsd != null) {
            const usd = reqNum(b.amountUsd, 0.05, 10_000);
            if (usd == null || usdToShannons(usd, rates) !== amt) return json(res, 400, { error: 'amount does not match link price' });
          }
          if (b.amountCkb != null && Math.round(Number(b.amountCkb) * 1e8) !== amt) {
            return json(res, 400, { error: 'amount does not match link price' });
          }
        }
        const invoice = await createBuyerInvoice(link, amt);
        return json(res, 200, { invoice: pubInvoice(invoice, { claim: true }) });
      }
      if (action === 'status' && req.method === 'GET') {
        const invoiceId = url.searchParams.get('invoice');
        const claim = url.searchParams.get('claim') || '';
        let inv = null;
        if (invoiceId) {
          inv = store.invoiceById(invoiceId);
          if (!inv || inv.link_id !== link.id) return json(res, 404, { error: 'invoice not found' });
        } else {
          inv = store.currentInvoice(link.id) || latestInvoice(link.id);
        }
        if (!inv) return json(res, 200, { status: 'NoInvoice' });
        const status = await settleIfPaid(inv);
        const fresh = store.invoiceById(inv.id);
        // Delivery unlocks only for the session holding this invoice's claim
        // token — a bare status poll after someone else paid reveals nothing.
        const unlocked = status === 'Paid' && fresh.claim_token && claim === fresh.claim_token;
        return json(res, 200, {
          status, invoice: pubInvoice(fresh),
          delivery: unlocked && link.delivery_type !== 'none' ? link.delivery_payload : null,
          awaitingConfirm: status === 'Received',
        });
      }
      if (action === 'confirm' && req.method === 'POST') {
        const seller = authSeller(req); if (!seller || seller.id !== link.seller_id) return json(res, 401, { error: 'seller auth required' });
        const b = await readBody(req).catch(() => ({}));
        let inv = null;
        if (b.invoiceId) {
          inv = store.invoiceById(b.invoiceId);
          if (!inv || inv.link_id !== link.id) return json(res, 404, { error: 'invoice not found' });
        } else {
          inv = store.currentInvoice(link.id);
        }
        if (!inv || inv.status !== 'Received' || !inv.preimage) return json(res, 409, { error: 'no held payment to confirm' });
        try {
          await lsp.settleInvoice(inv.payment_hash, inv.preimage);
        } catch (e) {
          // Double-confirm: the LSP may reject a second settle while the
          // first is already Paid — treat that as success, not a 500.
          const st = await lsp.getInvoice(inv.payment_hash).catch(() => null);
          if (!st || st.status !== 'Paid') throw e;
        }
        // The LSP can lag a moment before get_invoice reports Paid; retry
        // briefly so the confirm response (and the buyer's next poll) sees
        // the settled state instead of a stale Received.
        let status = await settleIfPaid(store.invoiceById(inv.id));
        for (let i = 0; i < 5 && status !== 'Paid'; i++) {
          await new Promise(r => setTimeout(r, 700));
          status = await settleIfPaid(store.invoiceById(inv.id));
        }
        return json(res, 200, { status });
      }
    }

    if (path === '/api/demo/pay' && req.method === 'POST') {
      rateLimit(req, 'demo-pay', 20);
      const { linkId, invoiceId } = await readBody(req);
      const link = store.linkById(linkId); if (!link) return json(res, 404, { error: 'link not found' });
      // Demo payer only pays the seeded demo store's links (judges create
      // links as the demo seller), capped at the $20 demo ticket size.
      const seller = store.db.prepare('SELECT slug FROM sellers WHERE id=?').get(link.seller_id);
      if (!seller || seller.slug !== 'sari-surf-bali') return json(res, 403, { error: 'demo payer only pays demo-store links' });
      let inv = null;
      if (invoiceId) {
        inv = store.invoiceById(invoiceId);
        if (!inv || inv.link_id !== link.id) return json(res, 404, { error: 'invoice not found' });
      } else {
        inv = store.currentInvoice(link.id);
      }
      if (!inv) return json(res, 409, { error: 'no open invoice' });
      if (inv.amount_shannons > usdToShannons(20, rates)) return json(res, 403, { error: 'demo payer cap is $20 per payment' });
      return await withLock('demopay:' + inv.id, async () => {
        const fresh = store.invoiceById(inv.id);
        if (fresh.status === 'Paid' || fresh.status === 'Received') {
          return json(res, 200, { paymentHash: fresh.payment_hash, status: fresh.status, demo: true, already: true });
        }
        if (fresh.status !== 'Open') return json(res, 409, { error: 'invoice is not open' });
        // Self-heal payer liquidity: demo payments drain the payer's channel
        // toward the LSP, so after a big ticket the next payment fails to
        // route. If the payer's largest single-channel outbound is below this
        // invoice, keysend the shortfall back from the LSP (same channel,
        // seconds, no on-chain tx) and then pay. Bounded + local RPC only.
        try {
          const need = Number(BigInt(fresh.amount_shannons)) / 1e8;
          const chans = (await demoPayer.listChannels()).channels || [];
          let outbound = chans.filter(c => c.state.state_name === 'ChannelReady')
            .reduce((s, c) => Math.max(s, Number(BigInt(c.local_balance)) / 1e8), 0);
          // fnn's effective routable outbound runs ~10% below local_balance
          // (reserves/pending), so keep a wide margin above the ticket.
          const target = need * 1.15 + 500;
          console.log(`[demo-pay] payer outbound ${outbound.toFixed(1)} CKB, need ${need.toFixed(1)}, target ${target.toFixed(1)}`);
          if (outbound < target) {
            const payerInfo = await demoPayer.nodeInfo();
            // fnn pathfinding needs ONE LSP channel covering the keysend,
            // so bound each chunk by the LSP's largest single channel
            // toward the payer (a flat 300 CKB chunk failed with "no path
            // found" once every LSP channel held <300 CKB). Loop a few
            // chunks until the target is met; bigger shortfalls are
            // rebalance.mjs's job.
            for (let i = 0; i < 4 && outbound < target; i++) {
              const lspChans = (await lsp.listChannels()).channels || [];
              const maxSingle = lspChans
                .filter(c => c.state.state_name === 'ChannelReady' && c.pubkey === payerInfo.pubkey)
                .reduce((s, c) => Math.max(s, Number(BigInt(c.local_balance)) / 1e8), 0);
              const topUp = Math.floor(Math.min(300, target - outbound + 100, maxSingle * 0.7));
              if (topUp < 50) { console.log(`[demo-pay] LSP max single ${maxSingle.toFixed(1)} CKB too small to keysend; leaving to rebalance`); break; }
              console.log(`[demo-pay] payer outbound ${outbound.toFixed(1)} < target ${target.toFixed(1)} — keysend ${topUp} CKB from LSP`);
              await lsp.call('send_payment', {
                target_pubkey: payerInfo.pubkey,
                amount: '0x' + (BigInt(topUp) * 100000000n).toString(16),
                keysend: true,
              });
              await new Promise(r => setTimeout(r, 4000));
              const chans2 = (await demoPayer.listChannels()).channels || [];
              outbound = chans2.filter(c => c.state.state_name === 'ChannelReady')
                .reduce((s, c) => Math.max(s, Number(BigInt(c.local_balance)) / 1e8), 0);
            }
          }
        } catch (e) { console.error('[demo-pay] liquidity top-up failed:', e.message); }
        let pay;
        try {
          pay = await Promise.race([
            demoPayer.sendPaymentInvoice(fresh.invoice_address),
            new Promise((_, rej) => setTimeout(() => rej(new Error('demo payer timed out')), 60000)),
          ]);
        } catch (e) {
          console.error('[demo-pay]', e.message);
          // Routing failed (drained/stuck channel): kick the liquidity
          // rebalance in the background (keysend + fresh channel if needed)
          // so the judge's retry lands on a routable path. Single-flight via
          // rebalance.mjs's own lockfile; local testnet script only.
          try {
            const child = spawn('node', [join(ROOT, 'deploy/free/rebalance.mjs')], { detached: true, stdio: 'ignore' });
            child.unref();
          } catch {}
          return json(res, 502, { error: 'demo payer could not route this payment right now — try the browser wallet or retry shortly' });
        }
        return json(res, 200, { paymentHash: pay.payment_hash, status: pay.status, demo: true });
      });
    }

    if (path === '/api/demo/login' && req.method === 'POST') {
      // Testnet demo only: returns the seeded demo seller's token so judges
      // can open the dashboard without signup. Production auth = passkey/OTP.
      // Slug is fixed: never hand out another seller's token.
      rateLimit(req, 'demo-login', 30);
      await readBody(req).catch(() => ({}));
      const seller = store.db.prepare('SELECT * FROM sellers WHERE slug=?').get('sari-surf-bali');
      if (!seller) return json(res, 404, { error: 'demo seller not seeded' });
      return json(res, 200, { id: seller.id, slug: seller.slug, name: seller.name, token: seller.token, demo: true });
    }
    // NOTE: /api/demo/rebalance was removed — it let anyone keysend arbitrary
    // LSP liquidity to the demo payer. Rebalancing runs locally via
    // deploy/free/rebalance.mjs (direct RPC), never over the public API.

    if (path === '/api/dashboard' && req.method === 'GET') {
      const seller = authSeller(req); if (!seller) return json(res, 401, { error: 'auth required' });
      const bal = store.sellerBalance(seller.id);
      return json(res, 200, {
        seller: { slug: seller.slug, name: seller.name, bio: seller.bio, payoutAddress: seller.payout_address },
        balance: { availableCkb: shannonsToCkb(bal.availableShannons), earnedCkb: shannonsToCkb(bal.earnedShannons), withdrawnCkb: shannonsToCkb(bal.withdrawnShannons) },
        links: store.linksBySeller(seller.id).map((l) => {
          const inv = store.currentInvoice(l.id);
          return {
            ...publicLink(l, rates),
            invoiceStatus: inv ? inv.status : null,
            invoiceAmountCkb: inv ? shannonsToCkb(inv.amount_shannons) : null,
            heldInvoices: store.heldInvoices(l.id).map((h) => ({ id: h.id, amountCkb: shannonsToCkb(h.amount_shannons), createdAt: h.created_at })),
          };
        }),
        payments: store.paymentsBySeller(seller.id).map((p) => ({
          id: p.id, linkTitle: p.link_title, amountCkb: shannonsToCkb(p.amount_shannons),
          feeCkb: shannonsToCkb(p.fee_shannons), netCkb: shannonsToCkb(p.net_shannons),
          paymentHash: p.payment_hash, settledAt: p.settled_at,
        })),
        withdrawals: store.withdrawalsBySeller(seller.id).map((w) => ({
          id: w.id, address: w.address, amountCkb: shannonsToCkb(w.amount_shannons), txHash: w.tx_hash, status: w.status, createdAt: w.created_at,
        })),
      });
    }

    if (path === '/api/withdraw' && req.method === 'POST') {
      const seller = authSeller(req); if (!seller) return json(res, 401, { error: 'auth required' });
      rateLimit(req, 'withdraw', 5);
      const { address, amountCkb } = await readBody(req);
      const amtCkb = reqNum(amountCkb, 61, 2000);
      if (typeof address !== 'string' || !/^ckt1[0-9a-z]{30,}$/i.test(address.trim())) {
        return json(res, 400, { error: 'a valid CKB testnet address (ckt1…) is required' });
      }
      if (amtCkb == null) return json(res, 400, { error: 'amountCkb must be between 61 and 2000 (CKB cell minimum / demo cap)' });
      const amt = Math.round(amtCkb * 1e8);
      // Serialized per seller + balance reserves pending/sent withdrawals, so
      // concurrent or repeated requests cannot spend the same credit twice.
      return await withLock('withdraw:' + seller.id, async () => {
        const bal = store.sellerBalance(seller.id);
        if (amt > bal.availableShannons) return json(res, 409, { error: 'insufficient balance' });
        const wid = store.createWithdrawal(seller.id, address.trim(), amt);
        try {
          const hash = await sendCkb(address.trim(), amt);
          store.setWithdrawal(wid, 'sent', hash);
          trackWithdrawal(wid, hash);
          return json(res, 200, { withdrawalId: wid, txHash: hash, status: 'sent' });
        } catch (e) {
          store.setWithdrawal(wid, 'failed');
          console.error('[withdraw]', e.message);
          return json(res, 502, { error: 'withdrawal could not be sent — please retry' });
        }
      });
    }

    if (path === '/api/lsp/status' && req.method === 'GET') {
      const [info, chs, peers] = await Promise.all([
        lsp.nodeInfo().catch(() => null), lsp.listChannels().catch(() => ({ channels: [] })), lsp.listPeers().catch(() => ({ peers: [] })),
      ]);
      const channels = (chs.channels || []).map((c) => ({
        id: c.channel_id, state: c.state?.state_name, peer: c.pubkey,
        localCkb: shannonsToCkb(c.local_balance), remoteCkb: shannonsToCkb(c.remote_balance),
        outpoint: c.channel_outpoint,
      }));
      return json(res, 200, {
        version: info?.version, pubkey: info?.pubkey, peers: (peers.peers || []).length,
        channels, payoutWallet: getPayoutAddress(), payoutBalanceCkb: await payoutBalanceCkb().catch(() => null),
      });
    }

    // Known API paths with the wrong method get a clean 405, not a 404.
    const knownApi = path === '/api/config' || path === '/api/rates' || path === '/api/dashboard'
      || path === '/api/lsp/status' || /^\/api\/(store|links)\//.test(path) || path === '/api/links';
    if (knownApi) return json(res, 405, { error: 'method not allowed' });
    return json(res, 404, { error: 'not found' });
  } catch (e) {
    if (e instanceof HttpError) return json(res, e.status, { error: e.message });
    console.error('[api]', path, e.message);
    return json(res, 500, { error: 'internal error — please retry' });
  }
});

function pubInvoice(inv, { claim = false } = {}) {
  const out = {
    id: inv.id, paymentHash: inv.payment_hash, invoiceAddress: inv.invoice_address,
    amountCkb: shannonsToCkb(inv.amount_shannons), status: inv.status,
    expiresAt: inv.expires_at, paidAt: inv.paid_at, createdAt: inv.created_at,
  };
  if (claim) out.claimToken = inv.claim_token;
  return out;
}
function latestInvoice(linkId) {
  return store.db.prepare('SELECT * FROM invoices WHERE link_id=? ORDER BY created_at DESC LIMIT 1').get(linkId);
}

// Last-resort guards: a stray rejection must log, not kill the demo mid-judging.
process.on('unhandledRejection', (e) => console.error('[unhandledRejection]', e?.message || e));
process.on('uncaughtException', (e) => console.error('[uncaughtException]', e?.message || e));

server.listen(PORT, '127.0.0.1', () => console.log(`[nyebrang] http://127.0.0.1:${PORT}`));
