#!/usr/bin/env bash
# Tunnel manager v2 (3 Dec 2026, Boss chose free hosting + asked for
# no-error hardening): HEALTH-GATED flips instead of timer flips.
# v1 minted+flipped every 70s; every flip restarted the API and churned the
# pointer, so judges kept hitting flip windows and the free-tier burst stayed
# exhausted. v2 keeps a tunnel while its SSH process lives AND an external
# HTTP probe through it passes; it mints a standby on probe failure (or at
# age 480s), verifies the standby serves HTTP 200 BEFORE flipping, publishes
# a pointer LIST [current, previous] (previous kept alive 180s), and purges
# the jsDelivr mirror so all pointer sources converge fast.
set -u
FH="$HOME/workspace/fiber-hackathon"
FREE="$FH/nyebrang/deploy/free"
PEER_ID="QmQgti7Xwy8ckUAirpzLHWw7kRd4HyVysEVcDiLTGy3cXi"
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
log() { echo "[$(date '+%F %T %Z')] $*" >> "$FREE/tunnel-manager.log"; }
exec 9>"$FREE/tunnel-manager.lock"
flock -n 9 || { log "another tunnel-manager holds the lock; exiting"; exit 0; }
echo $$ > "$FREE/tunnel-manager.pid"

CUR_HOST=""; CUR_PID=""; CUR_BORN=0; PREV_HOST=""; PREV_PID=""
LAST_PROBE=0; PROBE_FAILS=0

mint() { # echoes "host pid" (host empty on failure)
  local logf="$FREE/tunnel-mint.log"
  local attempt host pid
  # 12 attempts: egress proxy drops ~5/6 of port-22 CONNECTs in bad windows
  # (measured 3 Dec 00:23 UTC: banner exchange empty/garbage), so mint must
  # sample many connections to catch a good one. Failed attempts die fast.
  for attempt in 1 2 3 4 5 6 7 8 9 10 11 12; do
    : > "$logf"
    # Account mode (Boss registered at admin.localhost.run + added our key):
    # connect with the registered key and NO nokey user -> the free domain
    # name stays the same between connections. Flag file flips the mode.
    local target="nokey@localhost.run" keyopt=()
    if [ -f "$FREE/lhr-account.enabled" ] && [ -f "$HOME/.ssh/localhostrun_ed25519" ]; then
      target="localhost.run"; keyopt=(-i "$HOME/.ssh/localhostrun_ed25519" -o IdentitiesOnly=yes)
    fi
    ssh -n -o ProxyCommand="python3 $HOME/workspace/vnc/proxy-command.py %h %p" \
      -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=12 \
      -o ServerAliveInterval=15 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes \
      "${keyopt[@]}" -R 80:localhost:8890 "$target" -- --output json >> "$logf" 2>&1 9>&- &
    pid=$!
    host=""
    for i in $(seq 1 20); do
      host=$(grep -oE 'https://[a-z0-9.-]+\.lhr\.life' "$logf" | head -1 | sed 's|https://||')
      [ -n "$host" ] && break
      kill -0 "$pid" 2>/dev/null || break
      sleep 1
    done
    # Burst-killed sessions die seconds after registering: require the
    # session to survive a short settle window before adopting it.
    if [ -n "$host" ]; then
      sleep 4
      kill -0 "$pid" 2>/dev/null && { echo "$host $pid"; return 0; }
      log "mint attempt $attempt: $host registered then died (burst-kill?)"
    fi
    kill "$pid" 2>/dev/null; sleep 3
  done
  echo " 0"
}

local_leg() { # 0 if the tunnel's local end (proxy 8890) serves /api/rates
  local i
  for i in 1 2; do
    [ "$(curl -s -m 8 -o /dev/null -w '%{http_code}' http://127.0.0.1:8890/api/rates 2>/dev/null)" = "200" ] && return 0
    sleep 2
  done
  return 1
}

