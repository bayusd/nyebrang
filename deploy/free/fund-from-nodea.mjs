// Fund a browser-node CKB address from the LSP (nodeA) testnet wallet.
// Usage: node fund-from-nodea.mjs <address> <ckb>  (never prints keys)
import { readFileSync } from 'node:fs';
const NM = '/home/hatch/workspace/fiber-hackathon/nyebrang/server/node_modules';
const { ProxyAgent, setGlobalDispatcher } = await import(NM + '/undici/index.js');
const proxy = process.env.https_proxy || process.env.HTTPS_PROXY;
if (proxy) setGlobalDispatcher(new ProxyAgent(proxy, { connections: 1 }));
const shell = await import(NM + '/@ckb-ccc/shell/dist/index.js');
const ccc = shell.ccc ?? shell;
const [to, ckb] = process.argv.slice(2);
if (!to || !ckb) { console.error('usage: fund-from-nodea.mjs <address> <ckb>'); process.exit(1); }
const client = new ccc.ClientPublicTestnet();
const key = JSON.parse(readFileSync('/home/hatch/workspace/fiber-hackathon/nyebrang/server/payout-key.json', 'utf8')).private_key;
const signer = new ccc.SignerCkbPrivateKey(client, key);
const bal = await client.getBalanceSingle((await signer.getRecommendedAddressObj()).script);
console.log('nodeA balance CKB:', Number(bal) / 1e8);
if (Number(bal) / 1e8 < Number(ckb) + 10) { console.error('INSUFFICIENT'); process.exit(2); }
const tx = ccc.Transaction.from({ outputs: [{ lock: (await ccc.Address.fromString(to, client)).script, capacity: ccc.fixedPointFrom(ckb) }] });
await tx.completeInputsByCapacity(signer);
await tx.completeFeeBy(signer);
const hash = await signer.sendTransaction(tx);
console.log('funding tx:', hash);
for (let i = 0; i < 60; i++) {
  const r = await client.getTransaction(hash);
  if (r?.txStatus?.status === 'committed') { console.log('committed'); break; }
  await new Promise((r) => setTimeout(r, 5000));
}
const b = await client.getBalanceSingle((await ccc.Address.fromString(to, client)).script);
console.log(JSON.stringify({ tx: hash, balanceCkb: Number(b) / 1e8 }));
