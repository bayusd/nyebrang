// End-to-end flow test against a running server + LSP/demo-payer nodes.
// instant: create link -> demo pay -> settled -> delivery unlocked
// confirm: create hold link -> demo pay -> Received -> seller confirm -> Paid -> unlocked
// tip: open-amount invoice -> demo pay -> settled
// withdraw: seller withdraws 61 CKB on-chain -> tx committed
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const api = async (path, opts = {}) => {
  const r = await fetch(BASE + path, { headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) }, method: opts.method || 'GET', body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json();
  if (!r.ok) throw new Error(`${path} -> ${r.status} ${JSON.stringify(j)}`);
  return j;
};
const waitStatus = async (linkId, want, tries = 40) => {
  for (let i = 0; i < tries; i++) {
    const s = await api(`/api/links/${linkId}/status`);
    if (want.includes(s.status)) return s;
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`link ${linkId} never reached ${want}`);
};
const ev = {};
const seller = await api('/api/sellers', { method: 'POST', body: { name: 'E2E Tester ' + Date.now() } });
const t = seller.token; ev.seller = seller.slug;

// instant
const l1 = await api('/api/links', { method: 'POST', token: t, body: { title: 'E2E instant item', kind: 'instant', priceUsd: 0.1, delivery: { payload: 'SECRET-UNLOCK-1' } } });
ev.instantInvoice = l1.invoice.paymentHash;
const p1 = await api('/api/demo/pay', { method: 'POST', body: { linkId: l1.link.id } });
ev.instantPay = p1;
const s1 = await waitStatus(l1.link.id, ['Paid']);
ev.instantStatus = s1.status; ev.instantDelivery = s1.delivery;
console.log('instant:', s1.status, 'delivery:', s1.delivery);

// confirm (hold invoice)
const l2 = await api('/api/links', { method: 'POST', token: t, body: { title: 'E2E confirm item', kind: 'confirm', priceUsd: 0.2, delivery: { payload: 'SECRET-UNLOCK-2' } } });
await api('/api/demo/pay', { method: 'POST', body: { linkId: l2.link.id } });
const s2a = await waitStatus(l2.link.id, ['Received']);
ev.confirmHeld = s2a.status; ev.confirmDeliveryBefore = s2a.delivery;
console.log('confirm held:', s2a.status, 'delivery before confirm:', s2a.delivery);
const c2 = await api(`/api/links/${l2.link.id}/confirm`, { method: 'POST', token: t });
const s2b = await waitStatus(l2.link.id, ['Paid']);
ev.confirmAfter = { confirm: c2, status: s2b.status, delivery: s2b.delivery };
console.log('confirm after:', s2b.status, 'delivery:', s2b.delivery);

// tip (open amount, micropayment)
const l3 = await api('/api/links', { method: 'POST', token: t, body: { title: 'E2E tip jar', kind: 'tip' } });
const inv3 = await api(`/api/links/${l3.link.id}/invoice`, { method: 'POST', body: { amountUsd: 0.05 } });
ev.tipInvoice = inv3.invoice;
await api('/api/demo/pay', { method: 'POST', body: { linkId: l3.link.id } });
const s3 = await waitStatus(l3.link.id, ['Paid']);
ev.tipStatus = s3.status;
console.log('tip:', s3.status, 'amountCkb:', inv3.invoice.amountCkb);

// dashboard + withdraw
const dash = await api('/api/dashboard', { token: t });
ev.dashboard = { balance: dash.balance, payments: dash.payments.length };
console.log('dashboard balance:', dash.balance, 'payments:', dash.payments.length);
const addr = process.env.WITHDRAW_ADDR;
if (addr && dash.balance.availableCkb >= 61) {
  const w = await api('/api/withdraw', { method: 'POST', token: t, body: { address: addr, amountCkb: 61 } });
  ev.withdraw = w;
  console.log('withdraw:', w);
  for (let i = 0; i < 30; i++) {
    const d2 = await api('/api/dashboard', { token: t });
    const ww = d2.withdrawals.find((x) => x.id === w.withdrawalId);
    if (ww?.status === 'committed') { ev.withdrawStatus = 'committed'; console.log('withdraw committed'); break; }
    await new Promise((r) => setTimeout(r, 5000));
  }
}
const ok = ev.instantStatus === 'Paid' && ev.instantDelivery === 'SECRET-UNLOCK-1'
  && ev.confirmHeld === 'Received' && ev.confirmDeliveryBefore === null
  && ev.confirmAfter.status === 'Paid' && ev.confirmAfter.delivery === 'SECRET-UNLOCK-2'
  && ev.tipStatus === 'Paid' && ev.dashboard.payments === 3;
console.log(JSON.stringify(ev, null, 2));
console.log(ok ? 'E2E PASS' : 'E2E FAIL');
process.exit(ok ? 0 : 1);
