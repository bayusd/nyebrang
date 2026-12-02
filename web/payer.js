// Browser payer wallet UI — mounts a real Fiber WASM node into the pay page.
// The 16 MB fiber-js bundle (payer-bundle.js) lazy-loads on first use.
const FAUCET = 'https://faucet.nervos.org/';

export async function mountPayer(el, { getInvoice, ensureInvoice, onPayStart, api, lang }) {
  const L = (en, id) => (lang === 'id' ? id : en);
  el.innerHTML = `
    <div class="wallet-steps">
      <div class="feed-item"><span>1 · ${L('Start browser wallet', 'Mulai wallet browser')}</span><span id="pw-s1">…</span></div>
      <div class="feed-item"><span>2 · ${L('Fund with testnet CKB', 'Danai dengan CKB testnet')}</span><span id="pw-s2">…</span></div>
      <div class="feed-item"><span>3 · ${L('Open Fiber channel', 'Buka channel Fiber')}</span><span id="pw-s3">…</span></div>
      <div class="feed-item"><span>4 · ${L('Pay this invoice', 'Bayar invoice ini')}</span><span id="pw-s4">…</span></div>
    </div>
    <div id="pw-body"><p class="muted">${L('Loading wallet…', 'Memuat wallet…')}</p></div>`;
  const body = el.querySelector('#pw-body');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const setStep = (n, txt, ok = false) => {
    const s = el.querySelector('#pw-s' + n);
    if (s) s.innerHTML = ok ? `<strong style="color:var(--ok)">✓ ${esc(txt)}</strong>` : esc(txt);
  };
  const err = (msg) => { body.innerHTML = `<div class="error-box">${esc(msg)}</div>`; };

  if (!window.crossOriginIsolated) {
    return err(L('This browser context cannot run the WASM wallet (cross-origin isolation unavailable). Use the demo payer or copy the invoice into an external Fiber wallet.',
      'Konteks browser ini tidak bisa menjalankan wallet WASM. Gunakan payer demo atau salin invoice ke wallet Fiber eksternal.'));
  }

  let mod;
  try { mod = await import('./payer-bundle.js?v=20261202o'); }
  catch (e) { return err(L('Wallet bundle failed to load: ', 'Bundle wallet gagal dimuat: ') + e.message); }

  const wallet = mod.createWallet({
    apiBase: window.NYEBRANG_API || '',
    onEvent: (stage, data) => {
      if (stage === 'channel-state') setStep(3, data.state + '…');
    },
  });

  try {
    setStep(1, L('starting…', 'memulai…'));
    const t0 = Date.now();
    await wallet.start();
    setStep(1, `${((Date.now() - t0) / 1000).toFixed(0)}s`, true);
    wallet.waitPeer().catch(() => {}); // background: funding UI must not wait on peer dial
  } catch (e) {
    return err(L('Wallet failed to start: ', 'Wallet gagal mulai: ') + e.message);
  }

  const invoice = await ensureInvoice();
  if (!invoice) return err(L('No invoice yet — create one first.', 'Belum ada invoice — buat dulu.'));
  const plan = wallet.planFor(invoice.amountCkb);
  const address = wallet.address();

  async function refreshFunding() {
    const [bal, ch] = await Promise.all([wallet.balanceCkb().catch(() => 0), wallet.channel()]);
    const readyLocal = wallet.channelReadyLocalCkb(ch);
    if (readyLocal >= invoice.amountCkb) {
      setStep(2, L('channel funded', 'channel terdanai'), true);
      setStep(3, L('Ready', 'Siap'), true);
      body.innerHTML = `<p>${L('Your channel has', 'Channel Anda punya')} <strong>${readyLocal.toLocaleString()} CKB</strong> ${L('available.', 'tersedia.')}</p>
        <button class="btn" id="pw-pay" style="width:100%">${L('Pay', 'Bayar')} ${invoice.amountCkb.toLocaleString()} CKB</button>`;
      body.querySelector('#pw-pay').onclick = doPay;
      return;
    }
    if (ch && ch.state?.state_name !== 'ChannelReady') {
      const state = ch.state?.state_name;
      setStep(3, state + '…');
      // Keep re-dialing the LSP: the peer link may have dropped on a tunnel rotation.
      if (!wallet._dialing) { wallet._dialing = true; wallet.waitPeer(60000).catch(() => {}).finally(() => { wallet._dialing = false; }); }
      if (wallet._stuckState !== state) { wallet._stuckState = state; wallet._stuckSince = Date.now(); }
      const stuck = Date.now() - (wallet._stuckSince || 0) > 180000;
      body.innerHTML = `<p class="muted">${L('Channel is opening — keep this tab open (usually 2–3 minutes).', 'Channel sedang dibuka — biarkan tab ini terbuka (biasanya 2–3 menit).')}</p>
        ${stuck ? `<div class="held-box">${L('This channel looks stuck (no progress for 3+ minutes). You can reset it and open a fresh one — your CKB stays in your wallet.', 'Channel ini terlihat macet (tidak ada progres 3+ menit). Anda bisa me-reset dan membuka yang baru — CKB tetap di wallet Anda.')}
        <div class="share-row"><button class="btn small accent" id="pw-abandon">${L('Reset stuck channel', 'Reset channel macet')}</button></div></div>` : ''}`;
      const ab = body.querySelector('#pw-abandon');
      if (ab) ab.onclick = async () => {
        ab.disabled = true;
        try { await wallet.abandonChannel(ch.channel_id); wallet._stuckState = null; refreshFunding(); }
        catch (e) { err(L('Reset failed: ', 'Reset gagal: ') + e.message); }
      };
      setTimeout(refreshFunding, 6000);
      return;
    }
    const enough = bal >= plan.needBalance;
    setStep(2, enough ? `${bal.toLocaleString()} CKB` : `${bal.toLocaleString()} / ${plan.needBalance.toLocaleString()} CKB`, enough);
    body.innerHTML = `
      <p>${L('Send testnet CKB to your browser wallet address:', 'Kirim CKB testnet ke alamat wallet browser Anda:')}</p>
      <div class="copyable"><input readonly id="pw-address" value="${address}"><button class="btn small" id="pw-copy">${L('Copy', 'Salin')}</button></div>
      <p class="hint">${L(`You need ≥ ${plan.needBalance.toLocaleString()} CKB (channel ${plan.funding.toLocaleString()} + change-cell buffer). One faucet claim (10,000 CKB) covers this item. Balance refreshes automatically.`,
        `Anda butuh ≥ ${plan.needBalance.toLocaleString()} CKB (channel ${plan.funding.toLocaleString()} + buffer change-cell). Satu klaim faucet (10.000 CKB) cukup untuk item ini. Saldo ter-refresh otomatis.`)}</p>
      <div class="share-row">
        <a class="btn small accent" target="_blank" rel="noopener" href="${FAUCET}">${L('Open testnet faucet', 'Buka faucet testnet')}</a>
        <button class="btn small" id="pw-open" ${enough ? '' : 'disabled'}>${L('Open channel', 'Buka channel')} (${plan.funding.toLocaleString()} CKB)</button>
      </div>
      <p class="hint">${L('Demo testnet keys are stored in this browser only — never send real funds to this wallet. Clearing site data creates a new wallet identity.', 'Kunci demo testnet hanya tersimpan di browser ini — jangan pernah kirim dana asli ke wallet ini. Menghapus data situs membuat identitas wallet baru.')}</p>`;
    body.querySelector('#pw-copy').onclick = async () => { await navigator.clipboard.writeText(address).catch(() => {}); };
    const openBtn = body.querySelector('#pw-open');
    if (openBtn) openBtn.onclick = async () => {
      openBtn.disabled = true;
      try {
        await wallet.openChannel(plan.funding);
        setStep(3, L('Ready', 'Siap'), true);
        refreshFunding();
      } catch (e) {
        err(L('Channel open failed (' + e.message + '). Re-check balance and try again.', 'Buka channel gagal (' + e.message + '). Periksa saldo dan coba lagi.'));
        setTimeout(refreshFunding, 4000);
      }
    };
    if (!enough) setTimeout(refreshFunding, 8000);
  }

  async function doPay() {
    setStep(4, L('sending…', 'mengirim…'));
    if (onPayStart) onPayStart();
    const btn = body.querySelector('#pw-pay');
    if (btn) btn.disabled = true;
    try {
      const inv = getInvoice() || invoice;
      // Re-verify channel liquidity right before sending: the channel may
      // have been drained or closed since the funding screen rendered.
      const ch = await wallet.channel();
      if (wallet.channelReadyLocalCkb(ch) < inv.amountCkb) {
        throw new Error(L('Channel liquidity is below the invoice amount — top up and try again.', 'Likuiditas channel di bawah nominal invoice — tambah dana dan coba lagi.'));
      }
      await wallet.pay(inv.invoiceAddress);
      setStep(4, L('Success', 'Berhasil'), true);
      body.innerHTML = `<div class="unlock-box">✓ ${L('Payment sent from your browser wallet — watch the receipt above flip to Settled.', 'Pembayaran terkirim dari wallet browser Anda — lihat struk di atas berubah jadi Settled.')}</div>`;
    } catch (e) {
      setStep(4, L('failed', 'gagal'));
      err(L('Payment failed: ', 'Pembayaran gagal: ') + e.message);
      setTimeout(refreshFunding, 3000);
    }
  }

  refreshFunding();
}
