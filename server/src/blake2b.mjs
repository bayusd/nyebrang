// Blake2b-256 with personalization "ckb-default-hash" (the CKB hash function).
// Fiber hold invoices key on payment_hash = CKB-hash(preimage). Node's crypto
// only offers blake2b512 without personalization, so this is a compact RFC 7693
// implementation using BigInt 64-bit words. Verified against Python hashlib
// (hashlib.blake2b(data, digest_size=32, person=b"ckb-default-hash")).

const IV = [
  0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
  0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n,
];
const SIGMA = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
  [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4],
  [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
  [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13],
  [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
  [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11],
  [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
  [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5],
  [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0],
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
];
const MASK = (1n << 64n) - 1n;
const rotr = (x, n) => ((x >> n) | (x << (64n - n))) & MASK;

function G(v, a, b, c, d, x, y) {
  v[a] = (v[a] + v[b] + x) & MASK; v[d] = rotr(v[d] ^ v[a], 32n);
  v[c] = (v[c] + v[d]) & MASK;     v[b] = rotr(v[b] ^ v[c], 24n);
  v[a] = (v[a] + v[b] + y) & MASK; v[d] = rotr(v[d] ^ v[a], 16n);
  v[c] = (v[c] + v[d]) & MASK;     v[b] = rotr(v[b] ^ v[c], 63n);
}

function compress(h, block, t0, t1, last) {
  const m = new Array(16);
  for (let i = 0; i < 16; i++) {
    let w = 0n;
    for (let j = 7; j >= 0; j--) w = (w << 8n) | BigInt(block[i * 8 + j]);
    m[i] = w;
  }
  const v = [...h, ...IV];
  v[12] ^= t0; v[13] ^= t1;
  if (last) v[14] ^= MASK;
  for (let r = 0; r < 12; r++) {
    const s = SIGMA[r];
    G(v, 0, 4, 8, 12, m[s[0]], m[s[1]]);
    G(v, 1, 5, 9, 13, m[s[2]], m[s[3]]);
    G(v, 2, 6, 10, 14, m[s[4]], m[s[5]]);
    G(v, 3, 7, 11, 15, m[s[6]], m[s[7]]);
    G(v, 0, 5, 10, 15, m[s[8]], m[s[9]]);
    G(v, 1, 6, 11, 12, m[s[10]], m[s[11]]);
    G(v, 2, 7, 8, 13, m[s[12]], m[s[13]]);
    G(v, 3, 4, 9, 14, m[s[14]], m[s[15]]);
  }
  for (let i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8];
}

export function ckbHash(data) {
  const person = new TextEncoder().encode('ckb-default-hash');
  const h = [...IV];
  // Parameter block: digest_length=32, key_length=0, fanout=1, depth=1, personal.
  h[0] ^= 0x01010000n ^ 32n; // digest_length | key_length<<8 | fanout<<16 | depth<<24
  let pw = 0n;
  for (let j = 7; j >= 0; j--) pw = (pw << 8n) | BigInt(person[j]);
  h[6] ^= pw;
  pw = 0n;
  for (let j = 15; j >= 8; j--) pw = (pw << 8n) | BigInt(person[j]);
  h[7] ^= pw;

  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let offset = 0;
  let t = 0n;
  while (bytes.length - offset > 128) {
    t += 128n;
    compress(h, bytes.subarray(offset, offset + 128), t & MASK, t >> 64n, false);
    offset += 128;
  }
  const rem = bytes.subarray(offset);
  const block = new Uint8Array(128);
  block.set(rem);
  t += BigInt(rem.length);
  compress(h, block, t & MASK, t >> 64n, true);

  const out = new Uint8Array(32);
  for (let i = 0; i < 4; i++) {
    let w = h[i];
    for (let j = 0; j < 8; j++) { out[i * 8 + j] = Number(w & 0xffn); w >>= 8n; }
  }
  return out;
}

export const toHex = (u8) => '0x' + [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');
