// L1 payout: merchant withdrawals settle on-chain from the Nyebrang payout
// wallet (separate from the fnn node key). Testnet only in this build.
import { readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

let ccc = null, client = null, signer = null, payoutAddress = null;

export async function initPayout(keyPath) {
  const shell = await import('@ckb-ccc/shell');
  ccc = shell.ccc ?? shell;
  client = new ccc.ClientPublicTestnet();
  let key;
  if (existsSync(keyPath)) {
    key = JSON.parse(readFileSync(keyPath, 'utf8')).private_key;
  } else {
    key = '0x' + randomBytes(32).toString('hex');
    writeFileSync(keyPath, JSON.stringify({ private_key: key, note: 'Nyebrang payout wallet — TESTNET ONLY' }, null, 2));
    chmodSync(keyPath, 0o600);
  }
  signer = new ccc.SignerCkbPrivateKey(client, key);
  payoutAddress = (await signer.getRecommendedAddressObj()).toString();
  return payoutAddress;
}

export async function payoutBalanceCkb() {
  const bal = await client.getBalanceSingle((await signer.getRecommendedAddressObj()).script);
  return Number(bal) / 1e8;
}

export async function sendCkb(toAddress, amountShannons) {
  const to = await ccc.Address.fromString(toAddress, client);
  const tx = ccc.Transaction.from({
    outputs: [{ lock: to.script, capacity: BigInt(amountShannons) }],
  });
  await tx.completeInputsByCapacity(signer);
  await tx.completeFeeBy(signer);
  const hash = await signer.sendTransaction(tx);
  return hash;
}

// Returns 'committed' | 'rejected' | 'pending'. Never throws: a timeout or
// RPC hiccup must not mark a withdrawal failed while its tx may still commit.
export async function waitCommitted(hash, tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await client.getTransaction(hash);
      if (r?.txStatus?.status === 'committed') return 'committed';
      if (r?.txStatus?.status === 'rejected') return 'rejected';
    } catch { /* transient RPC error: keep waiting */ }
    await new Promise((res) => setTimeout(res, 5000));
  }
  return 'pending';
}
export const getPayoutAddress = () => payoutAddress;
