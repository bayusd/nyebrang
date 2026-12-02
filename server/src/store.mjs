// SQLite store (node:sqlite). Demo-grade schema; amounts in shannons (integers).
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID } from 'node:crypto';

export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS sellers (
      id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      bio TEXT DEFAULT '', token TEXT NOT NULL, payout_address TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS links (
      id TEXT PRIMARY KEY, seller_id TEXT NOT NULL REFERENCES sellers(id),
      slug TEXT NOT NULL, title TEXT NOT NULL, description TEXT DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'instant',          -- instant | confirm | tip
      price_usd REAL,                                  -- null = open amount (tip)
      amount_shannons INTEGER,                         -- fixed-price links
      rate_json TEXT DEFAULT '{}',
      delivery_type TEXT NOT NULL DEFAULT 'none',      -- none | text
      delivery_payload TEXT DEFAULT '',
      stock INTEGER, sold INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL, UNIQUE(seller_id, slug)
    );
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY, link_id TEXT NOT NULL REFERENCES links(id),
      payment_hash TEXT UNIQUE NOT NULL, invoice_address TEXT NOT NULL,
      amount_shannons INTEGER NOT NULL, preimage TEXT,  -- hold invoices only; never exposed via API
      status TEXT NOT NULL DEFAULT 'Open',              -- Open | Received | Paid | Expired | Cancelled
      created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, paid_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY, link_id TEXT NOT NULL, invoice_id TEXT NOT NULL,
      payment_hash TEXT NOT NULL, amount_shannons INTEGER NOT NULL,
      fee_shannons INTEGER NOT NULL, net_shannons INTEGER NOT NULL,
      settled_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS withdrawals (
      id TEXT PRIMARY KEY, seller_id TEXT NOT NULL, address TEXT NOT NULL,
      amount_shannons INTEGER NOT NULL, tx_hash TEXT, status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL
    );
  `);
  // Migrations for DBs created before these columns/indexes existed.
  const invCols = db.prepare(`PRAGMA table_info(invoices)`).all().map((c) => c.name);
  if (!invCols.includes('claim_token')) db.exec(`ALTER TABLE invoices ADD COLUMN claim_token TEXT`);
  const linkCols = db.prepare(`PRAGMA table_info(links)`).all().map((c) => c.name);
  if (!linkCols.includes('image')) db.exec(`ALTER TABLE links ADD COLUMN image TEXT DEFAULT ''`);
  try { db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id)`); }
  catch { /* pre-existing duplicate payments: recordPayment() guards in code instead */ }
  const now = () => Date.now();
  const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'item';
  return {
    db,
    createSeller(name, bio = '') {
      const id = randomUUID();
      let slug = slugify(name);
      if (db.prepare('SELECT 1 FROM sellers WHERE slug=?').get(slug)) slug += '-' + randomBytes(2).toString('hex');
      const token = randomBytes(24).toString('hex');
      db.prepare('INSERT INTO sellers (id,slug,name,bio,token,created_at) VALUES (?,?,?,?,?,?)')
        .run(id, slug, name, bio, token, now());
      return { id, slug, name, bio, token };
    },
    sellerByToken(token) { return db.prepare('SELECT * FROM sellers WHERE token=?').get(token); },
    sellerBySlug(slug) { return db.prepare('SELECT id,slug,name,bio,payout_address,created_at FROM sellers WHERE slug=?').get(slug); },
    setPayoutAddress(sellerId, address) { db.prepare('UPDATE sellers SET payout_address=? WHERE id=?').run(address, sellerId); },
    createLink(sellerId, { title, description = '', kind = 'instant', priceUsd = null, amountShannons = null, rate = {}, deliveryType = 'none', deliveryPayload = '', stock = null, image = '' }) {
      const id = randomUUID();
      let slug = slugify(title);
      if (db.prepare('SELECT 1 FROM links WHERE seller_id=? AND slug=?').get(sellerId, slug)) slug += '-' + randomBytes(2).toString('hex');
      db.prepare(`INSERT INTO links (id,seller_id,slug,title,description,kind,price_usd,amount_shannons,rate_json,delivery_type,delivery_payload,stock,image,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(id, sellerId, slug, title, description, kind, priceUsd, amountShannons, JSON.stringify(rate), deliveryType, deliveryPayload, stock, image, now());
      return this.linkById(id);
    },
    linkById(id) { return db.prepare('SELECT * FROM links WHERE id=?').get(id); },
    linkBySellerSlug(sellerSlug, linkSlug) {
      return db.prepare(`SELECT l.* FROM links l JOIN sellers s ON s.id=l.seller_id WHERE s.slug=? AND l.slug=?`).get(sellerSlug, linkSlug);
    },
    linksBySeller(sellerId) { return db.prepare('SELECT * FROM links WHERE seller_id=? ORDER BY created_at DESC').all(sellerId); },
    createInvoice(linkId, { paymentHash, invoiceAddress, amountShannons, preimage = null, expiresAt }) {
      const id = randomUUID();
      // Per-buyer claim token: only the browser session that created this
      // invoice receives it, and only that session can unlock delivery.
      const claimToken = randomBytes(24).toString('hex');
      db.prepare(`INSERT INTO invoices (id,link_id,payment_hash,invoice_address,amount_shannons,preimage,claim_token,status,created_at,expires_at)
        VALUES (?,?,?,?,?,?,?, 'Open', ?, ?)`).run(id, linkId, paymentHash, invoiceAddress, amountShannons, preimage, claimToken, now(), expiresAt);
      return this.invoiceById(id);
    },
    heldInvoices(linkId) {
      return db.prepare(`SELECT * FROM invoices WHERE link_id=? AND status='Received' ORDER BY created_at ASC`).all(linkId);
    },
    invoiceById(id) { return db.prepare('SELECT * FROM invoices WHERE id=?').get(id); },
    currentInvoice(linkId) {
      return db.prepare(`SELECT * FROM invoices WHERE link_id=? AND status IN ('Open','Received') ORDER BY created_at DESC LIMIT 1`).get(linkId);
    },
    openInvoices() { return db.prepare(`SELECT * FROM invoices WHERE status IN ('Open','Received')`).all(); },
    setInvoiceStatus(id, status, paidAt = null) {
      db.prepare('UPDATE invoices SET status=?, paid_at=COALESCE(?,paid_at) WHERE id=?').run(status, paidAt, id);
    },
    recordPayment(link, invoice, feeShannons) {
      // Idempotent: concurrent settle paths (poller + status + confirm) must
      // never double-count a payment or double-increment sold.
      const existing = db.prepare('SELECT id FROM payments WHERE invoice_id=?').get(invoice.id);
      if (existing) return existing.id;
      const id = randomUUID();
      const net = invoice.amount_shannons - feeShannons;
      db.prepare(`INSERT INTO payments (id,link_id,invoice_id,payment_hash,amount_shannons,fee_shannons,net_shannons,settled_at)
        VALUES (?,?,?,?,?,?,?,?)`).run(id, link.id, invoice.id, invoice.payment_hash, invoice.amount_shannons, feeShannons, net, now());
      db.prepare('UPDATE links SET sold=sold+1 WHERE id=?').run(link.id);
      return id;
    },
    paymentsBySeller(sellerId, limit = 50) {
      return db.prepare(`SELECT p.*, l.title AS link_title, l.slug AS link_slug FROM payments p
        JOIN links l ON l.id=p.link_id WHERE l.seller_id=? ORDER BY p.settled_at DESC LIMIT ?`).all(sellerId, limit);
    },
    sellerBalance(sellerId) {
      const earned = db.prepare(`SELECT COALESCE(SUM(p.net_shannons),0) AS s FROM payments p JOIN links l ON l.id=p.link_id WHERE l.seller_id=?`).get(sellerId).s;
      // Reserve pending/sent withdrawals too: counting only 'committed' let a
      // second withdrawal pass the balance check while the first was in flight.
      const withdrawn = db.prepare(`SELECT COALESCE(SUM(amount_shannons),0) AS s FROM withdrawals WHERE seller_id=? AND status IN ('pending','sent','committed')`).get(sellerId).s;
      return { earnedShannons: earned, withdrawnShannons: withdrawn, availableShannons: earned - withdrawn };
    },
    createWithdrawal(sellerId, address, amountShannons) {
      const id = randomUUID();
      db.prepare('INSERT INTO withdrawals (id,seller_id,address,amount_shannons,created_at) VALUES (?,?,?,?,?)')
        .run(id, sellerId, address, amountShannons, now());
      return id;
    },
    setWithdrawal(id, status, txHash = null) {
      db.prepare('UPDATE withdrawals SET status=?, tx_hash=COALESCE(?,tx_hash) WHERE id=?').run(status, txHash, id);
    },
    withdrawalsBySeller(sellerId) { return db.prepare('SELECT * FROM withdrawals WHERE seller_id=? ORDER BY created_at DESC').all(sellerId); },
    openWithdrawals() { return db.prepare(`SELECT * FROM withdrawals WHERE status IN ('pending','sent') AND tx_hash IS NOT NULL`).all(); },
  };
}
