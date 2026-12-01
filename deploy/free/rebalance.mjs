// Nyebrang demo-payer liquidity rebalance.
// Payer (nodeB) outbound liquidity drains as demo payments settle to the LSP.
// When payer outbound < 300 CKB: top up nodeB on-chain from nodeA (LSP wallet,
// testnet) if needed, then open a fresh payer->LSP channel.
// Safe to run repeatedly; no-op when liquidity is healthy.
import { readFileSync } from 'node:fs';
const NM = '/home/hatch/workspace/fiber-hackathon/nyebrang/server/node_modules';
const { ProxyAgent, setGlobalDispatcher } = await import(NM + '/undici/index.js');
const proxy = process.env.https_proxy || process.env.HTTPS_PROXY;
if (proxy) setGlobalDispatcher(new ProxyAgent(proxy, { connections: 1 }));
const shell = await import(NM + '/@ckb-ccc/shell/dist/index.js');
const ccc = shell.ccc ?? shell;
const { FiberRpc } = await import('../../server/src/fiber.mjs');

const A = new FiberRpc('http://127.0.0.1:8227');
const B = new FiberRpc('http://127.0.0.1:8237');
const MIN_OUT = 300, CHANNEL_CKB = 2000, TOPUP_CKB = 3000;

// Peer link first: ChannelReady with a disconnected peer routes 0 outbound.
const infoA0 = await A.nodeInfo();
await B.call('connect_peer', { address: '/ip4/127.0.0.1/tcp/8228', save: true }).catch(() => {});
for (let i = 0; i < 20; i++) {
  const p = await B.listPeers();
  if ((p.peers || []).some(x => x.pubkey === infoA0.pubkey)) { console.log('peer connected'); break; }
  await new Promise(r => setTimeout(r, 3000));
}

const chans = (await B.listChannels()).channels || [];
const outbound = chans.filter(c => c.state.state_name === 'ChannelReady')
  .reduce((s, c) => s + Number(BigInt(c.local_balance)) / 1e8, 0);
console.log('payer outbound CKB:', outbound.toFixed(2));
if (outbound >= MIN_OUT) { console.log('healthy, no-op'); process.exit(0); }

const client = new ccc.ClientPublicTestnet();
const addrs = JSON.parse(readFileSync('/home/hatch/workspace/fiber-hackathon/spike/addresses.json', 'utf8'));
const balB = Number(await client.getBalanceSingle((await ccc.Address.fromString(addrs.nodeB, client)).script)) / 1e8;
console.log('nodeB on-chain CKB:', balB);
if (balB < CHANNEL_CKB + 200) {
  const keyA = '0x' + readFileSync('/home/hatch/workspace/fiber-hackathon/spike/nodeA/ckb/key', 'utf8').trim();
  const signer = new ccc.SignerCkbPrivateKey(client, keyA);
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
const infoA = await A.nodeInfo();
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
  const ready = chs.filter(c => c.state.state_name === 'ChannelReady');
  const out = ready.reduce((s, c) => s + Number(BigInt(c.local_balance)) / 1e8, 0);
  console.log(`[${i}] channels=${chs.length} ready=${ready.length} outbound=${out.toFixed(1)}`);
  if (chs.length > before && out >= MIN_OUT) break;
  await new Promise(r => setTimeout(r, 10000));
}
const fin = ((await B.listChannels()).channels || []).filter(c => c.state.state_name === 'ChannelReady')
  .reduce((s, c) => s + Number(BigInt(c.local_balance)) / 1e8, 0);
console.log('final payer outbound CKB:', fin.toFixed(2));
