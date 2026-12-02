#!/usr/bin/env bash
# Nyebrang free-deploy watchdog. Run every 5 min by cron (nyebrang-free-watchdog).
# - Restarts nodes/API/tunnels after VM replacement or tunnel death (start-free.sh is idempotent).
# - Verifies the PUBLIC url end-to-end (web 200 + /api/config + WS upgrade to LSP tunnel).
# - On URL change: updates PUBLIC-URL.txt and pushes DEMO-LINK.md to bayusd/nyebrang
#   so judges always have a stable pointer to the current demo URL.
set -u
FH="$HOME/workspace/fiber-hackathon"
FREE="$FH/nyebrang/deploy/free"
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
log() { echo "[$(date '+%F %T %Z')] $*" >> "$FREE/watchdog.log"; }

WEB_URL=$(sed -n 's/^web: //p' "$FH/PUBLIC-URL.txt" 2>/dev/null)
ok=1
# WS truth from this VM is unmeasurable (egress MITM stalls upgrades; external
# clients get 101 — proven from Simular Box). Liveness = public web 200 +
# local proxy WS 101.
[ -n "$WEB_URL" ] && [ "$(curl -s -m 12 -o /dev/null -w '%{http_code}' "$WEB_URL/api/rates" 2>/dev/null)" = "200" ] || ok=0
[ "$(curl -s -m 12 -o /dev/null -w '%{http_code}' -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H 'Sec-WebSocket-Version: 13' http://127.0.0.1:8890/ 2>/dev/null)" = "101" ] || ok=0

if [ "$ok" = "1" ]; then
  # Keep demo-payer peer link + liquidity healthy even when the tunnel is fine.
  node "$FREE/rebalance.mjs" >> "$FREE/watchdog.log" 2>&1 || log "WARN: rebalance failed"
  log "healthy $WEB_URL"; exit 0
fi

log "unhealthy (web=$WEB_URL) — running start-free.sh"
bash "$FREE/start-free.sh" >> "$FREE/watchdog.log" 2>&1
NEW_URL=$(sed -n 's/^web: //p' "$FH/PUBLIC-URL.txt" 2>/dev/null)
log "after restart: $NEW_URL"

# Stable pointer for judges: DEMO-LINK.md in the public repo.
if [ -n "$NEW_URL" ] && [ "$NEW_URL" != "$WEB_URL" ]; then
  cd "$FH/nyebrang" 2>/dev/null || exit 0
  cat > DEMO-LINK.md <<EOF
# Nyebrang — live demo

**Demo: https://bayusd.github.io/nyebrang/**

Demo store: https://bayusd.github.io/nyebrang/#/s/sari-surf-bali

The frontend is hosted on GitHub Pages (stable URL). The Fiber LSP + API run
on free hosting behind a rotating tunnel; the Pages frontend discovers the
current API host automatically. Testnet only — no real funds.
EOF
  if git add DEMO-LINK.md && git diff --cached --quiet; then
    log "DEMO-LINK.md unchanged (stable Pages pointer) — no push needed"
  elif git add DEMO-LINK.md && git commit -q -m "demo link: $NEW_URL" && git push -q origin HEAD 2>>"$FREE/watchdog.log"; then
    log "DEMO-LINK.md pushed: $NEW_URL"
  else
    log "WARN: DEMO-LINK push failed"
  fi
fi
