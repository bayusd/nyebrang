// Nyebrang backend — payment links settled on Fiber Network (testnet demo).
// Wraps our fnn LSP node: invoice lifecycle, settlement polling, merchant
// ledger, pay-to-unlock delivery, L1 withdrawals. Demo-grade seller auth
// (bearer token); production would use passkey/OTP — labeled honestly.
import { createServer } from 'node:http';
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

const json = (res, code, obj) => {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' });
  res.end(body);
};
const readBody = (req) => new Promise((resolve) => {
  let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); } });
});
const authSeller = (req) => {
  const t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return t ? store.sellerByToken(t) : null;
};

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
  const cur = store.currentInvoice(link.id);
  if (cur && cur.expires_at > Date.now() + 30_000) {
    if (!amountShannons || cur.amount_shannons === amountShannons) return cur;
  }
  const amt = amountShannons || link.amount_shannons;
  if (!amt) throw new Error('amount required for open-amount link');
  return createInvoiceForLink(link, amt);
}

function publicLink(link, rates) {
  const seller = store.db.prepare('SELECT slug,name,bio FROM sellers WHERE id=?').get(link.seller_id);
  return {
    id: link.id, slug: link.slug, title: link.title, description: link.description,
    kind: link.kind, priceUsd: link.price_usd,
    priceIdr: link.price_usd ? fmtIdr(link.price_usd, rates) : null,
    amountCkb: link.amount_shannons ? shannonsToCkb(link.amount_shannons) : null,
    hasDelivery: link.delivery_type !== 'none', stock: link.stock, sold: link.sold,
    seller: seller ? { slug: seller.slug, name: seller.name, bio: seller.bio } : null,
    url: `/pay/${seller?.slug}/${link.slug}`,
  };
}

async function settleIfPaid(invoice) {
  const link = store.linkById(invoice.link_id);
  const st = await lsp.getInvoice(invoice.payment_hash).catch(() => null);
  if (!st) return invoice.status;
  const status = st.status;
  if (status !== invoice.status) store.setInvoiceStatus(invoice.id, status, status === 'Paid' ? Date.now() : null);
  if (status === 'Paid' && invoice.status !== 'Paid') {
    const fee = Math.floor(invoice.amount_shannons * FEE_BPS / 10_000);
    store.recordPayment(link, { ...invoice, status }, fee);
    console.log(`[nyebrang] settled ${invoice.payment_hash} link=${link.slug} fee=${fee}`);
  }
  return status;
}