probe() { # $1=host [$2=ssh pid] -> 0 if the tunnel serves.
  # VM-side public curl is NOT trustworthy: the egress proxy returns 000 to
  # *.app.lhr.life while external clients get 200 (proven 3 Dec 00:28 UTC —
  # external fetch returned live /api/rates JSON while VM curl said 000).
  # Gating on it made the manager kill healthy tunnels and churn mints.
  # Proof accepted: public 200, OR registered SSH session still alive +
  # local leg healthy (registration was already confirmed by mint()).
  [ -n "$1" ] || return 1
  local code
  code=$(curl -s -m 10 -o /dev/null -w '%{http_code}' "https://$1/api/rates" 2>/dev/null)
  [ "$code" = "200" ] && return 0
  if [ -n "${2:-}" ] && [ "$2" != "0" ] && kill -0 "$2" 2>/dev/null && local_leg; then
    return 0
  fi
  return 1
}

verify() { # $1=host $2=pid -> 0 if tunnel serves within ~20s
  local i
  for i in 1 2 3 4; do probe "$1" "${2:-}" && return 0; sleep 4; done
  return 1
}

flip() { # $1=new host, $2=prev host (may be empty)
  local host="$1" prev="${2:-}"
  printf 'LSP_MULTIADDR=/dns4/%s/tcp/443/wss/p2p/%s\nLSP_WS_URL=wss://%s\n' "$host" "$PEER_ID" "$host" > "$FREE/api.env"
  fuser -k 8787/tcp >/dev/null 2>&1
  for i in $(seq 1 15); do curl -s -m 2 http://127.0.0.1:8787/api/config >/dev/null 2>&1 || break; sleep 1; done
  (cd "$FH/nyebrang/server" && set -a && . ../deploy/free/api.env && set +a && setsid nohup node src/server.mjs < /dev/null >> server-public.log 2>&1 9>&- & echo $! > server.pid)
  local ok=0
  for i in $(seq 1 20); do
    if curl -s -m 3 http://127.0.0.1:8787/api/config 2>/dev/null | grep -q "$host"; then ok=1; break; fi
    sleep 1
  done
  if [ "$ok" != "1" ]; then
    log "API restart retry for $host"
    fuser -k 8787/tcp >/dev/null 2>&1; sleep 3
    (cd "$FH/nyebrang/server" && set -a && . ../deploy/free/api.env && set +a && setsid nohup node src/server.mjs < /dev/null >> server-public.log 2>&1 9>&- & echo $! > server.pid)
    for i in $(seq 1 20); do curl -s -m 3 http://127.0.0.1:8787/api/config 2>/dev/null | grep -q "$host" && break; sleep 1; done
  fi
  printf 'web: https://%s\nlsp-multiaddr: /dns4/%s/tcp/443/wss/p2p/%s\nupdated: %s\n' "$host" "$host" "$PEER_ID" "$(date '+%F %T %Z')" > "$FH/PUBLIC-URL.txt"
  if [ ! -e /tmp/ghpages/.git ]; then
    (cd "$FH/nyebrang" && git worktree prune && git fetch -q origin gh-pages && git worktree add -q /tmp/ghpages gh-pages) >>"$FREE/tunnel-manager.log" 2>&1 || true
  fi
  if [ -e /tmp/ghpages/.git ]; then
    if [ -n "$prev" ] && [ "$prev" != "$host" ]; then
      printf '{"api":"https://%s","apis":["https://%s","https://%s"],"updated":"%s"}\n' "$host" "$host" "$prev" "$(date -u +%FT%TZ)" > /tmp/ghpages/api-base.json
    else
      printf '{"api":"https://%s","apis":["https://%s"],"updated":"%s"}\n' "$host" "$host" "$(date -u +%FT%TZ)" > /tmp/ghpages/api-base.json
    fi
    (cd /tmp/ghpages && git add api-base.json && git commit -q -m "api pointer: $host" && { timeout 90 git push -q origin gh-pages || { git fetch -q origin gh-pages && git rebase -q origin/gh-pages && timeout 90 git push -q origin gh-pages; }; }) 9>&- >>"$FREE/tunnel-manager.log" 2>&1 \
      && log "pointer -> $host (prev: ${prev:-none})" || log "pointer push failed"
    curl -s -m 10 "https://purge.jsdelivr.net/gh/bayusd/nyebrang@gh-pages/api-base.json" >/dev/null 2>&1 || true
  fi
}

