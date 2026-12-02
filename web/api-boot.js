// Resolve the API base, then boot the app.
// Same-origin hosting (VPS / local): /api/config answers -> base ''.
// Split hosting (GitHub Pages frontend + tunnel API): api-base.json points at the live API.
// Free tunnels rotate every ~1-2 min, so a pointer can go stale between page
// load and first fetch: probe the resolved base and re-resolve on failure
// instead of booting into a dead tunnel ("Failed to fetch").
(async () => {
  const POINTER = 'https://raw.githubusercontent.com/bayusd/nyebrang/gh-pages/api-base.json';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function resolvePointer() {
    try {
      // Hard timeout: a hung pointer fetch must never wedge re-resolution
      // (it once froze the payer status poll for 11 minutes).
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 4000);
      const p = await (await fetch(POINTER + '?t=' + Date.now(), { signal: ctl.signal })).json();
      clearTimeout(t);
      if (p?.api) return p.api.replace(/\/$/, '');
    } catch {}
    return '';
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

  if (!sameOrigin) {
    for (let attempt = 0; attempt < 5; attempt++) {
      base = await resolvePointer();
      if (base && (await probe(base))) break;
      if (attempt < 4) await sleep(3000);
    }
  }

  window.NYEBRANG_API = base;
  // Let the app re-resolve if the tunnel rotates mid-session.
  window.NYEBRANG_RERESOLVE = async () => {
    if (sameOrigin) return '';
    for (let attempt = 0; attempt < 3; attempt++) {
      const next = await resolvePointer();
      if (next && (await probe(next))) {
        window.NYEBRANG_API = next;
        return next;
      }
      if (attempt < 2) await sleep(2000);
    }
    return window.NYEBRANG_API;
  };

  await import('./app.js?v=20261202t');
})();
