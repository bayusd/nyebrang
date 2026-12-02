// Resolve the API base, then boot the app.
// Same-origin hosting (VPS / local): /api/config answers -> base ''.
// Split hosting (GitHub Pages frontend + tunnel API): api-base.json points at the live API.
(async () => {
  let base = '';
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch('/api/config', { signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error('no same-origin api');
  } catch {
    try {
      const p = await (await fetch('https://raw.githubusercontent.com/bayusd/nyebrang/gh-pages/api-base.json?t=' + Date.now())).json();
      if (p?.api) base = p.api.replace(/\/$/, '');
    } catch {}
  }
  window.NYEBRANG_API = base;
  await import('./app.js?v=20261202k');
})();