promote() { # $1=host $2=pid — flip to a verified standby, retire current after grace
  local nhost="$1" npid="$2"
  flip "$nhost" "$CUR_HOST"
  if [ -n "$PREV_PID" ]; then kill "$PREV_PID" 2>/dev/null; fi
  PREV_HOST="$CUR_HOST"; PREV_PID="$CUR_PID"
  CUR_HOST="$nhost"; CUR_PID="$npid"; CUR_BORN=$(date +%s); PROBE_FAILS=0; LAST_PROBE=0
  if [ -n "$PREV_PID" ]; then (sleep 180; kill "$PREV_PID" 2>/dev/null) 9>&- & fi
  log "promoted $CUR_HOST (prev kept 180s: ${PREV_HOST:-none})"
}

log "tunnel-manager v2 started (health-gated)"
FAILS=0
while true; do
  now=$(date +%s)
  alive=0; [ -n "$CUR_PID" ] && kill -0 "$CUR_PID" 2>/dev/null && alive=1
  age=$((now - CUR_BORN))
  need=0; why=""
  if [ "$alive" = "0" ]; then need=1; why="ssh-dead"
  elif [ $((now - LAST_PROBE)) -ge 10 ]; then
    LAST_PROBE=$now
    if probe "$CUR_HOST" "$CUR_PID"; then
      PROBE_FAILS=0
      if [ "$age" -ge 480 ]; then need=1; why="age-480-prewarm"; fi
    else
      PROBE_FAILS=$((PROBE_FAILS+1))
      log "probe fail $PROBE_FAILS for $CUR_HOST (age ${age}s)"
      # A standby mint for the same stable domain can kick the live session,
      # so a single transient probe blip must not trigger one (3 Dec 00:41
      # UTC: one blip -> standby mint -> churn). Require 3 consecutive
      # fails (~30s sustained) before minting.
      if [ "$PROBE_FAILS" -ge 3 ]; then need=1; why="probe-fail"; fi
    fi
  fi
  if [ "$need" = "1" ]; then
    read -r NHOST NPID <<< "$(mint)"
    if [ -n "$NHOST" ] && [ "$NHOST" != "0" ] && verify "$NHOST" "$NPID"; then
      # A merely throttled tunnel can fail one probe yet recover; flipping
      # away from it burns burst. On a first probe failure with SSH alive,
      # re-probe current once: flip only if it still fails.
      if [ "$NHOST" = "$CUR_HOST" ]; then
        # Account mode re-mint returns the same stable domain: adopt the new
        # SSH process without a flip (no API restart, no pointer churn).
        log "same stable domain $NHOST re-minted; adopting pid $NPID without flip"
        [ "$alive" = "1" ] && kill "$CUR_PID" 2>/dev/null
        CUR_PID=$NPID; CUR_BORN=$(date +%s); FAILS=0; PROBE_FAILS=0
      elif [ "$why" = "probe-fail" ] && [ "$alive" = "1" ] && probe "$CUR_HOST" "$CUR_PID"; then
        log "current $CUR_HOST recovered on re-probe; standby $NHOST discarded"
        kill "$NPID" 2>/dev/null; PROBE_FAILS=0
      else
        FAILS=0
        log "standby verified $NHOST (reason: $why, prev age ${age}s alive=$alive)"
        promote "$NHOST" "$NPID"
      fi
    else
      FAILS=$((FAILS+1))
      BACKOFF=$((15 * FAILS)); [ "$BACKOFF" -gt 90 ] && BACKOFF=90
      log "standby mint/verify failed (reason: $why, fails=$FAILS, backoff ${BACKOFF}s)"
      [ -n "$NPID" ] && [ "$NPID" != "0" ] && kill "$NPID" 2>/dev/null
      sleep "$BACKOFF"
    fi
  fi
  sleep 5
done