// Background settlement poller
setInterval(async () => {
  try {
    for (const inv of store.openInvoices()) {
      if (inv.expires_at < Date.now() && inv.status === 'Open') { store.setInvoiceStatus(inv.id, 'Expired'); continue; }
      await settleIfPaid(inv).catch(() => {});
    }
  } catch (e) { console.error('[poller]', e.message); }
}, 2500);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.yml': 'text/yaml', '.yaml': 'text/yaml' };
const { gzipSync } = await import('node:zlib');
const gzCache = new Map();
async function serveStatic(req, res, pathname) {
  let p = pathname === '/' ? '/index.html' : pathname;
  const file = join(ROOT, 'web', p);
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
  const url = new URL(req.url, 'http://x');
  const path = url.pathname;
  if (req.method === 'OPTIONS') return json(res, 204, {});
  try {
    if (path === '/ckb-rpc' && req.method === 'POST') {
      const body = await readBody(req);
      const upstream = process.env.CKB_RPC_URL || 'https://testnet.ckb.dev/rpc';
      const t0 = Date.now();
      const r = await fetch(upstream, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const text = await r.text();
      console.log(`[ckb-rpc] ${body.method} ${r.status} ${Date.now() - t0}ms`);
      res.writeHead(r.status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' });
      return res.end(text);
    }
    if (!path.startsWith('/api/')) return serveStatic(req, res, path);
    const rates = await getRates();

    if (path === '/api/config') {
      const info = await lsp.nodeInfo().catch(() => lspInfo);
      const peerId = process.env.LSP_PEER_ID || 'QmQgti7Xwy8ckUAirpzLHWw7kRd4HyVysEVcDiLTGy3cXi';
      return json(res, 200, {
        network: 'testnet', lspPubkey: info?.pubkey, lspWsUrl: LSP_WS_URL,
        ckbRpcUrl: process.env.CKB_RPC_PUBLIC_URL || 'https://testnet.ckb.dev/rpc',
        lspPeerId: peerId,
        lspMultiaddr: process.env.LSP_MULTIADDR || `/ip4/127.0.0.1/tcp/8228/ws/p2p/${peerId}`,
        demoPayer: true, feeBps: FEE_BPS, rates,
      });
    }
    if (path === '/api/rates') return json(res, 200, rates);

    if (path === '/api/sellers' && req.method === 'POST') {
      const { name, bio } = await readBody(req);
      if (!name) return json(res, 400, { error: 'name required' });
      return json(res, 201, store.createSeller(name, bio || ''));
    }
    const storefront = path.match(/^\/api\/store\/([\w-]+)$/);
    if (storefront) {
      const seller = store.sellerBySlug(storefront[1]);
      if (!seller) return json(res, 404, { error: 'seller not found' });
      const links = store.linksBySeller(seller.id).map((l) => publicLink(l, rates));
      return json(res, 200, { seller, links });
    }

    if (path === '/api/links' && req.method === 'POST') {
      const seller = authSeller(req); if (!seller) return json(res, 401, { error: 'auth required' });
      const b = await readBody(req);
      if (!b.title) return json(res, 400, { error: 'title required' });
      const kind = ['instant', 'confirm', 'tip'].includes(b.kind) ? b.kind : 'instant';
      const priceUsd = kind === 'tip' ? null : Number(b.priceUsd);
      if (kind !== 'tip' && !(priceUsd > 0)) return json(res, 400, { error: 'priceUsd required' });
      const amountShannons = priceUsd ? usdToShannons(priceUsd, rates) : null;
      const link = store.createLink(seller.id, {
        title: b.title, description: b.description || '', kind, priceUsd, amountShannons,
        rate: rates, deliveryType: b.delivery?.payload ? 'text' : 'none',
        deliveryPayload: b.delivery?.payload || '', stock: b.stock ?? null,
      });
      const invoice = kind === 'tip' ? null : await ensureInvoice(link);
      return json(res, 201, { link: publicLink(link, rates), invoice: invoice && pubInvoice(invoice) });
    }

    const linkMatch = path.match(/^\/api\/links\/([\w-]+)(?:\/(\w+))?$/);
    if (linkMatch) {
      const link = store.linkById(linkMatch[1]);
      if (!link) return json(res, 404, { error: 'link not found' });
      const action = linkMatch[2];
      if (!action) {
        const invoice = link.kind === 'tip' ? store.currentInvoice(link.id) : await ensureInvoice(link).catch(() => null);
        return json(res, 200, { link: publicLink(link, rates), invoice: invoice && pubInvoice(invoice) });
      }
      if (action === 'invoice' && req.method === 'POST') {
        const b = await readBody(req);
        const amt = b.amountUsd ? usdToShannons(Number(b.amountUsd), rates) : (b.amountCkb ? Math.round(Number(b.amountCkb) * 1e8) : null);
        const invoice = await ensureInvoice(link, amt);
        return json(res, 200, { invoice: pubInvoice(invoice) });
      }
      if (action === 'status') {
        const inv = store.currentInvoice(link.id) || latestInvoice(link.id);
        if (!inv) return json(res, 200, { status: 'NoInvoice' });
        const status = await settleIfPaid(inv);
        const fresh = store.invoiceById(inv.id);
        const unlocked = status === 'Paid';
        return json(res, 200, {
          status, invoice: pubInvoice(fresh),
          delivery: unlocked && link.delivery_type !== 'none' ? link.delivery_payload : null,
          awaitingConfirm: status === 'Received',
        });
      }
      if (action === 'confirm' && req.method === 'POST') {
        const seller = authSeller(req); if (!seller || seller.id !== link.seller_id) return json(res, 401, { error: 'seller auth required' });
        const inv = store.currentInvoice(link.id);
        if (!inv || inv.status !== 'Received' || !inv.preimage) return json(res, 409, { error: 'no held payment to confirm' });
        await lsp.settleInvoice(inv.payment_hash, inv.preimage);
        const status = await settleIfPaid(store.invoiceById(inv.id));
        return json(res, 200, { status });
      }
    }

    if (path === '/api/demo/pay' && req.method === 'POST') {
      const { linkId } = await readBody(req);
      const link = store.linkById(linkId); if (!link) return json(res, 404, { error: 'link not found' });
      const inv = store.currentInvoice(link.id); if (!inv) return json(res, 409, { error: 'no open invoice' });
      const pay = await demoPayer.sendPaymentInvoice(inv.invoice_address);
      return json(res, 200, { paymentHash: pay.payment_hash, status: pay.status, demo: true });
    }

    if (path === '/api/demo/login' && req.method === 'POST') {
      // Testnet demo only: returns the seeded demo seller's token so judges
      // can open the dashboard without signup. Production auth = passkey/OTP.
      const { slug } = await readBody(req);
      const seller = store.db.prepare('SELECT * FROM sellers WHERE slug=?').get(slug || 'sari-surf-bali');
      if (!seller) return json(res, 404, { error: 'demo seller not seeded' });
      return json(res, 200, { id: seller.id, slug: seller.slug, name: seller.name, token: seller.token, demo: true });
    }

    if (path === '/api/demo/rebalance' && req.method === 'POST') {
      // Demo housekeeping: LSP keysends testnet CKB back to the demo payer so
      // judges can repeat payments. Real channel payment, labeled demo-only.
      const { amountCkb } = await readBody(req);
      const amt = Math.round(Number(amountCkb || 1000) * 1e8);
      const demoInfo = await demoPayer.nodeInfo();
      const pay = await lsp.call('send_payment', { target_pubkey: demoInfo.pubkey, amount: '0x' + amt.toString(16), keysend: true });
      return json(res, 200, { paymentHash: pay.payment_hash, status: pay.status, demo: true });
    }

    if (path === '/api/dashboard') {
      const seller = authSeller(req); if (!seller) return json(res, 401, { error: 'auth required' });
      const bal = store.sellerBalance(seller.id);
      return json(res, 200, {
        seller: { slug: seller.slug, name: seller.name, bio: seller.bio, payoutAddress: seller.payout_address },
        balance: { availableCkb: shannonsToCkb(bal.availableShannons), earnedCkb: shannonsToCkb(bal.earnedShannons), withdrawnCkb: shannonsToCkb(bal.withdrawnShannons) },
        links: store.linksBySeller(seller.id).map((l) => {
          const inv = store.currentInvoice(l.id);
          return { ...publicLink(l, rates), invoiceStatus: inv ? inv.status : null, invoiceAmountCkb: inv ? shannonsToCkb(inv.amount_shannons) : null };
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
      const { address, amountCkb } = await readBody(req);
      const amt = Math.round(Number(amountCkb) * 1e8);
      if (!address || !(amt >= 61 * 1e8)) return json(res, 400, { error: 'address + amountCkb >= 61 required (CKB cell minimum)' });
      const bal = store.sellerBalance(seller.id);
      if (amt > bal.availableShannons) return json(res, 409, { error: 'insufficient balance' });
      const wid = store.createWithdrawal(seller.id, address, amt);
      try {
        const hash = await sendCkb(address, amt);
        store.setWithdrawal(wid, 'sent', hash);
        waitCommitted(hash).then((ok) => store.setWithdrawal(wid, ok ? 'committed' : 'failed', hash));
        return json(res, 200, { withdrawalId: wid, txHash: hash, status: 'sent' });
      } catch (e) {
        store.setWithdrawal(wid, 'failed');
        return json(res, 500, { error: String(e.message || e).slice(0, 300) });
      }
    }

    if (path === '/api/lsp/status') {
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

    return json(res, 404, { error: 'not found' });
  } catch (e) {
    console.error('[api]', path, e.message);
    return json(res, 500, { error: String(e.message || e).slice(0, 300) });
  }
});

function pubInvoice(inv) {
  return {
    id: inv.id, paymentHash: inv.payment_hash, invoiceAddress: inv.invoice_address,
    amountCkb: shannonsToCkb(inv.amount_shannons), status: inv.status,
    expiresAt: inv.expires_at, paidAt: inv.paid_at,
  };
}
function latestInvoice(linkId) {
  return store.db.prepare('SELECT * FROM invoices WHERE link_id=? ORDER BY created_at DESC LIMIT 1').get(linkId);
}

server.listen(PORT, () => console.log(`[nyebrang] http://127.0.0.1:${PORT}`));
