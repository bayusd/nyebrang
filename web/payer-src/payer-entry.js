// Nyebrang browser payer wallet — a real Fiber node (fiber-js WASM) in the page.
// Bundled by esbuild into ../payer-bundle.js (lazy-loaded on the pay page).
import { Fiber, randomSecretKey } from '@nervosnetwork/fiber-js';
import TEMPLATE from './testnet-template.yml';

const DB_PREFIX = 'testnet:nyebrang-payer';
const KEY_STORE = 'nyebrang-payer-keys-v1';
const SHANNON = 100_000_000n;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- bech32m (CKB address from lock script) ---
const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
function bech32Polymod(values) {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const b = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((b >> i) & 1) chk ^= GEN[i];
  }
  return chk;
}
function hrpExpand(hrp) {
  const out = [];
  for (const c of hrp) out.push(c.charCodeAt(0) >> 5);
  out.push(0);
  for (const c of hrp) out.push(c.charCodeAt(0) & 31);
  return out;
}
function convertBits(data, from, to, pad) {
  let acc = 0, bits = 0; const out = []; const maxv = (1 << to) - 1;
  for (const value of data) {
    acc = (acc << from) | value; bits += from;
    while (bits >= to) { bits -= to; out.push((acc >> bits) & maxv); }
  }
  if (pad && bits > 0) out.push((acc << (to - bits)) & maxv);
  return out;
}
const hexBytes = (h) => { const s = h.replace(/^0x/, ''); const out = []; for (let i = 0; i < s.length; i += 2) out.push(parseInt(s.slice(i, i + 2), 16)); return out; };
export function lockToAddress(script, hrp = 'ckt') {
  const hashTypeByte = { data: 0x00, type: 0x01, data1: 0x02, data2: 0x04 }[script.hash_type] ?? 0x01;
  const payload = [0x00, ...hexBytes(script.code_hash), hashTypeByte, ...hexBytes(script.args)];
  const data = convertBits(payload, 8, 5, true);
  const pm = bech32Polymod([...hrpExpand(hrp), ...data, 0, 0, 0, 0, 0, 0]) ^ 0x2bc830a3;
  const checksum = [0, 1, 2, 3, 4, 5].map((i) => (pm >> (5 * (5 - i))) & 31);
  return hrp + '1' + [...data, ...checksum].map((d) => CHARSET[d]).join('');
}

const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function loadKeys() {
  try {
    const raw = localStorage.getItem(KEY_STORE);
    if (raw) { const j = JSON.parse(raw); return { fiber: unb64(j.fiber), ckb: unb64(j.ckb), fresh: false }; }
  } catch {}
  const fiber = randomSecretKey(), ckb = randomSecretKey();
  localStorage.setItem(KEY_STORE, JSON.stringify({ fiber: b64(fiber), ckb: b64(ckb) }));
  return { fiber, ckb, fresh: true };
}

