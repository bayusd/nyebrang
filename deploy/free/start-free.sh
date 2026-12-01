#!/usr/bin/env bash
# Nyebrang FREE deploy: this VM + ONE localhost.run tunnel + upgrade-routing proxy.
#   tunnel -> 127.0.0.1:8890 (proxy.mjs) -> HTTP 8787 (API+web) / WS-upgrade 8228 (fnn LSP)
# Browser wallets dial wss://<tunnel-host>/ via LSP_MULTIADDR=/dns4/<host>/tcp/443/wss/p2p/<peer>.
# Idempotent. Writes PUBLIC-URL.txt. localhost.run free burst exhausts under rapid
# retries (502 + broken pipe): this script retries a few times, then leaves recovery
# to the watchdog cron (spaced retries while burst replenishes).
set -u
FH="$HOME/workspace/fiber-hackathon"
FREE="$FH/nyebrang/deploy/free"
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
PEER_ID="QmQgti7Xwy8ckUAirpzLHWw7kRd4HyVysEVcDiLTGy3cXi"
mkdir -p "$FREE"
log() { echo "[$(date '+%F %T %Z')] $*" | tee -a "$FREE/start-free.log"; }

# 1) Fiber nodes + CKB relay
bash "$FH/spike/run-nodes.sh" start >>"$FREE/start-free.log" 2>&1
for i in $(seq 1 30); do
  curl -s -m 3 -X POST http://127.0.0.1:8227 -H 'Content-Type: application/json' \
    -d '{"id":1,"jsonrpc":"2.0","method":"node_info","params":[]}' 2>/dev/null | grep -q '"result"' && break
  sleep 2
done
log "LSP RPC up"
# Payer->LSP peer link (ChannelReady with a disconnected peer routes 0 outbound)
curl -s -m 5 -X POST http://127.0.0.1:8237 -H 'Content-Type: application/json' \
  -d '{"id":1,"jsonrpc":"2.0","method":"connect_peer","params":[{"address":"/ip4/127.0.0.1/tcp/8228","save":true}]}' >/dev/null 2>&1
sleep 3
# Demo-payer liquidity (no-op when healthy; opens a channel when drained)
node "$FREE/rebalance.mjs" >> "$FREE/start-free.log" 2>&1 || log "WARN: rebalance failed"

