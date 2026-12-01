import { FiberRpc } from './src/fiber.mjs';
const A = new FiberRpc('http://127.0.0.1:8227');
const B = new FiberRpc('http://127.0.0.1:8237');
const infoA = await A.nodeInfo();
await B.call('connect_peer', { address: '/ip4/127.0.0.1/tcp/8228', save: true }).catch(e=>console.log('connect:', e.message));
for (let i=0;i<20;i++){ const p = await B.listPeers(); if ((p.peers||[]).some(x=>x.pubkey===infoA.pubkey)){ console.log('peer connected'); break; } await new Promise(r=>setTimeout(r,3000)); }
const res = await B.call('open_channel', { pubkey: infoA.pubkey, funding_amount: '0x' + (9000n*100000000n).toString(16), public: true });
console.log('open_channel:', JSON.stringify(res).slice(0,200));
for (let i=0;i<60;i++){
  const chs = (await B.listChannels()).channels || [];
  const ready = chs.filter(c=>c.state.state_name==='ChannelReady');
  console.log(`[${i}] channels=${chs.length} ready=${ready.length} states=${chs.map(c=>c.state.state_name).join(',')}`);
  if (ready.length>=2) break;
  await new Promise(r=>setTimeout(r,10000));
}
const chs = (await B.listChannels()).channels;
for (const c of chs) console.log(c.channel_id.slice(0,16), c.state.state_name, 'local', Number(BigInt(c.local_balance))/1e8, 'remote', Number(BigInt(c.remote_balance))/1e8);
