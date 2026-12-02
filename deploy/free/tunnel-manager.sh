#!/usr/bin/env bash
# Tunnel manager: keeps a FRESH localhost.run tunnel pointed at the proxy.
# Free tunnels live ~60-120s; pointer propagation eats most of that. So:
# mint a standby tunnel when the current one is 45s old, flip the pointer to
# it (API multiaddr follows), retire the old one after a grace period.
# The frontend therefore almost always points at a tunnel with >=40s of life.
set -u
FH="$HOME/workspace/fiber-hackathon"
FREE="$FH/nyebrang/deploy/free"
PEER_ID="QmQgti7Xwy8ckUAirpzLHWw7kRd4HyVysEVcDiLTGy3cXi"
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
log() { echo "[$(date '+%F %T %Z')] $*" >> "$FREE/tunnel-manager.log"; }
exec 9>"$FREE/tunnel-manager.lock"
flock -n 9 || { log "another tunnel-manager holds the lock; exiting"; exit 0; }
echo $$ > "$FREE/tunnel-manager.pid"

CUR_HOST=""; CUR_PID=""; CUR_BORN=0
OLD_PID=""

mint() { # echoes "host pid" (host empty on failure)
  local logf="$FREE/tunnel-mint.log"
  local attempt host pid
  for attempt in 1 2 3; do
    : > "$logf"
    ssh -n -o ProxyCommand="python3 $HOME/workspace/vnc/proxy-command.py %h %p" \
      -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
      -o ServerAliveInterval=15 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes \
      -R 80:localhost:8890 nokey@localhost.run -- --output json >> "$logf" 2>&1 9>&- &
    pid=$!
    host=""
    for i in $(seq 1 20); do
      host=$(grep -oE 'https://[a-z0-9.-]+\.lhr\.life' "$logf" | head -1 | sed 's|https://||')
      [ -n "$host" ] && break
      kill -0 "$pid" 2>/dev/null || break
      sleep 1
    done
    [ -n "$host" ] && { echo "$host $pid"; return 0; }
    kill "$pid" 2>/dev/null; sleep 3
  done
  echo " 0"
}

flip() { # $1=host
  local host="$1"
  printf 'LSP_MULTIADDR=/dns4/%s/tcp/443/wss/p2p/%s\nLSP_WS_URL=wss://%s\n' "$host" "$PEER_ID" "$host" > "$FREE/api.env"
  fuser -k 8787/tcp >/dev/null 2>&1
  for i in $(seq 1 15); do curl -s -m 2 http://127.0.0.1:8787/api/config >/dev/null 2>&1 || break; sleep 1; done
  (cd "$FH/nyebrang/server" && set -a && . ../deploy/free/api.env && set +a && nohup node src/server.mjs >> server-public.log 2>&1 9>&- & echo $! > server.pid)
  local ok=0
  for i in $(seq 1 20); do
    if curl -s -m 3 http://127.0.0.1:8787/api/config 2>/dev/null | grep -q "$host"; then ok=1; break; fi
    sleep 1
  done
  if [ "$ok" != "1" ]; then
    log "API restart retry for $host"
    fuser -k 8787/tcp >/dev/null 2>&1; sleep 3
    (cd "$FH/nyebrang/server" && set -a && . ../deploy/free/api.env && set +a && nohup node src/server.mjs >> server-public.log 2>&1 9>&- & echo $! > server.pid)
    for i in $(seq 1 20); do curl -s -m 3 http://127.0.0.1:8787/api/config 2>/dev/null | grep -q "$host" && break; sleep 1; done
  fi
  printf 'web: https://%s\nlsp-multiaddr: /dns4/%s/tcp/443/wss/p2p/%s\nupdated: %s\n' "$host" "$host" "$PEER_ID" "$(date '+%F %T %Z')" > "$FH/PUBLIC-URL.txt"
  if [ ! -e /tmp/ghpages/.git ]; then
    (cd "$FH/nyebrang" && git worktree prune && git fetch -q origin gh-pages && git worktree add -q /tmp/ghpages gh-pages) >>"$FREE/tunnel-manager.log" 2>&1 || true
  fi
  if [ -e /tmp/ghpages/.git ]; then
    printf '{"api":"https://%s","updated":"%s"}\n' "$host" "$(date -u +%FT%TZ)" > /tmp/ghpages/api-base.json
    (cd /tmp/ghpages && git add api-base.json && git commit -q -m "api pointer: $host" && git push -q origin gh-pages) >>"$FREE/tunnel-manager.log" 2>&1 \
      && log "pointer -> $host" || log "pointer push failed"
  fi
}

log "tunnel-manager started"
FAILS=0
while true; do
  now=$(date +%s)
  alive=0; [ -n "$CUR_PID" ] && kill -0 "$CUR_PID" 2>/dev/null && alive=1
  age=$((now - CUR_BORN))
  # Standby threshold 70s (was 45s): minting too eagerly burns the free-tier
  # burst and keeps it exhausted. On mint failure, back off so the burst can
  # replenish instead of hammering every 5s.
  if [ "$alive" = "0" ] || [ "$age" -ge 70 ]; then
    read -r NHOST NPID <<< "$(mint)"
    if [ -n "$NHOST" ] && [ "$NHOST" != "0" ]; then
      FAILS=0
      log "minted $NHOST (pid $NPID, prev age ${age}s alive=$alive)"
      flip "$NHOST"
      [ -n "$CUR_PID" ] && [ "$CUR_PID" != "$NPID" ] && OLD_PID="$CUR_PID"
      CUR_HOST="$NHOST"; CUR_PID="$NPID"; CUR_BORN=$(date +%s)
      if [ -n "$OLD_PID" ]; then (sleep 20; kill "$OLD_PID" 2>/dev/null) & OLD_PID=""; fi
    else
      FAILS=$((FAILS+1))
      BACKOFF=$((15 * FAILS)); [ "$BACKOFF" -gt 90 ] && BACKOFF=90
      log "mint failed (fails=$FAILS, backoff ${BACKOFF}s)"
      [ -n "$NPID" ] && kill "$NPID" 2>/dev/null
      sleep "$BACKOFF"
    fi
  fi
  sleep 5
done