# 2) API server
start_api() {
  cd "$FH/nyebrang/server"
  [ -f "$FREE/api.env" ] && set -a && . "$FREE/api.env" && set +a
  nohup node src/server.mjs >> server-public.log 2>&1 &
  echo $! > server.pid
  log "API started pid $! LSP_MULTIADDR=${LSP_MULTIADDR:-default}"
}
api_up() { curl -s -m 5 http://127.0.0.1:8787/api/rates >/dev/null 2>&1; }
api_up || start_api
for i in $(seq 1 20); do api_up && break; sleep 2; done
api_up && log "API up on 8787" || log "WARN: API not answering"

# 3) Upgrade-routing proxy on 8890
proxy_up() { curl -s -m 5 http://127.0.0.1:8890/api/rates >/dev/null 2>&1; }
if ! proxy_up; then
  (cd "$FREE" && nohup node proxy.mjs >> proxy.log 2>&1 & echo $! > proxy.pid)
  sleep 2
fi
proxy_up && log "proxy up on 8890" || log "WARN: proxy not answering"

# 4) Single tunnel -> 8890
tunnel_url() { grep -oE 'https://[a-z0-9.-]+\.lhr\.life' "$FREE/web-tunnel.log" 2>/dev/null | head -1; }
ws_code() { curl -s -m 12 -o /dev/null -w '%{http_code}' -H 'Connection: Upgrade' -H 'Upgrade: websocket' \
  -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H 'Sec-WebSocket-Version: 13' "$1/" 2>/dev/null; }
# NOTE: WS checks against the tunnel from THIS VM always fail (sandbox egress MITM
# stalls upgrades; proven 2 Dec 2026: box/direct clients get 101, VM curl gets 000).
# Tunnel liveness = public web 200 + local proxy WS 101. External WS truth is
# verified from the Simular Box (see PUBLIC-VERIFY.md).
tunnel_alive() {
  local url; url=$(tunnel_url); [ -n "$url" ] || return 1
  [ -f "$FREE/web-tunnel.pid" ] && kill -0 "$(cat "$FREE/web-tunnel.pid")" 2>/dev/null || return 1
  [ "$(curl -s -m 12 -o /dev/null -w '%{http_code}' "$url/api/rates" 2>/dev/null)" = "200" ] && [ "$(ws_code http://127.0.0.1:8890)" = "101" ]
}
start_tunnel() {
  local attempt=0
  for attempt in 1 2 3; do
    log "starting tunnel -> localhost:8890 (attempt ${attempt:-?})"
    rm -f "$FREE/web-tunnel.log"
    nohup ssh -n -o ProxyCommand="python3 $HOME/workspace/vnc/proxy-command.py %h %p" \
      -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
      -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes \
      -R 80:localhost:8890 nokey@localhost.run -- --output json \
      > "$FREE/web-tunnel.log" 2>&1 &
    echo $! > "$FREE/web-tunnel.pid"
    for w in $(seq 1 20); do
      sleep 2
      [ -n "$(tunnel_url)" ] && { log "tunnel: $(tunnel_url)"; return 0; }
      kill -0 "$(cat "$FREE/web-tunnel.pid")" 2>/dev/null || break
    done
    log "WARN: tunnel attempt ${attempt:-?} failed: $(tail -1 "$FREE/web-tunnel.log" 2>/dev/null | head -c 200)"
    sleep 5
  done
  return 1
}
tunnel_alive || start_tunnel
WEB_URL=$(tunnel_url); HOST=${WEB_URL#https://}

# 5) Point API at public LSP multiaddr
WANT_MA="/dns4/$HOST/tcp/443/wss/p2p/$PEER_ID"
CUR_MA=$(curl -s -m 5 http://127.0.0.1:8787/api/config 2>/dev/null | sed -n 's/.*"lspMultiaddr":"\([^"]*\)".*/\1/p')
if [ -n "$HOST" ] && [ "$CUR_MA" != "$WANT_MA" ]; then
  printf 'LSP_MULTIADDR=%s\nLSP_WS_URL=wss://%s\n' "$WANT_MA" "$HOST" > "$FREE/api.env"
  fuser -k 8787/tcp >/dev/null 2>&1; sleep 2; start_api
  for i in $(seq 1 20); do api_up && break; sleep 2; done
  log "API restarted with $WANT_MA"
fi

# 5b) Push the API pointer immediately (before verify) — tunnel lifetimes are
# short; every second of pointer latency eats the usable window.
if [ ! -e /tmp/ghpages/.git ]; then
  (cd "$FH/nyebrang" && git worktree prune && git fetch -q origin gh-pages && git worktree add -q /tmp/ghpages gh-pages) >>"$FREE/start-free.log" 2>&1 || true
fi
if [ -e /tmp/ghpages/.git ] && [ -n "$HOST" ]; then
  printf '{"api":"%s","updated":"%s"}\n' "$WEB_URL" "$(date -u +%FT%TZ)" > /tmp/ghpages/api-base.json
  (cd /tmp/ghpages && git add api-base.json && git commit -q -m "api pointer: $WEB_URL" && git push -q origin gh-pages) >>"$FREE/start-free.log" 2>&1 \
    && log "pages api-base.json -> $WEB_URL" || log "pages pointer push failed (non-fatal)"
fi

# 6) Verify public surface (web 200 via tunnel; WS 101 via local proxy — VM-side
# tunnel WS checks are invalid behind the egress MITM, see tunnel_alive note)
WEB_CODE=$(curl -s -m 15 -o /dev/null -w '%{http_code}' "$WEB_URL/" 2>/dev/null)
WS_CODE=$(ws_code http://127.0.0.1:8890)
CFG_MA=$(curl -s -m 15 "$WEB_URL/api/config" 2>/dev/null | sed -n 's/.*"lspMultiaddr":"\([^"]*\)".*/\1/p')
log "verify: web=$WEB_CODE ws=$WS_CODE multiaddr=$CFG_MA"

cat > "$FH/PUBLIC-URL.txt" <<EOF
web: $WEB_URL
lsp-multiaddr: $WANT_MA
updated: $(date '+%F %T %Z')
web-http: $WEB_CODE
ws-upgrade-http: $WS_CODE
EOF
log "PUBLIC-URL.txt: $WEB_URL (web=$WEB_CODE ws=$WS_CODE)"
# Ensure the fast watchdog loop is running (30s cadence; cron relaunches after VM replacement)
if [ ! -f "$FREE/watchdog-loop.pid" ] || ! kill -0 "$(cat "$FREE/watchdog-loop.pid" 2>/dev/null)" 2>/dev/null; then
  (nohup bash "$FREE/watchdog-loop.sh" >/dev/null 2>&1 &)
  log "watchdog-loop started"
fi
[ "$WEB_CODE" = "200" ] && [ "$WS_CODE" = "101" ]
