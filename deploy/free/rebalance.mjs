// Nyebrang demo-payer liquidity rebalance.
// Payer (nodeB) outbound liquidity drains as demo payments settle to the LSP.
// When payer outbound < 300 CKB: top up nodeB on-chain from nodeA (LSP wallet,
// testnet) if needed, then open a fresh payer->LSP channel.
// Safe to run repeatedly; no-op when liquidity is healthy.
import { readFileSync, openSync, closeSync, unlinkSync } from 'node:fs';
// Single-flight: watchdog + start-free can invoke this concurrently; two
// runs would double-topup and open duplicate channels.
const LOCK = '/home/hatch/workspace/fiber-hackathon/nyebrang/deploy/free/rebalance.lock';
let lockFd;
try { lockFd = openSync(LOCK, 'wx'); }
catch { console.log('rebalance already running; exiting'); process.exit(0); }
process.on('exit', () => { try { closeSync(lockFd); unlinkSync(LOCK); } catch {} });
const NM = '/home/hatch/workspace/fiber-hackathon/nyebrang/server/node_modules';
const { ProxyAgent, setGlobalDispatcher } = await import(NM + '/undici/index.js');
const proxy = process.env.https_proxy || process.env.HTTPS_PROXY;
if (proxy) setGlobalDispatcher(new ProxyAgent(proxy, { connections: 1 }));
const shell = await import(NM + '/@ckb-ccc/shell/dist/index.js');
const ccc = shell.ccc ?? shell;
const { FiberRpc } = await import('../../server/src/fiber.mjs');

const A = new FiberRpc('http://127.0.0.1:8227');
const B = new FiberRpc('http://127.0.0.1:8237');
// Largest demo ticket is $6.50 ≈ 7,900 CKB at current rates. Fiber routes a
// payment through ONE channel, so the payer's LARGEST single-channel local
// balance (not the sum) must stay comfortably above the ticket.
const MIN_OUT = 17000, CHANNEL_CKB = 9000, TOPUP_CKB = 10000;

// Peer link first: ChannelReady with a disconnected peer routes 0 outbound.
const infoA0 = await A.nodeInfo();
await B.call('connect_peer', { address: '/ip4/127.0.0.1/tcp/8228', save: true }).catch(() => {});
for (let i = 0; i < 20; i++) {
  const p = await B.listPeers();
  if ((p.peers || []).some(x => x.pubkey === infoA0.pubkey)) { console.log('peer connected'); break; }
  await new Promise(r => setTimeout(r, 3000));
}

async function retry(fn, label) {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) {
      if (i >= 4) throw e;
      console.log(`${label}: transient error (${e.message}), retry ${i + 1}`);
      await new Promise(r => setTimeout(r, 4000));
    }
  }
}
async function outboundCkb() {
  // Max single-channel local balance: that is what bounds one payment.
  const chans = (await retry(() => B.listChannels(), 'listChannels B')).channels || [];
  return chans.filter(c => c.state.state_name === 'ChannelReady')
    .reduce((s, c) => Math.max(s, Number(BigInt(c.local_balance)) / 1e8), 0);
}
let outbound = await outboundCkb();
console.log('payer outbound CKB:', outbound.toFixed(2));
if (outbound >= MIN_OUT) { console.log('healthy, no-op'); process.exit(0); }

const client = new ccc.ClientPublicTestnet();
const addrs = JSON.parse(readFileSync('/home/hatch/workspace/fiber-hackathon/spike/addresses.json', 'utf8'));
const infoA = await A.nodeInfo();
const infoB = await B.nodeInfo();

