# Nyebrang deploy runbook

## Option A — small VPS (recommended, ~$4–6/mo, needs Boss approval to spend)

One script: [`deploy-vps.sh`](deploy-vps.sh). Ubuntu 24.04, 2 vCPU / 4 GB is plenty
(fnn ×2 + Node API + Caddy). Hetzner CX22 / Contabo / similar. Domain: any cheap
domain or a free subdomain (e.g. DuckDNS) — Caddy needs a public DNS name for
Let's Encrypt; a free DuckDNS name works.

Steps:
1. Boss approves the VPS spend (~$5/mo, cancel after judging).
2. Point DNS A record at the VPS.
3. `DOMAIN=nyebrang.example.com bash deploy-vps.sh` on the VPS.
4. Manual finish printed by the script (peer id → env, faucet funding, payer channel, seed).
5. Verify all three pay paths on the public URL.

Why VPS: browser wallets need WSS to the LSP with a stable address; judges may
visit any time during judging (results ~2 weeks after deadline). A VPS stays up
unattended; this VM and the Simular Box do not (VM replacements kill processes,
Box hibernates and its free credits run out).

## Option B — free fallback (no spend)

- Frontend on GitHub Pages (static; COOP/COEP via coi-serviceworker shim).
- API + LSP on this VM behind a tunnelmole HTTPS tunnel; a watchdog cron
  restarts nodes/API/tunnel after VM replacements and republishes the API URL
  into the frontend config.
- Risks: tunnel URL churn, VM replacement downtime during judging, egress-proxy
  flakiness for the browser wallet's WSS leg. The demo video carries the proof
  if the live demo is down when a judge visits.

## Either way

- Testnet only. Keys generated on the host; nothing secret leaves this VM.
- Demo store seeded identically; demo payer labeled in UI.
- Keep the local stack runnable (`spike/run-nodes.sh start` + `node src/server.mjs`)
  as the video-recording environment.
