#!/usr/bin/env bash
# Arrête une microVM (ou toutes) et supprime son tap.
set -euo pipefail

cd "$(dirname "$0")"
RUN=run

stop_one() {
  local id="$1" pidfile="$RUN/fc-$1.pid" pid
  if [ -f "$pidfile" ]; then
    pid=$(cat "$pidfile")
    if kill -0 "$pid" 2>/dev/null; then
      kill "$pid"
    fi
    rm -f "$pidfile"
  fi
  rm -f "$RUN/rootfs-$id.ext4"
  sudo ip link del "fc-tap$id" 2>/dev/null || true
}

case "${1:-all}" in
  all)
    for id in $(seq 0 250); do
      if [ -f "$RUN/fc-$id.pid" ]; then
        stop_one "$id"
      fi
    done
    ;;
  ''|*[!0-9]*)
    echo "usage: $0 [id|all]" >&2
    exit 2
    ;;
  *)
    stop_one "$1"
    ;;
esac
