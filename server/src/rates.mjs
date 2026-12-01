// Reference rates for display pricing (testnet demo settles in CKB).
// Live: CoinGecko CKB price in USD+IDR. Fallback: labeled sample rates.
let cache = null;
const SAMPLE = { ckbUsd: 0.000821, usdIdr: 15900, source: 'sample (CoinGecko unreachable)', ts: null };

export async function getRates() {
  if (cache && Date.now() - cache.ts < 10 * 60 * 1000) return cache;
  try {
    const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=nervos-network&vs_currencies=usd,idr', {
      headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36' },
      signal: AbortSignal.timeout(8000),
    });
    const j = await res.json();
    const usd = j?.['nervos-network']?.usd, idr = j?.['nervos-network']?.idr;
    if (usd > 0 && idr > 0) {
      cache = { ckbUsd: usd, usdIdr: idr / usd, source: 'CoinGecko', ts: Date.now() };
      return cache;
    }
    throw new Error('bad payload');
  } catch {
    cache = { ...SAMPLE, ts: Date.now() };
    return cache;
  }
}

export function usdToShannons(usd, rates) {
  const ckb = usd / rates.ckbUsd;
  return Math.max(10_000_000, Math.round(ckb * 1e8)); // min 0.1 CKB
}
export const fmtIdr = (usd, rates) => Math.round(usd * rates.usdIdr);
