import { readFileSync } from 'node:fs';
import { ProxyAgent, setGlobalDispatcher } from 'undici';
const proxy = process.env.https_proxy || process.env.HTTPS_PROXY;
if (proxy) setGlobalDispatcher(new ProxyAgent(proxy, { connections: 1 }));
const shell = await import('@ckb-ccc/shell');
const ccc = shell.ccc ?? shell;
const client = new ccc.ClientPublicTestnet();
const wallet = JSON.parse(readFileSync('/home/hatch/workspace/fiber-hackathon/wallet.json','utf8'));
const signer = new ccc.SignerCkbPrivateKey(client, wallet.private_key);
const payoutKey = JSON.parse(readFileSync('./payout-key.json','utf8'));
const payoutSigner = new ccc.SignerCkbPrivateKey(client, payoutKey.private_key);
const payoutAddr = (await payoutSigner.getRecommendedAddressObj()).toString();
console.log('payout address:', payoutAddr);
const bal = await client.getBalanceSingle((await signer.getRecommendedAddressObj()).script);
console.log('CKBoost wallet CKB:', Number(bal)/1e8);
const pb0 = await client.getBalanceSingle((await payoutSigner.getRecommendedAddressObj()).script);
console.log('payout balance before CKB:', Number(pb0)/1e8);
if (Number(pb0)/1e8 >= 1500) { console.log('already funded'); process.exit(0); }
const tx = ccc.Transaction.from({ outputs: [{ lock: (await ccc.Address.fromString(payoutAddr, client)).script, capacity: ccc.fixedPointFrom('1500') }] });
await tx.completeInputsByCapacity(signer);
await tx.completeFeeBy(signer);
const hash = await signer.sendTransaction(tx);
console.log('fund tx:', hash);
for (let i=0;i<40;i++){ const r = await client.getTransaction(hash); if (r?.txStatus?.status==='committed'){ console.log('committed'); break; } await new Promise(r=>setTimeout(r,5000)); }
const pb = await client.getBalanceSingle((await payoutSigner.getRecommendedAddressObj()).script);
console.log('payout balance CKB:', Number(pb)/1e8);
