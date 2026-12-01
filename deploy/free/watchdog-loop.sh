#!/usr/bin/env bash
# Fast in-VM watchdog loop (30s). The 2-min cron exists to relaunch this after
# VM replacement; agent-cron latency alone is too slow for short-lived tunnels.
FREE="$HOME/workspace/fiber-hackathon/nyebrang/deploy/free"
echo $$ > "$FREE/watchdog-loop.pid"
while true; do
  bash "$FREE/watchdog.sh" >> "$FREE/watchdog.log" 2>&1
  sleep 30
done
