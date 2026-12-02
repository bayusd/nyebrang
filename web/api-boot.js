// Resolve the API base, then boot the app.
// Same-origin hosting (VPS / local): /api/config answers -> base ''.
// Split hosting (GitHub Pages frontend + tunnel API): api-base.json points at
// the live API. The pointer is mirrored on three sources (raw GitHub, the
// Pages site itself, jsDelivr) and carries a LIST of candidate bases
// [current, previous] so a tunnel rotation never strands the page: boot and
// re-resolution probe candidates in order until one answers.
(async () => {
  const POINTERS = [
    'https://raw.githubusercontent.com/bayusd/nyebrang/gh-pages/api-base.json',
    'https://bayusd.github.io/nyebrang/api-base.json',
    'https://cdn.jsdelivr.net/gh/bayusd/nyebrang@gh-pages/api-base.json',
  ];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function fetchPointer(url) {
    try {
      // Hard timeout: a hung pointer fetch must never wedge re-resolution
      // (it once froze the payer status poll for 11 minutes).
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 4000);
      const p = await (await fetch(url + '?t=' + Date.now(), { signal: ctl.signal })).json();
      clearTimeout(t);
      const list = [];
      if (Array.isArray(p?.apis)) for (const a of p.apis) if (a) list.push(String(a).replace(/\/$/, ''));
      if (p?.api && !list.includes(String(p.api).replace(/\/$/, ''))) list.unshift(String(p.api).replace(/\/$/, ''));
      return list;
    } catch {}
    return [];
  }

  async function collectCandidates() {
    const seen = new Set(); const out = [];
    for (const u of POINTERS) {
      for (const c of await fetchPointer(u)) {
        if (!seen.has(c)) { seen.add(c); out.push(c); }
      }
      if (out.length) break; // first source that answers wins; others are fallback
    }
    return out;
  }

  async function probe(base) {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 4000);
      const r = await fetch(base + '/api/rates', { signal: ctl.signal });
      clearTimeout(t);
      return r.ok;
    } catch {
      return false;
    }
  }

  let base = '';
  let sameOrigin = false;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch('/api/config', { signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error('no same-origin api');
    sameOrigin = true;
  } catch {}

  let candidates = [];
  if (!sameOrigin) {
    for (let attempt = 0; attempt < 5; attempt++) {
      candidates = await collectCandidates();
      let found = '';
      for (const c of candidates) { if (await probe(c)) { found = c; break; } }
      if (found) { base = found; break; }
      if (attempt < 4) await sleep(3000);
    }
    if (!base && candidates.length) base = candidates[0];
  }

  window.NYEBRANG_API = base;
  window.NYEBRANG_APIS = candidates;
  // Let the app re-resolve if the tunnel rotates mid-session: re-collect
  // candidates from all pointer mirrors and return the first that probes OK,
  // preferring a different base than the one that just failed.
  window.NYEBRANG_RERESOLVE = async () => {
    if (sameOrigin) return '';
    for (let attempt = 0; attempt < 3; attempt++) {
      const fresh = await collectCandidates();
      const pool = [...fresh, ...(window.NYEBRANG_APIS || [])].filter((v, i, a) => a.indexOf(v) === i);
      const ordered = [...pool.filter((c) => c !== window.NYEBRANG_API), ...pool.filter((c) => c === window.NYEBRANG_API)];
      for (const c of ordered) {
        if (await probe(c)) {
          window.NYEBRANG_API = c;
          window.NYEBRANG_APIS = pool;
          return c;
        }
      }
      if (attempt < 2) await sleep(2000);
    }
    return window.NYEBRANG_API;
  };

  await import('./app.js?v=20261202u');
})();
