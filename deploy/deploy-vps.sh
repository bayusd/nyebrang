#!/usr/bin/env bash
# Nyebrang production-ish deploy (testnet demo) for a small VPS (Ubuntu 24.04, 2 vCPU / 4 GB).
# Installs: fnn v0.10.1 (LSP + demo payer), Node 24, Caddy (WSS + HTTPS), Nyebrang API.
# Usage:  DOMAIN=nyebrang.example.com bash deploy-vps.sh
# Secrets (payout key, node keys) are generated ON the VPS by this script — never copied from elsewhere.
set -euo pipefail
DOMAIN="${DOMAIN:?set DOMAIN=your.domain}"
FNN_VER="v0.10.1"
APP_DIR="/opt/nyebrang"

echo "== packages =="
sudo apt-get update -y
sudo apt-get install -y curl git unzip ca-certificates
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs caddy

echo "== fnn $FNN_VER =="
mkdir -p "$APP_DIR/bin"
cd "$APP_DIR/bin"
curl -fsSL -o fnn.zip "https://github.com/nervosnetwork/fiber/releases/download/${FNN_VER}/fnn-${FNN_VER}-x86_64-linux-portable.zip"
unzip -o fnn.zip >/dev/null
chmod +x fnn fnn-cli 2>/dev/null || chmod +x fnn*
./fnn --version || true

echo "== nodes (LSP on 8227/8228, demo payer on 8237/8238) =="
for n in lsp payer; do
  mkdir -p "$APP_DIR/nodes/$n"
  # testnet config template ships with the release bundle; copy + patch ports
  cp config/testnet/config.yml "$APP_DIR/nodes/$n/config.yml" 2>/dev/null || cp ../config/testnet/config.yml "$APP_DIR/nodes/$n/config.yml"
done
# LSP: auto-accept channels (contribute 100 CKB), announce WSS addr
python3 - <<'PY'
import re, pathlib
for name, rpc, p2p in [("lsp", 8227, 8228), ("payer", 8237, 8238)]:
    p = pathlib.Path(f"/opt/nyebrang/nodes/{name}/config.yml")
    s = p.read_text()
    s = re.sub(r'listening_addr:.*', f'listening_addr: "/ip4/0.0.0.0/tcp/{p2p}"', s, count=1)
    s = re.sub(r'rpc_listening_addr:.*', f'rpc_listening_addr: "127.0.0.1:{rpc}"', s, count=1)
    if name == "lsp":
        s = s.replace("auto_accept_channel_ckb_funding_amount: 0", "auto_accept_channel_ckb_funding_amount: 10000000000")
        s = s.replace("open_channel_auto_accept_min_ckb_funding_amount: 0", "open_channel_auto_accept_min_ckb_funding_amount: 10000000000")
    p.write_text(s)
print("configs patched")
PY

echo "== app =="
cd "$APP_DIR"
[ -d repo ] || git clone https://github.com/bayusd/nyebrang.git repo
cd repo/server && npm install --omit=dev
cd ../web/payer-src && npm install && npm run build   # builds ../payer-bundle.js
cd ../..

echo "== systemd units =="
sudo tee /etc/systemd/system/nyebrang-lsp.service >/dev/null <<EOF
[Unit]
Description=Nyebrang Fiber LSP
After=network.target
[Service]
WorkingDirectory=$APP_DIR/nodes/lsp
ExecStart=$APP_DIR/bin/fnn -c $APP_DIR/nodes/lsp/config.yml
Restart=always
[Install]
WantedBy=multi-user.target
EOF
sudo tee /etc/systemd/system/nyebrang-payer.service >/dev/null <<EOF
[Unit]
Description=Nyebrang demo payer node
After=network.target
[Service]
WorkingDirectory=$APP_DIR/nodes/payer
ExecStart=$APP_DIR/bin/fnn -c $APP_DIR/nodes/payer/config.yml
Restart=always
[Install]
WantedBy=multi-user.target
EOF
sudo tee /etc/systemd/system/nyebrang-api.service >/dev/null <<EOF
[Unit]
Description=Nyebrang API + web
After=network.target nyebrang-lsp.service
[Service]
WorkingDirectory=$APP_DIR/repo/server
Environment=PORT=8787
Environment=LSP_MULTIADDR=/dns4/$DOMAIN/tcp/443/wss/p2p/PEER_ID_PLACEHOLDER
ExecStart=/usr/bin/node src/server.mjs
Restart=always
[Install]
WantedBy=multi-user.target
EOF

echo "== Caddy (HTTPS + WSS to LSP P2P) =="
sudo tee /etc/caddy/Caddyfile >/dev/null <<EOF
$DOMAIN {
    # Fiber P2P over WSS (browser wallets dial /ws -> fnn plain WS on 8228)
    @fiber path /ws /ws/*
    handle @fiber {
        reverse_proxy 127.0.0.1:8228
    }
    handle {
        reverse_proxy 127.0.0.1:8787
    }
    header {
        Cross-Origin-Opener-Policy "same-origin"
        Cross-Origin-Embedder-Policy "require-corp"
        Cross-Origin-Resource-Policy "same-origin"
    }
}
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now nyebrang-lsp nyebrang-payer nyebrang-api caddy

cat <<'NEXT'
== manual finish (5 min) ==
1. Get LSP peer id:  curl -s -X POST http://127.0.0.1:8227 -H 'Content-Type: application/json' -d '{"id":1,"jsonrpc":"2.0","method":"node_info","params":[]}'
2. Put it into nyebrang-api.service LSP_MULTIADDR (replace PEER_ID_PLACEHOLDER), daemon-reload, restart api.
3. Fund nodes from the CKB testnet faucet (faucet.nervos.org): LSP >= 5,000 CKB (auto-accept contributions + channel reserves), payer >= 10,000 CKB (demo payments). Fund the API payout wallet (server/payout-key.json is generated on first API start; its address prints in `journalctl -u nyebrang-api` / GET /api/lsp/status) with >= 2,000 CKB.
4. Open payer->LSP channel: use repo server/open-channel2.mjs pattern (payer RPC 8237, 9,000 CKB) then wait ChannelReady.
5. Seed demo store:  cd /opt/nyebrang/repo/server && node seed.mjs
6. Verify: https://$DOMAIN/#/s/sari-surf-bali -> pay with demo payer -> Settled; then browser wallet flow.
NEXT