export function createWallet({ apiBase = '', onEvent = () => {} }) {
  let fiber = null, info = null, config = null;
  const emit = (stage, data = {}) => onEvent(stage, data);

  async function ckbRpc(method, params) {
    const url = config?.ckbRpcUrl || (apiBase + '/ckb-rpc');
    const r = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 1, jsonrpc: '2.0', method, params }),
    });
    const j = await r.json();
    if (j.error) throw new Error(j.error.message || 'ckb rpc error');
    return j.result;
  }

  return {
    get started() { return !!fiber; },
    get info() { return info; },
    address() { return info ? lockToAddress(info.default_funding_lock_script) : null; },
    async start() {
      if (fiber) return info;
      if (!globalThis.crossOriginIsolated) throw new Error('not-isolated');
      emit('starting');
      // Config fetch rides the API tunnel (rotates) — retry with re-resolution.
      for (let i = 0; ; i++) {
        try {
          if (apiBase && i > 0) {
            const p = await (await fetch('https://raw.githubusercontent.com/bayusd/nyebrang/gh-pages/api-base.json?t=' + Date.now())).json().catch(() => null);
            if (p?.api) apiBase = p.api.replace(/\/$/, '');
          }
          config = await fetch(apiBase + '/api/config').then((r) => r.json());
          if (config?.lspMultiaddr) break;
          throw new Error('bad config');
        } catch (e) { if (i >= 15) throw e; await sleep(3000); }
      }
      const yaml = TEMPLATE
        // No bootnode: fiber.start must not stall dialing a rotated tunnel host.
        // Peer connection happens after start via connectPeer with fresh config.
        .replace('__BOOTNODE__', '/ip4/127.0.0.1/tcp/9')
        .replace('__RPC_URL__', config.ckbRpcUrl || `${apiBase ? apiBase : location.origin}/ckb-rpc`);
      const keys = loadKeys();
      fiber = new Fiber();
      await fiber.start(yaml, keys.fiber, keys.ckb, undefined, 'warn', DB_PREFIX);
      info = await fiber.nodeInfo();
      emit('started', { pubkey: info.pubkey, fresh: keys.fresh, address: this.address() });
      // Dial the LSP (bootnode may already do it; connectPeer is idempotent-ish).
      fiber.connectPeer({ address: config.lspMultiaddr, save: true }).catch(() => {});
      return info;
    },
    async waitPeer(timeoutMs = 240000) {
      const t = Date.now();
      while (Date.now() - t < timeoutMs) {
        const peers = await fiber.listPeers().catch(() => null);
        const list = peers?.peers ?? [];
        if (list.some((p) => p.pubkey === config.lspPubkey)) { emit('peer'); return true; }
        // Re-dial with freshest multiaddr (tunnel may have rotated).
        try {
          if (apiBase) {
            const p = await (await fetch('https://raw.githubusercontent.com/bayusd/nyebrang/gh-pages/api-base.json?t=' + Date.now())).json().catch(() => null);
            if (p?.api) apiBase = p.api.replace(/\/$/, '');
          }
          const fresh = await (await fetch(apiBase + '/api/config')).json().catch(() => null);
          if (fresh?.lspMultiaddr) config = fresh;
        } catch {}
        fiber.connectPeer({ address: config.lspMultiaddr, save: true }).catch(() => {});
        await sleep(4000);
      }
      throw new Error('peer-timeout');
    },
    async balanceCkb() {
      const s = info.default_funding_lock_script;
      const r = await ckbRpc('get_cells_capacity', [{ script: { code_hash: s.code_hash, hash_type: s.hash_type, args: s.args }, script_type: 'lock' }]);
      return Number(BigInt(r.capacity)) / 1e8;
    },
    async channel() {
      const chs = await fiber.listChannels({}).catch(() => null);
      const list = chs?.channels ?? [];
      // Only the LSP channel counts: reporting another peer's channel as
      // "ready to pay" would mislead the buyer and fail at send time.
      if (config.lspPubkey) return list.find((c) => c.pubkey === config.lspPubkey) ?? null;
      return list[0] ?? null;
    },
    channelReadyLocalCkb(ch) {
      if (!ch || ch.state?.state_name !== 'ChannelReady') return 0;
      return Number(BigInt(ch.local_balance)) / 1e8;
    },
    // Funding math: local = funding - 100 CKB reserve; balance must cover funding + 62 (change cell).
    planFor(invoiceCkb) {
      const funding = Math.ceil(invoiceCkb) + 200;
      return { funding, needBalance: funding + 62 };
    },
    async openChannel(fundingCkb) {
      emit('channel-opening', { fundingCkb });
      // Re-fetch config + re-dial: the LSP host may have rotated since wallet start
      // (free-hosting tunnels rotate; a stale multiaddr would dial a dead host).
      try {
        if (apiBase) {
          const p = await (await fetch('https://raw.githubusercontent.com/bayusd/nyebrang/gh-pages/api-base.json?t=' + Date.now())).json().catch(() => null);
          if (p?.api) apiBase = p.api.replace(/\/$/, '');
        }
        const fresh = await (await fetch(apiBase + '/api/config')).json();
        if (fresh?.lspMultiaddr && fresh.lspMultiaddr !== config.lspMultiaddr) config = fresh;
        await fiber.connectPeer({ address: config.lspMultiaddr, save: true }).catch(() => {});
        await sleep(3000);
      } catch {}
      const res = await fiber.openChannel({
        pubkey: config.lspPubkey,
        funding_amount: '0x' + (BigInt(fundingCkb) * SHANNON).toString(16),
        public: true,
      });
      const tempId = res?.temporary_channel_id ?? res?.channel_id;
      const t = Date.now();
      let sawChannel = false;
      let iter = 0;
      while (Date.now() - t < 600000) {
        const ch = await this.channel();
        if (ch) {
          sawChannel = true;
          const state = ch.state?.state_name ?? '…';
          emit('channel-state', { state, localCkb: Number(BigInt(ch.local_balance ?? '0x0')) / 1e8 });
          if (state === 'ChannelReady') { emit('channel-ready', { channel: ch }); return ch; }
          if (String(state).includes('Closed') || ch.failure_detail) throw new Error('channel-failed');
          // Peer link may have dropped on a tunnel rotation — re-dial fresh.
          if (++iter % 3 === 0) {
            try {
              if (apiBase) {
                const p = await (await fetch('https://raw.githubusercontent.com/bayusd/nyebrang/gh-pages/api-base.json?t=' + Date.now())).json().catch(() => null);
                if (p?.api) apiBase = p.api.replace(/\/$/, '');
              }
              const fresh = await (await fetch(apiBase + '/api/config')).json().catch(() => null);
              if (fresh?.lspMultiaddr) config = fresh;
              fiber.connectPeer({ address: config.lspMultiaddr, save: true }).catch(() => {});
            } catch {}
          }
        } else if (sawChannel) {
          throw new Error('channel-dropped'); // silent drop (e.g. change-cell) — caller re-checks balance
        }
        await sleep(5000);
      }
      throw new Error('channel-timeout');
    },
    async abandonChannel(channelId) {
      await fiber.abandonChannel({ channel_id: channelId });
      emit('channel-abandoned', { channelId });
    },
    async pay(invoiceAddress) {
      emit('paying');
      try { await fiber.connectPeer({ address: config.lspMultiaddr, save: true }).catch(() => {}); await sleep(2000); } catch {}
      const sent = await fiber.sendPayment({ invoice: invoiceAddress });
      const hash = sent?.payment_hash;
      const t = Date.now();
      while (Date.now() - t < 180000) {
        const p = await fiber.getPayment({ payment_hash: hash }).catch(() => null);
        if (p?.status === 'Success') { emit('paid', { payment: p }); return p; }
        if (p?.status === 'Failed') throw new Error('payment-failed');
        await sleep(2000);
      }
      throw new Error('payment-timeout');
    },
    async stop() { try { await fiber?.stop(); } catch {} fiber = null; },
  };
}
