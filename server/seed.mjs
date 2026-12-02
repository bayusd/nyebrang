// Seed the demo store: Sari, a Bali surf photographer selling to foreign buyers.
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const api = async (path, opts = {}) => {
  const r = await fetch(BASE + path, { headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) }, method: opts.method || 'GET', body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json();
  if (!r.ok) throw new Error(`${path} -> ${r.status} ${JSON.stringify(j)}`);
  return j;
};

const existing = await api('/api/store/sari-surf-bali').catch(() => null);
if (existing?.seller) { console.log('demo store already seeded:', existing.seller.slug); process.exit(0); }

const seller = await api('/api/sellers', { method: 'POST', body: { name: 'Sari Surf Bali', bio: 'Surf photography & presets from Canggu. Digital delivery worldwide.' } });
console.log('seller:', seller.slug, 'token:', seller.token);
const t = seller.token;

const l1 = await api('/api/links', { method: 'POST', token: t, body: {
  title: 'Bali Surf Preset Pack (12 Lightroom presets)', kind: 'instant', priceUsd: 4.99, image: 'assets/preset-pack.jpg',
  description: 'Twelve presets tuned for Bali dawn patrols and golden-hour barrels. Instant download after payment.',
  delivery: { payload: 'NYEBRANG-DEMO-UNLOCK: preset pack download → https://example.com/nyebrang-demo/presets.zip (demo file; production delivers your real file)' },
}});
console.log('link1:', l1.link.url, 'invoice:', l1.invoice?.paymentHash);

const l2 = await api('/api/links', { method: 'POST', token: t, body: {
  title: 'Surf lesson deposit — 2h private (Canggu)', kind: 'confirm', priceUsd: 6.5, image: 'assets/surf-lesson.jpg',
  description: 'Deposit for a 2-hour private lesson. Your payment is held safely and only released when Sari confirms your slot — refunded automatically if she cannot confirm.',
  delivery: { payload: 'NYEBRANG-DEMO-UNLOCK: booking confirmed — show this code at the beach: SURF-2026-DEMO' },
}});
console.log('link2:', l2.link.url, 'invoice:', l2.invoice?.paymentHash);

const l3 = await api('/api/links', { method: 'POST', token: t, body: {
  title: 'Tip jar — support dawn patrol shoots', kind: 'tip', image: 'assets/tip-jar.jpg',
  description: 'Enjoyed the photos? Send any amount — even $0.10 works on Fiber.',
}});
console.log('link3:', l3.link.url);
console.log('seed done. Seller token (demo):', t);
