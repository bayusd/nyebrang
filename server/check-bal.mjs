import { readFileSync } from 'node:fs';
import { ProxyAgent, setGlobalDispatcher } from 'undici';
const proxy = process.env.https_proxy || process.env.HTTPS_PROXY;
if (proxy) setGlobalDispatcher(new ProxyAgent(proxy, { connections: 1 }));
const shell = await import('@ckb-ccc/shell');
const ccc = shell.ccc ?? shell;
const client = new ccc.ClientPublicTestnet();
const addrs = JSON.parse(readFileSync('/home/hatch/workspace/fiber-hackathon/spike/addresses.json','utf8'));
const payoutKey = JSON.parse(readFileSync('./payout-key.json','utf8'));
const payoutAddr = (await new ccc.SignerCkbPrivateKey(client, payoutKey.private_key).getRecommendedAddressObj()).toString();
const wallet = JSON.parse(readFileSync('/home/hatch/workspace/fiber-hackathon/wallet.json','utf8'));
const ckboostAddr = (await new ccc.SignerCkbPrivateKey(client, wallet.private_key).getRecommendedAddressObj()).toString();
for (const [n,a] of [['nodeA',addrs.nodeA],['nodeB',addrs.nodeB],['payout',payoutAddr],['ckboost',ckboostAddr]]) {
  const b = await client.getBalanceSingle((await ccc.Address.fromString(a, client)).script);
  console.log(n, Number(b)/1e8, 'CKB');
}
