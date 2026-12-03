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
# WS truth from this VM is unmeasurable (egress MITM stalls upgrades; external
# clients get 101 — proven from Simular Box). VM-side public web probe is
# ALSO unreliable: egress returns 000 to *.app.lhr.life while external
# clients get 200 (proven 3 Dec 00:28 UTC). Liveness = local proxy WS 101 +
# (public web 200 OR a live registered SSH tunnel session). Restarting on a
# blind VM probe churns mints and drains localhost.run burst.
PUBLIC_OK=0
[ -n "$WEB_URL" ] && [ "$(curl -s -m 12 -o /dev/null -w '%{http_code}' "$WEB_URL/api/rates" 2>/dev/null)" = "200" ] && PUBLIC_OK=1
LOCAL_WS_OK=0
[ "$(curl -s -m 12 -o /dev/null -w '%{http_code}' -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H 'Sec-WebSocket-Version: 13' http://127.0.0.1:8890/ 2>/dev/null)" = "101" ] && LOCAL_WS_OK=1
SSH_OK=0
pgrep -f "ssh -n -o ProxyCommand" >/dev/null 2>&1 && SSH_OK=1
ok=0
[ "$LOCAL_WS_OK" = "1" ] && { [ "$PUBLIC_OK" = "1" ] || [ "$SSH_OK" = "1" ]; } && ok=1

if [ "$ok" = "1" ]; then
  # Keep demo-payer peer link + liquidity healthy even when the tunnel is fine.
  node "$FREE/rebalance.mjs" >> "$FREE/watchdog.log" 2>&1 || log "WARN: rebalance failed"
  if [ "$PUBLIC_OK" = "1" ]; then log "healthy $WEB_URL"; else log "healthy $WEB_URL (VM probe blind; ssh session alive)"; fi
  exit 0
fi

# Cooldown: when only the public web leg fails (VM-side GET is unreliable and
# localhost.run burst exhaustion kills tunnels fast), restarting every 2 min
# burns more burst and keeps the demo down. If the local stack is healthy
# (API + proxy WS) and we restarted <10 min ago, let the burst replenish.
LAST_RESTART_FILE="$FREE/last-restart.epoch"
NOW_EPOCH=$(date +%s)
LAST_RESTART=$(cat "$LAST_RESTART_FILE" 2>/dev/null || echo 0)
LOCAL_OK=1
[ "$(curl -s -m 8 -o /dev/null -w '%{http_code}' http://127.0.0.1:8787/api/config 2>/dev/null)" = "200" ] || LOCAL_OK=0
[ "$(curl -s -m 8 -o /dev/null -w '%{http_code}' -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H 'Sec-WebSocket-Version: 13' http://127.0.0.1:8890/ 2>/dev/null)" = "101" ] || LOCAL_OK=0
MANAGER_ALIVE=0
MPID=$(cat "$FREE/tunnel-manager.pid" 2>/dev/null)
[ -n "$MPID" ] && kill -0 "$MPID" 2>/dev/null && MANAGER_ALIVE=1
if [ "$LOCAL_OK" = "1" ] && [ "$MANAGER_ALIVE" = "1" ] && [ $((NOW_EPOCH - LAST_RESTART)) -lt 600 ]; then
  log "cooldown: local stack healthy, web leg failing, last restart $((NOW_EPOCH - LAST_RESTART))s ago — letting tunnel burst replenish"
  exit 0
fi
echo "$NOW_EPOCH" > "$LAST_RESTART_FILE"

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
