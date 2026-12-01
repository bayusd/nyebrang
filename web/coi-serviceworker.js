// Cross-origin isolation shim for static hosts that cannot set COOP/COEP headers
// (e.g. GitHub Pages). Registers a service worker that adds the headers, then
// reloads once so the page becomes cross-origin isolated (required by the
// fiber-js WASM wallet). No-op when the host already sends the headers.
if (!window.crossOriginIsolated && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('coi-sw.js').then(async (reg) => {
    if (reg.active && !navigator.serviceWorker.controller) location.reload();
    else if (reg.installing || reg.waiting) {
      const sw = reg.installing || reg.waiting;
      sw.addEventListener('statechange', () => { if (sw.state === 'activated') location.reload(); });
    }
  }).catch(() => {});
}