// Strategy 1 (no on-chain move): keysend LSP -> payer shifts balance inside
// the existing A-B channels, raising payer outbound directly. Keep a reserve
// on the LSP side so it can still route toward the payer if ever needed.
async function lspLocalTowardB() {
  const chans = (await retry(() => A.listChannels(), 'listChannels A')).channels || [];
  return chans.filter(c => c.state.state_name === 'ChannelReady' && c.pubkey === infoB.pubkey)
    .reduce((s, c) => s + Number(BigInt(c.local_balance)) / 1e8, 0);
}
// The LSP only receives in the merchant flow; it does not need a large
// balance toward the payer. Keep a small reserve so channels stay usable.
const LSP_RESERVE = 300;
for (let i = 0; i < 12 && outbound < MIN_OUT; i++) {
  const avail = (await lspLocalTowardB()) - LSP_RESERVE;
  if (avail < 50) { console.log('keysend: LSP reserve reached'); break; }
  // fnn's routable max runs well below local_balance (reserves/pending
  // HTLCs) and shrinks as we send; chunk keysends at 300 CKB so they route.
  const amt = Math.floor(Math.min(avail, MIN_OUT - outbound + 100, 300));
  if (amt < 50) { console.log('keysend: amount too small'); break; }
  console.log(`keysend LSP->payer ${amt.toFixed(1)} CKB (avail ${avail.toFixed(1)})`);
  const res = await retry(() => A.call('send_payment', {
    target_pubkey: infoB.pubkey,
    amount: '0x' + (BigInt(Math.floor(amt)) * 100000000n).toString(16),
    keysend: true,
  }), 'keysend').catch(e => ({ error: e.message }));
  console.log('keysend result:', JSON.stringify(res).slice(0, 160));
  await new Promise(r => setTimeout(r, 5000));
  outbound = await outboundCkb();
  console.log('payer outbound now:', outbound.toFixed(2));
}

const scriptB = (await ccc.Address.fromString(addrs.nodeB, client)).script;
for (let round = 0; round < 4 && outbound < MIN_OUT; round++) {
  const balB = Number(await retry(() => client.getBalanceSingle(scriptB), 'getBalanceSingle').catch(() => 0n)) / 1e8;
  console.log(`round ${round}: nodeB on-chain CKB:`, balB);
  if (balB < CHANNEL_CKB + 200) {
    // fnn encrypts its ckb/key file, so top up from the CKBoost funding wallet.
    const wallet = JSON.parse(readFileSync('/home/hatch/workspace/fiber-hackathon/wallet.json', 'utf8'));
    const signer = new ccc.SignerCkbPrivateKey(client, wallet.private_key);
    const balW = Number(await client.getBalanceSingle((await signer.getRecommendedAddressObj()).script)) / 1e8;
    if (balW < TOPUP_CKB + 100) {
      console.log(`funding wallet too low (${balW} CKB) — claim testnet faucet for nodeB/funding wallet, then rerun`);
      break;
    }
    const tx = ccc.Transaction.from({ outputs: [{ lock: (await ccc.Address.fromString(addrs.nodeB, client)).script, capacity: ccc.fixedPointFrom(String(TOPUP_CKB)) }] });
    await tx.completeInputsByCapacity(signer);
    await tx.completeFeeBy(signer);
    const hash = await signer.sendTransaction(tx);
    console.log('topup tx:', hash);
    for (let i = 0; i < 40; i++) {
      const r = await client.getTransaction(hash);
      if (r?.txStatus?.status === 'committed') { console.log('topup committed'); break; }
      await new Promise(r => setTimeout(r, 5000));
    }
  }
  await B.call('connect_peer', { address: '/ip4/127.0.0.1/tcp/8228', save: true }).catch(() => {});
  for (let i = 0; i < 20; i++) {
    const p = await B.listPeers();
    if ((p.peers || []).some(x => x.pubkey === infoA.pubkey)) break;
    await new Promise(r => setTimeout(r, 3000));
  }
  const before = ((await B.listChannels()).channels || []).length;
  const res = await B.call('open_channel', { pubkey: infoA.pubkey, funding_amount: '0x' + (BigInt(CHANNEL_CKB) * 100000000n).toString(16), public: true });
  console.log('open_channel:', JSON.stringify(res).slice(0, 200));
  for (let i = 0; i < 60; i++) {
    const chs = (await B.listChannels()).channels || [];
    outbound = await outboundCkb();
    console.log(`[${round}.${i}] channels=${chs.length} outbound=${outbound.toFixed(1)}`);
    if (chs.length > before && outbound >= MIN_OUT) break;
    if (chs.length > before && i > 6) break; // channel ready but still short: open another
    await new Promise(r => setTimeout(r, 10000));
  }
}
console.log('final payer outbound CKB:', (await outboundCkb()).toFixed(2));
