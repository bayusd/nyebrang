// Minimal Fiber JSON-RPC client (fnn). Params must be array-wrapped.
// Uses npm-undici fetch with a direct (non-proxy) Agent: the LSP node is
// loopback/local in dev and same-host in production; the VM egress proxy
// must never see it. (Per-request dispatcher must come from the same undici
// copy as fetch, hence the package import rather than global fetch.)
import { fetch as ufetch, Agent } from 'undici';
const direct = new Agent();
export class FiberRpc {
  constructor(url) { this.url = url; this.id = 0; }
  async call(method, params = {}) {
    const res = await ufetch(this.url, {
      method: 'POST', dispatcher: direct,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++this.id, method, params: [params] }),
      signal: AbortSignal.timeout(10_000),
    });
    const out = await res.json();
    if (out.error) throw new Error(`${method}: ${JSON.stringify(out.error)}`);
    return out.result;
  }
  nodeInfo() { return this.call('node_info'); }
  listChannels() { return this.call('list_channels'); }
  listPeers() { return this.call('list_peers'); }
  graphNodes() { return this.call('graph_nodes'); }
  newInvoice({ amountShannons, description, expirySecs = 3600, paymentHash = null }) {
    const p = {
      amount: '0x' + BigInt(amountShannons).toString(16),
      currency: 'Fibt',
      description: String(description || 'Nyebrang payment').slice(0, 200),
      expiry: '0x' + expirySecs.toString(16),
    };
    if (paymentHash) p.payment_hash = paymentHash;
    return this.call('new_invoice', p);
  }
  getInvoice(paymentHash) { return this.call('get_invoice', { payment_hash: paymentHash }); }
  settleInvoice(paymentHash, preimageHex) {
    return this.call('settle_invoice', { payment_hash: paymentHash, payment_preimage: preimageHex });
  }
  cancelInvoice(paymentHash) { return this.call('cancel_invoice', { payment_hash: paymentHash }); }
  sendPaymentInvoice(invoice) { return this.call('send_payment', { invoice }); }
  getPayment(paymentHash) { return this.call('get_payment', { payment_hash: paymentHash }); }
}
export const CKB = 100_000_000n;
export const shannonsToCkb = (s) => Number(BigInt(s)) / 1e8;
