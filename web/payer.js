// Browser payer wallet (fiber-js WASM node). Real integration lands with the
// WASM probe results; this module keeps the pay page functional meanwhile.
export async function mountPayer(el, { lang }) {
  el.innerHTML = `<p class="hint">${lang === 'id'
    ? 'Wallet browser sedang disiapkan. Gunakan payer demo atau salin invoice untuk wallet Fiber eksternal.'
    : 'Browser wallet is being prepared. Use the demo payer or copy the invoice for an external Fiber wallet.'}</p>`;
}
